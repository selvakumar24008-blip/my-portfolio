"use client";

import React, { useState } from "react";
import { Check, Crop, Image as ImageIcon, Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import type { MediaItem } from "@/lib/types";
import { MEDIA_FOLDERS } from "@/lib/types";
import { ImageCropperModal } from "./ImageCropperModal";

export function MediaPickerModal({
  media,
  defaultFolder = "General",
  onUploaded,
  onSelect,
  onClose,
}: {
  media: MediaItem[];
  defaultFolder?: string;
  onUploaded: (item: MediaItem) => void;
  onSelect: (item: MediaItem) => void;
  onClose: () => void;
}) {
  const [folder, setFolder] = useState<string>("All");
  const [uploading, setUploading] = useState(false);
  const [cropTarget, setCropTarget] = useState<{ src: string; name: string } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const imageItems = media.filter((m) => m.mime_type.startsWith("image/"));
  const filtered =
    folder === "All" ? imageItems : imageItems.filter((m) => m.folder === folder);

  async function uploadFile(file: File, width?: number, height?: number) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", defaultFolder);
      if (width) fd.append("width", String(width));
      if (height) fd.append("height", String(height));

      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Upload failed");
        return;
      }
      onUploaded(json.item);
      setSelectedId(json.item.id);
      toast.success(`Uploaded ${file.name}`);
    } catch {
      toast.error("Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith("image/") && file.type !== "image/svg+xml" && file.type !== "image/gif") {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setCropTarget({ src: reader.result, name: file.name });
        }
      };
      reader.readAsDataURL(file);
    } else {
      uploadFile(file);
    }
    e.target.value = "";
  }

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#292929] bg-[#121212] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#292929] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="h-4 w-4 text-[#7C5CFF]" />
            <h3 className="text-sm font-semibold">Select or Upload Media ({defaultFolder})</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#292929] p-1.5 text-[#A0A0A0] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292929] px-6 py-3">
          <div className="flex flex-wrap gap-1.5">
            {["All", ...MEDIA_FOLDERS.filter((f) => f !== "Documents")].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolder(f)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  folder === f
                    ? "bg-[#7C5CFF] text-white"
                    : "border border-[#292929] text-[#A0A0A0] hover:text-white"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#7C5CFF] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#6a49f5]">
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            Upload &amp; Crop
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#292929] p-12 text-center text-xs text-[#A0A0A0]">
              No images in this folder yet. Upload one using the button above.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((item) => {
                const selected = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`group relative aspect-square overflow-hidden rounded-2xl border text-left transition ${
                      selected
                        ? "border-[#7C5CFF] ring-2 ring-[#7C5CFF]/50"
                        : "border-[#292929] hover:border-[#7C5CFF]/60"
                    }`}
                  >
                    <img
                      src={item.public_url}
                      alt={item.alt_text || item.file_name}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2">
                      <p className="truncate text-[10px] text-white">{item.file_name}</p>
                    </div>
                    {selected && (
                      <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#7C5CFF] text-white">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#292929] px-6 py-4">
          <div className="flex items-center gap-2 text-[11px] text-[#A0A0A0]">
            <Crop className="h-3.5 w-3.5" />
            Uploads generate a unique file so published images stay intact until you publish.
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#292929] px-4 py-2 text-xs text-[#A0A0A0] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!selectedId}
              onClick={() => {
                const chosen = imageItems.find((m) => m.id === selectedId);
                if (chosen) onSelect(chosen);
              }}
              className="rounded-xl bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6a49f5] disabled:opacity-40"
            >
              Use Selected Image
            </button>
          </div>
        </div>
      </div>

      {cropTarget && (
        <ImageCropperModal
          imageSrc={cropTarget.src}
          fileName={cropTarget.name}
          onCancel={() => setCropTarget(null)}
          onComplete={async (file, w, h) => {
            setCropTarget(null);
            await uploadFile(file, w, h);
          }}
        />
      )}
    </div>
  );
}
