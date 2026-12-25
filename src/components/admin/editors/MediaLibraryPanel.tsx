"use client";

import React, { useState } from "react";
import {
  Copy,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import type { MediaItem } from "@/lib/types";
import { MEDIA_FOLDERS } from "@/lib/types";
import { formatBytes, formatDate } from "@/lib/utils";
import { ImageCropperModal } from "../ImageCropperModal";

export function MediaLibraryPanel({
  media,
  onChange,
  confirmAction,
}: {
  media: MediaItem[];
  onChange: (next: MediaItem[]) => void;
  confirmAction: (title: string, message: string, onConfirm: () => Promise<void>) => void;
}) {
  const [folderFilter, setFolderFilter] = useState<string>("All");
  const [uploadFolder, setUploadFolder] = useState<string>("General");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [editMeta, setEditMeta] = useState({
    alt_text: "",
    description: "",
    folder: "General",
    aspect_ratio: "auto",
    object_position: "50% 50%",
  });
  const [savingMeta, setSavingMeta] = useState(false);
  const [cropQueue, setCropQueue] = useState<{ src: string; name: string } | null>(null);

  const filtered =
    folderFilter === "All" ? media : media.filter((m) => m.folder === folderFilter);

  function selectItem(item: MediaItem) {
    setSelected(item);
    setEditMeta({
      alt_text: item.alt_text || "",
      description: item.description || "",
      folder: item.folder || "General",
      aspect_ratio: item.aspect_ratio || "auto",
      object_position: item.object_position || "50% 50%",
    });
  }

  async function uploadSingleFile(file: File, width?: number, height?: number) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", uploadFolder);
    if (width) fd.append("width", String(width));
    if (height) fd.append("height", String(height));

    const res = await fetch("/api/admin/media", { method: "POST", body: fd });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Upload failed");
    return json.item as MediaItem;
  }

  async function handleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    // Single raster image: open cropper first for convenience
    if (
      files.length === 1 &&
      files[0].type.startsWith("image/") &&
      files[0].type !== "image/svg+xml" &&
      files[0].type !== "image/gif"
    ) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setCropQueue({ src: reader.result, name: files[0].name });
        }
      };
      reader.readAsDataURL(files[0]);
      return;
    }

    setUploading(true);
    try {
      const uploaded: MediaItem[] = [];
      for (const file of files) {
        const item = await uploadSingleFile(file);
        uploaded.push(item);
      }
      onChange([...uploaded, ...media]);
      toast.success(`Uploaded ${uploaded.length} file${uploaded.length > 1 ? "s" : ""}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveMeta() {
    if (!selected) return;
    setSavingMeta(true);
    try {
      const res = await fetch("/api/admin/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id, ...editMeta }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not update metadata.");
        return;
      }
      const next = media.map((m) => (m.id === selected.id ? json.item : m));
      onChange(next);
      setSelected(json.item);
      toast.success("Media details saved.");
    } finally {
      setSavingMeta(false);
    }
  }

  function handleDelete(item: MediaItem) {
    confirmAction(
      "Delete Media Asset",
      `Permanently remove "${item.file_name}" from storage? Make sure no published section relies on this file.`,
      async () => {
        const res = await fetch(`/api/admin/media?id=${encodeURIComponent(item.id)}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          const json = await res.json();
          toast.error(json.error || "Delete failed.");
          return;
        }
        onChange(media.filter((m) => m.id !== item.id));
        if (selected?.id === item.id) setSelected(null);
        toast.success("Asset deleted.");
      }
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Gallery &amp; Media Library</h2>
          <p className="text-xs text-[#A0A0A0]">
            Upload, crop, resize, organize, and manage images &amp; CV documents in Supabase Storage.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value)}
            className="rounded-xl border border-[#292929] bg-[#121212] px-3 py-2 text-xs text-white outline-none focus:border-[#7C5CFF]"
          >
            {MEDIA_FOLDERS.map((f) => (
              <option key={f} value={f}>
                Folder: {f}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#6a49f5]">
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            Upload Files
            <input
              type="file"
              multiple
              accept="image/*,.pdf,.doc,.docx"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </div>

      {/* Drag and Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
          dragging
            ? "border-[#7C5CFF] bg-[#7C5CFF]/10"
            : "border-[#292929] bg-[#121212]/60"
        }`}
      >
        <Upload className="mb-2 h-6 w-6 text-[#7C5CFF]" />
        <p className="text-sm font-medium">Drag &amp; drop images or PDFs here</p>
        <p className="mt-1 text-xs text-[#A0A0A0]">
          Single images open the Crop &amp; Resize editor automatically. Multiple files upload in batch.
        </p>
      </div>

      {/* Folder Tabs */}
      <div className="flex flex-wrap gap-2">
        {["All", ...MEDIA_FOLDERS].map((f) => {
          const count = f === "All" ? media.length : media.filter((m) => m.folder === f).length;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                folderFilter === f
                  ? "bg-[#7C5CFF] text-white"
                  : "border border-[#292929] bg-[#121212] text-[#A0A0A0] hover:text-white"
              }`}
            >
              <FolderOpen className="h-3 w-3" />
              {f}
              <span className="opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#292929] p-12 text-center text-sm text-[#A0A0A0]">
              No assets in this folder yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((item) => {
                const isImage = item.mime_type.startsWith("image/");
                const active = selected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectItem(item)}
                    className={`group relative aspect-square overflow-hidden rounded-2xl border bg-[#121212] text-left transition ${
                      active
                        ? "border-[#7C5CFF] ring-2 ring-[#7C5CFF]/40"
                        : "border-[#292929] hover:border-[#7C5CFF]/50"
                    }`}
                  >
                    {isImage ? (
                      <img
                        src={item.public_url}
                        alt={item.alt_text || item.file_name}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#A0A0A0]">
                        <FileText className="h-8 w-8 text-[#7C5CFF]" />
                        <span className="text-[10px] uppercase">{item.mime_type.split("/")[1]}</span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2">
                      <p className="truncate text-[11px] font-medium text-white">
                        {item.file_name}
                      </p>
                      <p className="text-[10px] text-[#A0A0A0]">{item.folder}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Details Inspector */}
        <div className="lg:col-span-4">
          {selected ? (
            <div className="sticky top-24 space-y-4 rounded-2xl border border-[#292929] bg-[#121212] p-5">
              <div className="overflow-hidden rounded-xl border border-[#292929] bg-[#080808]">
                {selected.mime_type.startsWith("image/") ? (
                  <img
                    src={selected.public_url}
                    alt={selected.alt_text || selected.file_name}
                    className="h-44 w-full object-cover"
                    style={{ objectPosition: editMeta.object_position }}
                  />
                ) : (
                  <div className="flex h-36 items-center justify-center gap-2 text-xs text-[#A0A0A0]">
                    <FileText className="h-7 w-7 text-[#7C5CFF]" />
                    Document Asset
                  </div>
                )}
              </div>

              <div className="space-y-1 text-xs">
                <p className="truncate font-semibold">{selected.file_name}</p>
                <p className="text-[#A0A0A0]">
                  {formatBytes(selected.file_size)}
                  {selected.width && selected.height
                    ? ` · ${selected.width}×${selected.height}px`
                    : ""}
                </p>
                <p className="text-[#A0A0A0]">Uploaded {formatDate(selected.created_at)}</p>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label className="mb-1 block text-[11px] text-[#A0A0A0]">Alt Text</label>
                  <input
                    type="text"
                    value={editMeta.alt_text}
                    onChange={(e) => setEditMeta({ ...editMeta, alt_text: e.target.value })}
                    className="w-full rounded-lg border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-white outline-none focus:border-[#7C5CFF]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#A0A0A0]">Description</label>
                  <textarea
                    rows={2}
                    value={editMeta.description}
                    onChange={(e) =>
                      setEditMeta({ ...editMeta, description: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#292929] bg-[#080808] px-3 py-2 text-xs text-white outline-none focus:border-[#7C5CFF]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-[#A0A0A0]">Folder</label>
                    <select
                      value={editMeta.folder}
                      onChange={(e) => setEditMeta({ ...editMeta, folder: e.target.value })}
                      className="w-full rounded-lg border border-[#292929] bg-[#080808] px-2.5 py-2 text-xs text-white outline-none"
                    >
                      {MEDIA_FOLDERS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#A0A0A0]">Aspect Ratio</label>
                    <select
                      value={editMeta.aspect_ratio}
                      onChange={(e) =>
                        setEditMeta({ ...editMeta, aspect_ratio: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#292929] bg-[#080808] px-2.5 py-2 text-xs text-white outline-none"
                    >
                      {["auto", "16/10", "16/9", "4/3", "4/5", "1/1"].map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSaveMeta}
                  disabled={savingMeta}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7C5CFF] px-3 py-2 text-xs font-semibold text-white hover:bg-[#6a49f5] disabled:opacity-60"
                >
                  {savingMeta ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save Details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(selected.public_url);
                    toast.success("Public URL copied!");
                  }}
                  className="rounded-xl border border-[#292929] p-2 text-[#A0A0A0] hover:text-white"
                  title="Copy public URL"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(selected)}
                  className="rounded-xl border border-[#292929] p-2 text-red-400 hover:border-red-500/40"
                  title="Delete asset"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#292929] bg-[#121212]/40 p-10 text-center text-xs text-[#A0A0A0]">
              <ImageIcon className="mb-2 h-7 w-7 opacity-40" />
              Select any media file to inspect, edit metadata, copy its URL, or delete it.
            </div>
          )}
        </div>
      </div>

      {cropQueue && (
        <ImageCropperModal
          imageSrc={cropQueue.src}
          fileName={cropQueue.name}
          onCancel={() => setCropQueue(null)}
          onComplete={async (file, w, h) => {
            setCropQueue(null);
            setUploading(true);
            try {
              const item = await uploadSingleFile(file, w, h);
              onChange([item, ...media]);
              selectItem(item);
              toast.success("Cropped image uploaded!");
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Upload failed.");
            } finally {
              setUploading(false);
            }
          }}
        />
      )}
    </div>
  );
}
