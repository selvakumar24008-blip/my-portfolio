"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { MediaItem, Project, ProjectImage } from "@/lib/types";
import { PROJECT_CATEGORIES } from "@/lib/types";
import { slugify } from "@/lib/utils";
import { ImageField } from "../ImageField";
import { MediaPickerModal } from "../MediaPickerModal";

const EMPTY_FORM = {
  title: "",
  slug: "",
  summary: "",
  description: "",
  category: "Web Development",
  toolsText: "",
  project_url: "",
  repo_url: "",
  client_name: "",
  project_date: "",
  cover_image_url: "",
  cover_image_alt: "",
  cover_position: "50% 50%",
  is_featured: false,
};

export function ProjectsEditor({
  projects,
  media,
  onMediaUploaded,
  onChange,
  onDirty,
  confirmAction,
}: {
  projects: Project[];
  media: MediaItem[];
  onMediaUploaded: (item: MediaItem) => void;
  onChange: (next: Project[]) => void;
  onDirty: () => void;
  confirmAction: (title: string, message: string, onConfirm: () => Promise<void>) => void;
}) {
  const [editing, setEditing] = useState<Project | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [galleryPickerOpen, setGalleryPickerOpen] = useState(false);

  function startCreate() {
    setEditing(null);
    setCreating(true);
    setForm(EMPTY_FORM);
  }

  function startEdit(p: Project) {
    setCreating(false);
    setEditing(p);
    setForm({
      title: p.title,
      slug: p.slug,
      summary: p.summary || "",
      description: p.description || "",
      category: p.category || "Web Development",
      toolsText: (p.tools || []).join(", "),
      project_url: p.project_url || "",
      repo_url: p.repo_url || "",
      client_name: p.client_name || "",
      project_date: p.project_date || "",
      cover_image_url: p.cover_image_url || "",
      cover_image_alt: p.cover_image_alt || "",
      cover_position: p.cover_position || "50% 50%",
      is_featured: !!p.is_featured,
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        slug: form.slug || slugify(form.title),
        summary: form.summary,
        description: form.description,
        category: form.category,
        tools: form.toolsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        project_url: form.project_url || null,
        repo_url: form.repo_url || null,
        client_name: form.client_name,
        project_date: form.project_date || null,
        cover_image_url: form.cover_image_url || null,
        cover_image_alt: form.cover_image_alt,
        cover_position: form.cover_position,
        is_featured: form.is_featured,
        sort_order: editing ? editing.sort_order : projects.length + 1,
      };

      const res = await fetch("/api/admin/entity/projects", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { id: editing.id, ...payload } : payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not save project.");
        return;
      }

      if (editing) {
        const updated: Project = { ...json.item, images: editing.images ?? [] };
        onChange(projects.map((p) => (p.id === editing.id ? updated : p)));
        setEditing(updated);
      } else {
        const created: Project = { ...json.item, images: [] };
        onChange([...projects, created]);
        setCreating(false);
        setEditing(created);
      }
      onDirty();
      toast.success(editing ? "Project updated (draft)." : "Project added! Now add gallery photos.");
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(project: Project) {
    confirmAction(
      "Delete Project",
      `Delete "${project.title}" and all of its gallery images from draft?`,
      async () => {
        const res = await fetch(`/api/admin/entity/projects?id=${project.id}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          toast.error("Failed to delete project.");
          return;
        }
        onChange(projects.filter((p) => p.id !== project.id));
        if (editing?.id === project.id) {
          setEditing(null);
          setCreating(false);
        }
        onDirty();
        toast.success("Project removed from draft.");
      }
    );
  }

  async function moveProject(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= projects.length) return;
    const next = [...projects];
    [next[index], next[target]] = [next[target], next[index]];
    const normalized = next.map((p, i) => ({ ...p, sort_order: i + 1 }));
    onChange(normalized);
    await fetch("/api/admin/entity/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reorder",
        items: normalized.map((p) => ({ id: p.id, sort_order: p.sort_order })),
      }),
    });
    onDirty();
  }

  async function addGalleryImage(item: MediaItem) {
    if (!editing) return;
    const currentImages = editing.images ?? [];
    const res = await fetch("/api/admin/entity/project_images", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_id: editing.id,
        image_url: item.public_url,
        alt_text: item.alt_text || editing.title,
        caption: item.description || "",
        object_position: item.object_position || "50% 50%",
        sort_order: currentImages.length + 1,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Could not add gallery image.");
      return;
    }
    const nextImages = [...currentImages, json.item as ProjectImage];
    const updatedProject = { ...editing, images: nextImages };
    setEditing(updatedProject);
    onChange(projects.map((p) => (p.id === editing.id ? updatedProject : p)));
    onDirty();
    toast.success("Gallery image added!");
  }

  async function removeGalleryImage(imageId: string) {
    if (!editing) return;
    const res = await fetch(`/api/admin/entity/project_images?id=${imageId}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Failed to remove image.");
      return;
    }
    const updatedProject = {
      ...editing,
      images: (editing.images ?? []).filter((img) => img.id !== imageId),
    };
    setEditing(updatedProject);
    onChange(projects.map((p) => (p.id === editing.id ? updatedProject : p)));
    onDirty();
  }

  async function moveGalleryImage(index: number, dir: -1 | 1) {
    if (!editing) return;
    const imgs = [...(editing.images ?? [])];
    const target = index + dir;
    if (target < 0 || target >= imgs.length) return;
    [imgs[index], imgs[target]] = [imgs[target], imgs[index]];
    const normalized = imgs.map((im, i) => ({ ...im, sort_order: i + 1 }));
    const updatedProject = { ...editing, images: normalized };
    setEditing(updatedProject);
    onChange(projects.map((p) => (p.id === editing.id ? updatedProject : p)));
    await fetch("/api/admin/entity/project_images", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reorder",
        items: normalized.map((im) => ({ id: im.id, sort_order: im.sort_order })),
      }),
    });
    onDirty();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Projects Showcase</h2>
          <p className="text-xs text-[#A0A0A0]">
            Add projects, upload independent cover images, manage multi-image galleries, and reorder.
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6a49f5]"
        >
          <Plus className="h-4 w-4" />
          Add New Project
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Project List */}
        <div className="space-y-2.5 lg:col-span-5">
          {projects.map((p, idx) => (
            <div
              key={p.id}
              className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                editing?.id === p.id
                  ? "border-[#7C5CFF] bg-[#7C5CFF]/10"
                  : "border-[#292929] bg-[#121212]"
              }`}
            >
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-[#292929] bg-[#080808]">
                {p.cover_image_url ? (
                  <img
                    src={p.cover_image_url}
                    alt={p.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[10px] text-[#666]">
                    No Cover
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-semibold">{p.title}</p>
                  {p.is_featured && (
                    <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                  )}
                </div>
                <p className="text-[11px] text-[#A0A0A0]">
                  {p.category} · {(p.images?.length ?? 0)} gallery photos
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => moveProject(idx, -1)}
                  className="rounded p-0.5 text-[#A0A0A0] hover:text-white"
                  title="Move up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveProject(idx, 1)}
                  className="rounded p-0.5 text-[#A0A0A0] hover:text-white"
                  title="Move down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(p)}
                  className="rounded-lg border border-[#292929] p-1.5 text-[#A0A0A0] hover:text-white"
                  title="Edit"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p)}
                  className="rounded-lg border border-[#292929] p-1.5 text-red-400 hover:border-red-500/40"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {projects.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#292929] p-10 text-center text-xs text-[#A0A0A0]">
              No projects yet. Click &ldquo;Add New Project&rdquo; to create your first one.
            </div>
          )}
        </div>

        {/* Form Editor */}
        <div className="lg:col-span-7">
          {creating || editing ? (
            <form
              onSubmit={handleSave}
              className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6"
            >
              <div className="flex items-center justify-between border-b border-[#292929] pb-3">
                <h3 className="text-sm font-semibold">
                  {editing ? `Edit: ${editing.title}` : "Create New Project"}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setCreating(false);
                  }}
                  className="text-[#A0A0A0] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#A0A0A0]">Project Title *</label>
                  <input
                    required
                    type="text"
                    value={form.title}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        title: e.target.value,
                        slug: editing ? form.slug : slugify(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm outline-none focus:border-[#7C5CFF]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A0A0A0]">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm outline-none focus:border-[#7C5CFF]"
                  >
                    {PROJECT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <ImageField
                label="Cover Image (Independent for this project)"
                value={form.cover_image_url}
                alt={form.cover_image_alt}
                position={form.cover_position}
                folder="Projects"
                media={media}
                onMediaUploaded={onMediaUploaded}
                onChange={(next) =>
                  setForm({
                    ...form,
                    cover_image_url: next.url,
                    cover_image_alt: next.alt ?? form.cover_image_alt,
                    cover_position: next.position ?? form.cover_position,
                  })
                }
              />

              <div>
                <label className="mb-1 block text-xs text-[#A0A0A0]">Short Summary</label>
                <input
                  type="text"
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm outline-none focus:border-[#7C5CFF]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A0A0A0]">Full Description</label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm outline-none focus:border-[#7C5CFF]"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#A0A0A0]">
                    Tools Used (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="Next.js, Photoshop, Figma"
                    value={form.toolsText}
                    onChange={(e) => setForm({ ...form, toolsText: e.target.value })}
                    className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm outline-none focus:border-[#7C5CFF]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A0A0A0]">Client Name</label>
                  <input
                    type="text"
                    value={form.client_name}
                    onChange={(e) => setForm({ ...form, client_name: e.target.value })}
                    className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm outline-none focus:border-[#7C5CFF]"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-[#A0A0A0]">Project URL</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={form.project_url}
                    onChange={(e) => setForm({ ...form, project_url: e.target.value })}
                    className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs outline-none focus:border-[#7C5CFF]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A0A0A0]">Source Repo URL</label>
                  <input
                    type="text"
                    placeholder="https://github.com/..."
                    value={form.repo_url}
                    onChange={(e) => setForm({ ...form, repo_url: e.target.value })}
                    className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs outline-none focus:border-[#7C5CFF]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A0A0A0]">Project Date</label>
                  <input
                    type="date"
                    value={form.project_date}
                    onChange={(e) => setForm({ ...form, project_date: e.target.value })}
                    className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs outline-none focus:border-[#7C5CFF]"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#7C5CFF]"
                />
                Mark as Featured Project
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#6a49f5] disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save Draft Project
                </button>
              </div>

              {/* Multi-Image Project Gallery Manager */}
              {editing && (
                <div className="space-y-3 border-t border-[#292929] pt-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold">Project Gallery Images</h4>
                      <p className="text-[11px] text-[#A0A0A0]">
                        Add multiple screenshots/posters and reorder them for the fullscreen gallery.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGalleryPickerOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#7C5CFF]/40 bg-[#7C5CFF]/15 px-3 py-1.5 text-[11px] font-medium text-[#b5a3ff] hover:bg-[#7C5CFF]/25"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Add Gallery Photo
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {(editing.images ?? []).map((img, i) => (
                      <div
                        key={img.id}
                        className="relative overflow-hidden rounded-xl border border-[#292929] bg-[#080808]"
                      >
                        <img
                          src={img.image_url}
                          alt={img.alt_text}
                          className="aspect-[16/10] w-full object-cover"
                        />
                        <div className="flex items-center justify-between p-1.5">
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => moveGalleryImage(i, -1)}
                              className="rounded p-1 text-[#A0A0A0] hover:text-white"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveGalleryImage(i, 1)}
                              className="rounded p-1 text-[#A0A0A0] hover:text-white"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(img.id)}
                            className="rounded p-1 text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </form>
          ) : (
            <div className="rounded-3xl border border-dashed border-[#292929] bg-[#121212]/40 p-12 text-center text-xs text-[#A0A0A0]">
              Select a project on the left to edit its details &amp; gallery, or click &ldquo;Add New Project&rdquo;.
            </div>
          )}
        </div>
      </div>

      {galleryPickerOpen && (
        <MediaPickerModal
          media={media}
          defaultFolder="Projects"
          onUploaded={onMediaUploaded}
          onSelect={async (item) => {
            setGalleryPickerOpen(false);
            await addGalleryImage(item);
          }}
          onClose={() => setGalleryPickerOpen(false)}
        />
      )}
    </div>
  );
}
