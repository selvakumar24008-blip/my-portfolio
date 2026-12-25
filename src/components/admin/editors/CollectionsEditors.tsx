"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  Experience,
  ExperienceType,
  MediaItem,
  Section,
  Service,
  Skill,
  SocialLink,
  Testimonial,
} from "@/lib/types";
import { SKILL_CATEGORIES } from "@/lib/types";
import { AVAILABLE_ICONS, DynamicIcon } from "@/lib/icons";
import { slugify } from "@/lib/utils";
import { ImageField } from "../ImageField";

type ConfirmFn = (title: string, message: string, onConfirm: () => Promise<void>) => void;

/* -------------------------------------------------------------------------- */
/* WEBSITE CONTENT (SECTIONS: reorder, toggle, edit headings, custom section) */
/* -------------------------------------------------------------------------- */
export function SectionsEditor({
  sections,
  media,
  onMediaUploaded,
  onChange,
  onDirty,
  confirmAction,
}: {
  sections: Section[];
  media: MediaItem[];
  onMediaUploaded: (item: MediaItem) => void;
  onChange: (next: Section[]) => void;
  onDirty: () => void;
  confirmAction: ConfirmFn;
}) {
  const [editing, setEditing] = useState<Section | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    key: "",
    eyebrow: "",
    title: "",
    subtitle: "",
    is_enabled: true,
    body: "",
    image_url: "",
    image_alt: "",
    image_position: "50% 50%",
    cta_label: "",
    cta_href: "#contact",
    layout: "split-right" as "centered" | "split-left" | "split-right",
  });

  function openEdit(sec: Section) {
    setCreating(false);
    setEditing(sec);
    setForm({
      key: sec.key,
      eyebrow: sec.eyebrow || "",
      title: sec.title || "",
      subtitle: sec.subtitle || "",
      is_enabled: sec.is_enabled,
      body: sec.content?.body || "",
      image_url: sec.content?.image_url || "",
      image_alt: sec.content?.image_alt || "",
      image_position: sec.content?.image_position || "50% 50%",
      cta_label: sec.content?.cta_label || "",
      cta_href: sec.content?.cta_href || "#contact",
      layout: sec.content?.layout || "split-right",
    });
  }

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setForm({
      key: "",
      eyebrow: "SPOTLIGHT",
      title: "",
      subtitle: "",
      is_enabled: true,
      body: "",
      image_url: "",
      image_alt: "",
      image_position: "50% 50%",
      cta_label: "",
      cta_href: "#contact",
      layout: "split-right",
    });
  }

  async function toggleEnabled(sec: Section) {
    const res = await fetch("/api/admin/entity/sections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: sec.id, is_enabled: !sec.is_enabled }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json.error || "Update failed.");
    onChange(sections.map((s) => (s.id === sec.id ? json.item : s)));
    onDirty();
  }

  async function moveSection(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    const normalized = next.map((s, i) => ({ ...s, sort_order: i + 1 }));
    onChange(normalized);
    await fetch("/api/admin/entity/sections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reorder",
        items: normalized.map((s) => ({ id: s.id, sort_order: s.sort_order })),
      }),
    });
    onDirty();
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        key: editing ? editing.key : `custom-${slugify(form.key || form.title)}`,
        type: editing ? editing.type : "custom",
        eyebrow: form.eyebrow,
        title: form.title,
        subtitle: form.subtitle,
        is_enabled: form.is_enabled,
        sort_order: editing ? editing.sort_order : sections.length + 1,
        content: {
          body: form.body,
          image_url: form.image_url,
          image_alt: form.image_alt,
          image_position: form.image_position,
          cta_label: form.cta_label,
          cta_href: form.cta_href,
          layout: form.layout,
        },
      };
      const res = await fetch("/api/admin/entity/sections", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { id: editing.id, ...payload } : payload),
      });
      const json = await res.json();
      if (!res.ok) return toast.error(json.error || "Could not save section.");
      if (editing) {
        onChange(sections.map((s) => (s.id === editing.id ? json.item : s)));
      } else {
        onChange([...sections, json.item]);
      }
      setEditing(null);
      setCreating(false);
      onDirty();
      toast.success("Section saved to draft.");
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(sec: Section) {
    confirmAction(
      "Remove Custom Section",
      `Delete section "${sec.title}" from the portfolio?`,
      async () => {
        const res = await fetch(`/api/admin/entity/sections?id=${sec.id}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          toast.error("Delete failed.");
          return;
        }
        onChange(sections.filter((s) => s.id !== sec.id));
        onDirty();
        toast.success("Section removed.");
      }
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Website Content &amp; Sections</h2>
          <p className="text-xs text-[#A0A0A0]">
            Reorder page sections, toggle visibility, rename headings, or add brand-new custom sections.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6a49f5]"
        >
          <Plus className="h-4 w-4" />
          Add Custom Section
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-6">
          {sections.map((sec, idx) => (
            <div
              key={sec.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#292929] bg-[#121212] p-3.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold">{sec.title}</span>
                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] uppercase text-[#A0A0A0]">
                    {sec.type}
                  </span>
                  {!sec.is_enabled && (
                    <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-400">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] text-[#A0A0A0]">
                  #{sec.key} · {sec.eyebrow || "No eyebrow"}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  className="rounded p-1 text-[#A0A0A0] hover:text-white"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  className="rounded p-1 text-[#A0A0A0] hover:text-white"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleEnabled(sec)}
                  className="rounded-lg border border-[#292929] p-1.5 text-[#A0A0A0] hover:text-white"
                  title={sec.is_enabled ? "Hide section" : "Show section"}
                >
                  {sec.is_enabled ? (
                    <Eye className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(sec)}
                  className="rounded-lg border border-[#292929] p-1.5 text-[#A0A0A0] hover:text-white"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                {sec.type === "custom" && (
                  <button
                    type="button"
                    onClick={() => handleDelete(sec)}
                    className="rounded-lg border border-[#292929] p-1.5 text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-6">
          {creating || editing ? (
            <form
              onSubmit={handleSave}
              className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6"
            >
              <div className="flex items-center justify-between border-b border-[#292929] pb-3">
                <h3 className="text-sm font-semibold">
                  {editing ? `Edit Section: ${editing.key}` : "New Custom Section"}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setCreating(false);
                  }}
                >
                  <X className="h-4 w-4 text-[#A0A0A0]" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#A0A0A0]">Eyebrow Label</label>
                  <input
                    type="text"
                    value={form.eyebrow}
                    onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
                    className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs outline-none focus:border-[#7C5CFF]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A0A0A0]">Heading Title *</label>
                  <input
                    required
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs outline-none focus:border-[#7C5CFF]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#A0A0A0]">Subtitle</label>
                <textarea
                  rows={2}
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs outline-none focus:border-[#7C5CFF]"
                />
              </div>

              {(creating || editing?.type === "custom") && (
                <>
                  <div>
                    <label className="mb-1 block text-xs text-[#A0A0A0]">Layout</label>
                    <select
                      value={form.layout}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          layout: e.target.value as "centered" | "split-left" | "split-right",
                        })
                      }
                      className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs"
                    >
                      <option value="split-right">Split (Image Right)</option>
                      <option value="split-left">Split (Image Left)</option>
                      <option value="centered">Centered Editorial</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#A0A0A0]">Body Copy</label>
                    <textarea
                      rows={4}
                      value={form.body}
                      onChange={(e) => setForm({ ...form, body: e.target.value })}
                      className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs outline-none focus:border-[#7C5CFF]"
                    />
                  </div>
                  <ImageField
                    label="Section Image (Optional)"
                    value={form.image_url}
                    alt={form.image_alt}
                    position={form.image_position}
                    folder="General"
                    media={media}
                    onMediaUploaded={onMediaUploaded}
                    onChange={(next) =>
                      setForm({
                        ...form,
                        image_url: next.url,
                        image_alt: next.alt ?? form.image_alt,
                        image_position: next.position ?? form.image_position,
                      })
                    }
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-[#A0A0A0]">Button Label</label>
                      <input
                        type="text"
                        value={form.cta_label}
                        onChange={(e) => setForm({ ...form, cta_label: e.target.value })}
                        className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs outline-none focus:border-[#7C5CFF]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-[#A0A0A0]">Button Link</label>
                      <input
                        type="text"
                        value={form.cta_href}
                        onChange={(e) => setForm({ ...form, cta_href: e.target.value })}
                        className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs outline-none focus:border-[#7C5CFF]"
                      />
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#6a49f5]"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Section Draft
              </button>
            </form>
          ) : (
            <div className="rounded-3xl border border-dashed border-[#292929] p-12 text-center text-xs text-[#A0A0A0]">
              Click any section&apos;s edit icon to update its heading, eyebrow, subtitle, or add a new custom section.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SKILLS EDITOR                                                              */
/* -------------------------------------------------------------------------- */
export function SkillsEditor({
  skills,
  onChange,
  onDirty,
  confirmAction,
}: {
  skills: Skill[];
  onChange: (next: Skill[]) => void;
  onDirty: () => void;
  confirmAction: ConfirmFn;
}) {
  const [editing, setEditing] = useState<Skill | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: "Development",
    proficiency: 85,
    icon: "Code2",
    description: "",
    is_featured: false,
  });

  function selectEdit(s: Skill) {
    setEditing(s);
    setForm({
      name: s.name,
      category: s.category,
      proficiency: s.proficiency,
      icon: s.icon || "Sparkles",
      description: s.description || "",
      is_featured: !!s.is_featured,
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/entity/skills", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        editing
          ? { id: editing.id, ...form, sort_order: editing.sort_order }
          : { ...form, sort_order: skills.length + 1 }
      ),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json.error || "Save failed.");
    if (editing) onChange(skills.map((s) => (s.id === editing.id ? json.item : s)));
    else onChange([...skills, json.item]);
    setEditing(null);
    setForm({ name: "", category: "Development", proficiency: 85, icon: "Code2", description: "", is_featured: false });
    onDirty();
    toast.success("Skill saved to draft.");
  }

  async function move(idx: number, dir: -1 | 1) {
    const t = idx + dir;
    if (t < 0 || t >= skills.length) return;
    const next = [...skills];
    [next[idx], next[t]] = [next[t], next[idx]];
    const norm = next.map((s, i) => ({ ...s, sort_order: i + 1 }));
    onChange(norm);
    await fetch("/api/admin/entity/skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reorder", items: norm.map((s) => ({ id: s.id, sort_order: s.sort_order })) }),
    });
    onDirty();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-2.5 lg:col-span-7">
        <h2 className="text-xl font-bold tracking-tight">Skills ({skills.length})</h2>
        {skills.map((s, i) => (
          <div key={s.id} className="flex items-center gap-3 rounded-2xl border border-[#292929] bg-[#121212] p-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C5CFF]/15 text-[#7C5CFF]">
              <DynamicIcon name={s.icon} className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">{s.name}</span>
                <span className="text-[11px] text-[#7C5CFF]">{s.proficiency}%</span>
              </div>
              <p className="text-[11px] text-[#A0A0A0]">{s.category}</p>
            </div>
            <button type="button" onClick={() => move(i, -1)} className="p-1 text-[#A0A0A0] hover:text-white"><ArrowUp className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => move(i, 1)} className="p-1 text-[#A0A0A0] hover:text-white"><ArrowDown className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => selectEdit(s)} className="rounded-lg border border-[#292929] p-1.5 text-[#A0A0A0] hover:text-white"><Edit3 className="h-3.5 w-3.5" /></button>
            <button
              type="button"
              onClick={() =>
                confirmAction("Delete Skill", `Remove "${s.name}"?`, async () => {
                  const res = await fetch(`/api/admin/entity/skills?id=${s.id}`, { method: "DELETE" });
                  if (res.ok) {
                    onChange(skills.filter((x) => x.id !== s.id));
                    onDirty();
                    toast.success("Skill removed.");
                  }
                })
              }
              className="rounded-lg border border-[#292929] p-1.5 text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={save} className="h-fit space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6 lg:col-span-5">
        <h3 className="text-sm font-semibold">{editing ? `Edit: ${editing.name}` : "Add New Skill"}</h3>
        <input required placeholder="Skill Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm outline-none focus:border-[#7C5CFF]" />
        <div className="grid grid-cols-2 gap-3">
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs">
            {SKILL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs">
            {AVAILABLE_ICONS.map((ic) => <option key={ic}>{ic}</option>)}
          </select>
        </div>
        <label className="block space-y-1 text-xs text-[#A0A0A0]">
          <span>Proficiency: {form.proficiency}%</span>
          <input type="range" min={10} max={100} value={form.proficiency} onChange={(e) => setForm({ ...form, proficiency: Number(e.target.value) })} className="w-full accent-[#7C5CFF]" />
        </label>
        <textarea rows={3} placeholder="Short description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs outline-none focus:border-[#7C5CFF]" />
        <div className="flex gap-2">
          <button type="submit" className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#7C5CFF] px-4 py-2.5 text-xs font-semibold text-white">
            <Save className="h-3.5 w-3.5" /> {editing ? "Update Skill" : "Add Skill"}
          </button>
          {editing && (
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-[#292929] px-3 py-2 text-xs text-[#A0A0A0]">Cancel</button>
          )}
        </div>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SERVICES EDITOR                                                            */
/* -------------------------------------------------------------------------- */
export function ServicesEditor({
  services,
  media,
  onMediaUploaded,
  onChange,
  onDirty,
  confirmAction,
}: {
  services: Service[];
  media: MediaItem[];
  onMediaUploaded: (item: MediaItem) => void;
  onChange: (next: Service[]) => void;
  onDirty: () => void;
  confirmAction: ConfirmFn;
}) {
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState({
    title: "",
    slug: "",
    short_description: "",
    description: "",
    image_url: "",
    image_alt: "",
    image_position: "50% 50%",
    icon: "Layers",
    featuresText: "",
    price_label: "Custom Quote",
    cta_label: "Start a Project",
    cta_href: "#contact",
  });

  function selectEdit(s: Service) {
    setEditing(s);
    setForm({
      title: s.title,
      slug: s.slug,
      short_description: s.short_description,
      description: s.description,
      image_url: s.image_url || "",
      image_alt: s.image_alt || "",
      image_position: s.image_position || "50% 50%",
      icon: s.icon || "Layers",
      featuresText: (s.features || []).join("\n"),
      price_label: s.price_label || "",
      cta_label: s.cta_label || "Start a Project",
      cta_href: s.cta_href || "#contact",
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      title: form.title,
      slug: form.slug || slugify(form.title),
      short_description: form.short_description,
      description: form.description,
      image_url: form.image_url || null,
      image_alt: form.image_alt,
      image_position: form.image_position,
      icon: form.icon,
      features: form.featuresText.split("\n").map((f) => f.trim()).filter(Boolean),
      price_label: form.price_label,
      cta_label: form.cta_label,
      cta_href: form.cta_href || "#contact",
      sort_order: editing ? editing.sort_order : services.length + 1,
    };
    const res = await fetch("/api/admin/entity/services", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { id: editing.id, ...payload } : payload),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json.error || "Save failed.");
    if (editing) onChange(services.map((s) => (s.id === editing.id ? json.item : s)));
    else onChange([...services, json.item]);
    setEditing(null);
    setForm({ title: "", slug: "", short_description: "", description: "", image_url: "", image_alt: "", image_position: "50% 50%", icon: "Layers", featuresText: "", price_label: "Custom Quote", cta_label: "Start a Project", cta_href: "#contact" });
    onDirty();
    toast.success("Service saved to draft.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-2.5 lg:col-span-5">
        <h2 className="text-xl font-bold tracking-tight">Services ({services.length})</h2>
        {services.map((s) => (
          <div key={s.id} className="flex items-center gap-3 rounded-2xl border border-[#292929] bg-[#121212] p-3">
            <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl bg-[#080808]">
              {s.image_url ? <img src={s.image_url} alt={s.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[#7C5CFF]"><DynamicIcon name={s.icon} className="h-4 w-4" /></div>}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{s.title}</p>
              <p className="truncate text-[11px] text-[#A0A0A0]">{s.price_label || "Service"}</p>
            </div>
            <button type="button" onClick={() => selectEdit(s)} className="rounded-lg border border-[#292929] p-1.5 text-[#A0A0A0] hover:text-white"><Edit3 className="h-3.5 w-3.5" /></button>
            <button
              type="button"
              onClick={() =>
                confirmAction("Delete Service", `Remove "${s.title}"?`, async () => {
                  const res = await fetch(`/api/admin/entity/services?id=${s.id}`, { method: "DELETE" });
                  if (res.ok) {
                    onChange(services.filter((x) => x.id !== s.id));
                    onDirty();
                    toast.success("Service deleted.");
                  }
                })
              }
              className="rounded-lg border border-[#292929] p-1.5 text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={save} className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6 lg:col-span-7">
        <h3 className="text-sm font-semibold">{editing ? `Edit: ${editing.title}` : "Add New Service"}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <input required placeholder="Service Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm outline-none focus:border-[#7C5CFF]" />
          <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs">
            {AVAILABLE_ICONS.map((ic) => <option key={ic}>{ic}</option>)}
          </select>
        </div>
        <ImageField
          label="Service Image (Independent)"
          value={form.image_url}
          alt={form.image_alt}
          position={form.image_position}
          folder="Services"
          media={media}
          onMediaUploaded={onMediaUploaded}
          onChange={(next) => setForm({ ...form, image_url: next.url, image_alt: next.alt ?? form.image_alt, image_position: next.position ?? form.image_position })}
        />
        <input placeholder="Short description" value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs outline-none focus:border-[#7C5CFF]" />
        <textarea rows={4} placeholder="Features (one per line)" value={form.featuresText} onChange={(e) => setForm({ ...form, featuresText: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs outline-none focus:border-[#7C5CFF]" />
        <div className="grid gap-3 sm:grid-cols-3">
          <input placeholder="Price label" value={form.price_label} onChange={(e) => setForm({ ...form, price_label: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs" />
          <input placeholder="Button label" value={form.cta_label} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs" />
          <input placeholder="Button link" value={form.cta_href} onChange={(e) => setForm({ ...form, cta_href: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs" />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2.5 text-xs font-semibold text-white">
            <Save className="h-3.5 w-3.5" /> {editing ? "Update Service" : "Add Service"}
          </button>
          {editing && <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-[#292929] px-3 py-2 text-xs text-[#A0A0A0]">Cancel</button>}
        </div>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* EXPERIENCE / EDUCATION EDITOR                                              */
/* -------------------------------------------------------------------------- */
export function ExperienceEditor({
  experiences,
  onChange,
  onDirty,
  confirmAction,
}: {
  experiences: Experience[];
  onChange: (next: Experience[]) => void;
  onDirty: () => void;
  confirmAction: ConfirmFn;
}) {
  const [editing, setEditing] = useState<Experience | null>(null);
  const [form, setForm] = useState({
    entry_type: "experience" as ExperienceType,
    title: "",
    organization: "",
    location: "",
    start_date: "",
    end_date: "",
    is_current: false,
    description: "",
    highlightsText: "",
    credential_url: "",
  });

  function selectEdit(e: Experience) {
    setEditing(e);
    setForm({
      entry_type: e.entry_type,
      title: e.title,
      organization: e.organization,
      location: e.location,
      start_date: e.start_date,
      end_date: e.end_date,
      is_current: e.is_current,
      description: e.description,
      highlightsText: (e.highlights || []).join("\n"),
      credential_url: e.credential_url || "",
    });
  }

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    const payload = {
      entry_type: form.entry_type,
      title: form.title,
      organization: form.organization,
      location: form.location,
      start_date: form.start_date,
      end_date: form.end_date,
      is_current: form.is_current,
      description: form.description,
      highlights: form.highlightsText.split("\n").map((x) => x.trim()).filter(Boolean),
      credential_url: form.credential_url || null,
      sort_order: editing ? editing.sort_order : experiences.length + 1,
    };
    const res = await fetch("/api/admin/entity/experiences", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { id: editing.id, ...payload } : payload),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json.error || "Save failed.");
    if (editing) onChange(experiences.map((x) => (x.id === editing.id ? json.item : x)));
    else onChange([...experiences, json.item]);
    setEditing(null);
    setForm({ entry_type: "experience", title: "", organization: "", location: "", start_date: "", end_date: "", is_current: false, description: "", highlightsText: "", credential_url: "" });
    onDirty();
    toast.success("Timeline entry saved.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-2.5 lg:col-span-6">
        <h2 className="text-xl font-bold tracking-tight">Experience &amp; Education</h2>
        {experiences.map((ex) => (
          <div key={ex.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#292929] bg-[#121212] p-4">
            <div className="min-w-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7C5CFF]">{ex.entry_type}</span>
              <p className="truncate text-sm font-semibold">{ex.title}</p>
              <p className="text-[11px] text-[#A0A0A0]">{ex.organization} · {ex.start_date} – {ex.is_current ? "Present" : ex.end_date}</p>
            </div>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => selectEdit(ex)} className="rounded-lg border border-[#292929] p-1.5 text-[#A0A0A0] hover:text-white"><Edit3 className="h-3.5 w-3.5" /></button>
              <button
                type="button"
                onClick={() =>
                  confirmAction("Delete Entry", `Remove "${ex.title}"?`, async () => {
                    const res = await fetch(`/api/admin/entity/experiences?id=${ex.id}`, { method: "DELETE" });
                    if (res.ok) {
                      onChange(experiences.filter((x) => x.id !== ex.id));
                      onDirty();
                    }
                  })
                }
                className="rounded-lg border border-[#292929] p-1.5 text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={save} className="space-y-3.5 rounded-3xl border border-[#292929] bg-[#121212] p-6 lg:col-span-6">
        <h3 className="text-sm font-semibold">{editing ? `Edit Entry` : "Add Timeline Entry"}</h3>
        <select value={form.entry_type} onChange={(e) => setForm({ ...form, entry_type: e.target.value as ExperienceType })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs">
          <option value="experience">Experience</option>
          <option value="education">Education</option>
          <option value="certification">Certification</option>
          <option value="achievement">Achievement</option>
        </select>
        <input required placeholder="Role / Degree / Award Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
        <div className="grid grid-cols-2 gap-3">
          <input placeholder="Organization" value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs" />
          <input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input placeholder="Start (e.g. 2023)" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs" />
          <input placeholder="End (e.g. 2025)" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs" />
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={form.is_current} onChange={(e) => setForm({ ...form, is_current: e.target.checked })} className="accent-[#7C5CFF]" /> Currently active (Present)
        </label>
        <textarea rows={3} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
        <textarea rows={2} placeholder="Highlights (one per line)" value={form.highlightsText} onChange={(e) => setForm({ ...form, highlightsText: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
        <input placeholder="Credential URL (optional)" value={form.credential_url} onChange={(e) => setForm({ ...form, credential_url: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs" />
        <div className="flex gap-2">
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2.5 text-xs font-semibold text-white">
            <Save className="h-3.5 w-3.5" /> Save Entry
          </button>
          {editing && <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-[#292929] px-3 py-2 text-xs text-[#A0A0A0]">Cancel</button>}
        </div>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TESTIMONIALS EDITOR                                                        */
/* -------------------------------------------------------------------------- */
export function TestimonialsEditor({
  testimonials,
  media,
  onMediaUploaded,
  onChange,
  onDirty,
  confirmAction,
}: {
  testimonials: Testimonial[];
  media: MediaItem[];
  onMediaUploaded: (item: MediaItem) => void;
  onChange: (next: Testimonial[]) => void;
  onDirty: () => void;
  confirmAction: ConfirmFn;
}) {
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [form, setForm] = useState({
    client_name: "",
    role_company: "",
    feedback: "",
    avatar_url: "",
    avatar_alt: "",
    avatar_position: "50% 50%",
    rating: 5,
  });

  function selectEdit(t: Testimonial) {
    setEditing(t);
    setForm({
      client_name: t.client_name,
      role_company: t.role_company,
      feedback: t.feedback,
      avatar_url: t.avatar_url || "",
      avatar_alt: t.avatar_alt || "",
      avatar_position: t.avatar_position || "50% 50%",
      rating: t.rating || 5,
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/entity/testimonials", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        editing
          ? { id: editing.id, ...form, sort_order: editing.sort_order }
          : { ...form, sort_order: testimonials.length + 1 }
      ),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json.error || "Save failed.");
    if (editing) onChange(testimonials.map((t) => (t.id === editing.id ? json.item : t)));
    else onChange([...testimonials, json.item]);
    setEditing(null);
    setForm({ client_name: "", role_company: "", feedback: "", avatar_url: "", avatar_alt: "", avatar_position: "50% 50%", rating: 5 });
    onDirty();
    toast.success("Testimonial saved.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-6">
        <h2 className="text-xl font-bold tracking-tight">Testimonials ({testimonials.length})</h2>
        {testimonials.map((t) => (
          <div key={t.id} className="flex items-start justify-between gap-3 rounded-2xl border border-[#292929] bg-[#121212] p-4">
            <div className="flex gap-3">
              {t.avatar_url ? (
                <img src={t.avatar_url} alt={t.client_name} className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7C5CFF]/20 text-xs font-bold text-[#7C5CFF]">
                  {t.client_name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-sm font-semibold">{t.client_name} <span className="text-xs text-amber-400">{"★".repeat(t.rating)}</span></p>
                <p className="text-[11px] text-[#A0A0A0]">{t.role_company}</p>
                <p className="mt-1 line-clamp-2 text-xs text-[#ccc]">&ldquo;{t.feedback}&rdquo;</p>
              </div>
            </div>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => selectEdit(t)} className="rounded-lg border border-[#292929] p-1.5 text-[#A0A0A0]"><Edit3 className="h-3.5 w-3.5" /></button>
              <button
                type="button"
                onClick={() =>
                  confirmAction("Delete Testimonial", `Delete feedback from ${t.client_name}?`, async () => {
                    const res = await fetch(`/api/admin/entity/testimonials?id=${t.id}`, { method: "DELETE" });
                    if (res.ok) {
                      onChange(testimonials.filter((x) => x.id !== t.id));
                      onDirty();
                    }
                  })
                }
                className="rounded-lg border border-[#292929] p-1.5 text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={save} className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6 lg:col-span-6">
        <h3 className="text-sm font-semibold">{editing ? "Edit Testimonial" : "Add Testimonial"}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <input required placeholder="Client Name" value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          <input placeholder="Role / Company" value={form.role_company} onChange={(e) => setForm({ ...form, role_company: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
        </div>
        <ImageField
          label="Client Photo or Logo (Independent)"
          value={form.avatar_url}
          alt={form.avatar_alt}
          position={form.avatar_position}
          folder="Testimonials"
          aspectClass="aspect-square"
          media={media}
          onMediaUploaded={onMediaUploaded}
          onChange={(next) => setForm({ ...form, avatar_url: next.url, avatar_alt: next.alt ?? form.avatar_alt, avatar_position: next.position ?? form.avatar_position })}
        />
        <label className="block space-y-1 text-xs text-[#A0A0A0]">
          <span>Rating: {form.rating} / 5</span>
          <input type="range" min={1} max={5} value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })} className="w-full accent-[#7C5CFF]" />
        </label>
        <textarea required rows={4} placeholder="Client feedback quote..." value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs" />
        <div className="flex gap-2">
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2.5 text-xs font-semibold text-white">
            <Save className="h-3.5 w-3.5" /> Save Testimonial
          </button>
          {editing && <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-[#292929] px-3 py-2 text-xs text-[#A0A0A0]">Cancel</button>}
        </div>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SOCIAL LINKS EDITOR                                                        */
/* -------------------------------------------------------------------------- */
export function SocialLinksEditor({
  links,
  onChange,
  onDirty,
  confirmAction,
}: {
  links: SocialLink[];
  onChange: (next: SocialLink[]) => void;
  onDirty: () => void;
  confirmAction: ConfirmFn;
}) {
  const [editing, setEditing] = useState<SocialLink | null>(null);
  const [form, setForm] = useState({
    platform: "",
    label: "",
    url: "https://",
    icon: "Globe",
    is_visible: true,
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/entity/social_links", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        editing
          ? { id: editing.id, ...form, sort_order: editing.sort_order }
          : { ...form, sort_order: links.length + 1 }
      ),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json.error || "Save failed.");
    if (editing) onChange(links.map((l) => (l.id === editing.id ? json.item : l)));
    else onChange([...links, json.item]);
    setEditing(null);
    setForm({ platform: "", label: "", url: "https://", icon: "Globe", is_visible: true });
    onDirty();
    toast.success("Social link saved.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-2.5 lg:col-span-6">
        <h2 className="text-xl font-bold tracking-tight">Social Links</h2>
        {links.map((l) => (
          <div key={l.id} className="flex items-center gap-3 rounded-2xl border border-[#292929] bg-[#121212] p-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C5CFF]/15 text-[#7C5CFF]">
              <DynamicIcon name={l.icon} className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{l.platform} {!l.is_visible && <span className="text-[10px] text-red-400">(Hidden)</span>}</p>
              <p className="truncate text-[11px] text-[#A0A0A0]">{l.url}</p>
            </div>
            <button type="button" onClick={() => { setEditing(l); setForm({ platform: l.platform, label: l.label, url: l.url, icon: l.icon, is_visible: l.is_visible }); }} className="rounded-lg border border-[#292929] p-1.5 text-[#A0A0A0]"><Edit3 className="h-3.5 w-3.5" /></button>
            <button
              type="button"
              onClick={() =>
                confirmAction("Delete Social Link", `Remove ${l.platform}?`, async () => {
                  const res = await fetch(`/api/admin/entity/social_links?id=${l.id}`, { method: "DELETE" });
                  if (res.ok) {
                    onChange(links.filter((x) => x.id !== l.id));
                    onDirty();
                  }
                })
              }
              className="rounded-lg border border-[#292929] p-1.5 text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={save} className="h-fit space-y-3.5 rounded-3xl border border-[#292929] bg-[#121212] p-6 lg:col-span-6">
        <h3 className="text-sm font-semibold">{editing ? "Edit Social Link" : "Add Social Link"}</h3>
        <input required placeholder="Platform (e.g. Instagram, GitHub)" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
        <input required placeholder="Display Label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
        <input required placeholder="https://... or mailto:..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
        <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs">
          {AVAILABLE_ICONS.map((ic) => <option key={ic}>{ic}</option>)}
        </select>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={form.is_visible} onChange={(e) => setForm({ ...form, is_visible: e.target.checked })} className="accent-[#7C5CFF]" /> Visible on main website
        </label>
        <div className="flex gap-2">
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2.5 text-xs font-semibold text-white">
            <Save className="h-3.5 w-3.5" /> Save Link
          </button>
          {editing && <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-[#292929] px-3 py-2 text-xs text-[#A0A0A0]">Cancel</button>}
        </div>
      </form>
    </div>
  );
}
