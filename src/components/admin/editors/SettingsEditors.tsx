"use client";

import React, { useState } from "react";
import {
  Download,
  History,
  Loader2,
  Mail,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import type {
  ContactMessage,
  FontFamily,
  MediaItem,
  SiteSettings,
  ThemeMode,
} from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";
import { ImageField } from "../ImageField";

async function patchSettings(payload: Record<string, unknown>) {
  const res = await fetch("/api/admin/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Could not save settings.");
  return json.settings as SiteSettings;
}

/* -------------------------------------------------------------------------- */
/* HERO EDITOR                                                                */
/* -------------------------------------------------------------------------- */
export function HeroEditor({
  settings,
  media,
  onMediaUploaded,
  onSettingsUpdated,
}: {
  settings: SiteSettings;
  media: MediaItem[];
  onMediaUploaded: (item: MediaItem) => void;
  onSettingsUpdated: (next: SiteSettings) => void;
}) {
  const [hero, setHero] = useState(settings.hero_data);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const next = await patchSettings({ hero_data: hero });
      onSettingsUpdated(next);
      toast.success("Hero section saved to draft.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Hero Section</h2>
          <p className="text-xs text-[#A0A0A0]">
            Edit introduction text, CTAs, interactive 3D toggle, and independent Hero portrait.
          </p>
        </div>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2.5 text-xs font-semibold text-white">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Save Hero Draft
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#A0A0A0]">Availability Badge</label>
              <input value={hero.badge} onChange={(e) => setHero({ ...hero, badge: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A0A0A0]">Greeting</label>
              <input value={hero.greeting} onChange={(e) => setHero({ ...hero, greeting: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#A0A0A0]">Your Name</label>
              <input value={hero.name} onChange={(e) => setHero({ ...hero, name: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A0A0A0]">Professional Title</label>
              <input value={hero.title} onChange={(e) => setHero({ ...hero, title: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A0A0A0]">Headline Subtitle</label>
            <textarea rows={2} value={hero.subtitle} onChange={(e) => setHero({ ...hero, subtitle: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A0A0A0]">Personal Description</label>
            <textarea rows={3} value={hero.description} onChange={(e) => setHero({ ...hero, description: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input placeholder="Primary CTA Label" value={hero.primary_cta_label} onChange={(e) => setHero({ ...hero, primary_cta_label: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
            <input placeholder="Primary CTA Link (#projects)" value={hero.primary_cta_href} onChange={(e) => setHero({ ...hero, primary_cta_href: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
            <input placeholder="Secondary CTA Label" value={hero.secondary_cta_label} onChange={(e) => setHero({ ...hero, secondary_cta_label: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
            <input placeholder="Secondary CTA Link (#contact)" value={hero.secondary_cta_href} onChange={(e) => setHero({ ...formSafe(hero), secondary_cta_href: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
          </div>
          <input placeholder="Location Badge (e.g. India · Remote)" value={hero.location_badge} onChange={(e) => setHero({ ...hero, location_badge: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
          <label className="flex items-center gap-2.5 text-xs">
            <input type="checkbox" checked={hero.show_3d} onChange={(e) => setHero({ ...hero, show_3d: e.target.checked })} className="accent-[#7C5CFF]" />
            Enable interactive 3D geometric centerpiece
          </label>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <ImageField
            label="Hero Profile Photo (Independent from About)"
            value={hero.photo_url}
            alt={hero.photo_alt}
            position={hero.photo_position}
            folder="Hero"
            aspectClass="aspect-square"
            media={media}
            onMediaUploaded={onMediaUploaded}
            onChange={(next) =>
              setHero({
                ...hero,
                photo_url: next.url,
                photo_alt: next.alt ?? hero.photo_alt,
                photo_position: next.position ?? hero.photo_position,
              })
            }
          />
        </div>
      </div>
    </form>
  );
}

function formSafe<T>(v: T): T {
  return v;
}

/* -------------------------------------------------------------------------- */
/* ABOUT ME EDITOR (+ CV UPLOAD)                                              */
/* -------------------------------------------------------------------------- */
export function AboutEditor({
  settings,
  media,
  onMediaUploaded,
  onSettingsUpdated,
}: {
  settings: SiteSettings;
  media: MediaItem[];
  onMediaUploaded: (item: MediaItem) => void;
  onSettingsUpdated: (next: SiteSettings) => void;
}) {
  const [about, setAbout] = useState(settings.about_data);
  const [interestsText, setInterestsText] = useState((settings.about_data.interests || []).join(", "));
  const [highlightsText, setHighlightsText] = useState(
    (settings.about_data.highlights || []).map((h) => `${h.value} | ${h.label}`).join("\n")
  );
  const [saving, setSaving] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const nextAbout = {
        ...about,
        interests: interestsText.split(",").map((s) => s.trim()).filter(Boolean),
        highlights: highlightsText
          .split("\n")
          .map((line) => {
            const [value, ...rest] = line.split("|");
            return { value: (value || "").trim(), label: rest.join("|").trim() };
          })
          .filter((h) => h.value && h.label),
      };
      const next = await patchSettings({ about_data: nextAbout });
      onSettingsUpdated(next);
      toast.success("About section saved to draft.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCv(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "Documents");
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");
      onMediaUploaded(json.item);
      const next = await patchSettings({
        cv_url: json.item.public_url,
        cv_file_name: file.name,
      });
      onSettingsUpdated(next);
      toast.success("CV uploaded and linked (remember to Publish!).");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "CV upload failed.");
    } finally {
      setUploadingCv(false);
      e.target.value = "";
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">About Me</h2>
          <p className="text-xs text-[#A0A0A0]">Manage personal intro, independent About photo, stats, interests, and CV PDF.</p>
        </div>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2.5 text-xs font-semibold text-white">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Save About Draft
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6 lg:col-span-7">
          <div>
            <label className="mb-1 block text-xs text-[#A0A0A0]">Heading</label>
            <input value={about.heading} onChange={(e) => setAbout({ ...about, heading: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A0A0A0]">Main Introduction</label>
            <textarea rows={4} value={about.intro} onChange={(e) => setAbout({ ...about, intro: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A0A0A0]">Secondary Bio Paragraph</label>
            <textarea rows={3} value={about.bio_secondary} onChange={(e) => setAbout({ ...about, bio_secondary: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A0A0A0]">Education Summary</label>
            <input value={about.education_summary} onChange={(e) => setAbout({ ...about, education_summary: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A0A0A0]">Interests (comma-separated)</label>
            <input value={interestsText} onChange={(e) => setInterestsText(e.target.value)} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A0A0A0]">Highlight Stats (format: value | label, one per line)</label>
            <textarea rows={4} value={highlightsText} onChange={(e) => setHighlightsText(e.target.value)} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 font-mono text-xs" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[#A0A0A0]">CV Button Label</label>
            <input value={about.cv_label} onChange={(e) => setAbout({ ...about, cv_label: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <ImageField
            label="About Section Photo (Independent from Hero)"
            value={about.photo_url}
            alt={about.photo_alt}
            position={about.photo_position}
            folder="About"
            aspectClass="aspect-[4/5]"
            media={media}
            onMediaUploaded={onMediaUploaded}
            onChange={(next) =>
              setAbout({
                ...about,
                photo_url: next.url,
                photo_alt: next.alt ?? about.photo_alt,
                photo_position: next.position ?? about.photo_position,
              })
            }
          />

          <div className="space-y-3 rounded-2xl border border-[#292929] bg-[#121212] p-5">
            <h3 className="text-xs font-semibold">Resume / CV Document</h3>
            <p className="text-[11px] text-[#A0A0A0]">
              {settings.cv_file_name ? `Current file: ${settings.cv_file_name}` : "No CV uploaded yet."}
            </p>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white">
                {uploadingCv ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                {settings.cv_url ? "Replace CV" : "Upload CV (PDF/DOC)"}
                <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleCvUpload} />
              </label>
              {settings.cv_url && (
                <a href={settings.cv_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-[#292929] px-3 py-2 text-xs text-[#A0A0A0] hover:text-white">
                  <Download className="h-3.5 w-3.5" /> View
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* CONTACT DETAILS + INBOX                                                    */
/* -------------------------------------------------------------------------- */
export function ContactEditor({
  settings,
  messages,
  onSettingsUpdated,
  onMessagesChange,
  confirmAction,
}: {
  settings: SiteSettings;
  messages: ContactMessage[];
  onSettingsUpdated: (next: SiteSettings) => void;
  onMessagesChange: (next: ContactMessage[]) => void;
  confirmAction: (title: string, message: string, onConfirm: () => Promise<void>) => void;
}) {
  const [contact, setContact] = useState(settings.contact_data);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const next = await patchSettings({ contact_data: contact });
      onSettingsUpdated(next);
      toast.success("Contact details saved to draft.");
    } finally {
      setSaving(false);
    }
  }

  async function updateMessageStatus(id: string, status: "unread" | "read" | "archived") {
    const res = await fetch("/api/admin/entity/contact_messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const json = await res.json();
    if (res.ok) {
      onMessagesChange(messages.map((m) => (m.id === id ? json.item : m)));
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={save} className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight">Contact Details</h2>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2 text-xs font-semibold text-white">
            <Save className="h-3.5 w-3.5" /> Save Contact Info
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <input placeholder="Heading" value={contact.heading} onChange={(e) => setContact({ ...contact, heading: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          <input placeholder="Email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          <input placeholder="Phone" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          <input placeholder="WhatsApp URL (https://wa.me/...)" value={contact.whatsapp} onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          <input placeholder="Location" value={contact.location} onChange={(e) => setContact({ ...contact, location: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
          <input placeholder="Form Button Label" value={contact.form_submit_label} onChange={(e) => setContact({ ...contact, form_submit_label: e.target.value })} className="rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
        </div>
        <textarea rows={2} placeholder="Subtitle" value={contact.subtitle} onChange={(e) => setContact({ ...contact, subtitle: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm" />
      </form>

      {/* Contact Message Inbox */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold tracking-tight">Message Inbox ({messages.length})</h3>
        </div>

        {messages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#292929] p-10 text-center text-xs text-[#A0A0A0]">
            No contact inquiries received yet.
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl border p-5 ${
                  m.status === "unread"
                    ? "border-[#7C5CFF]/50 bg-[#7C5CFF]/5"
                    : "border-[#292929] bg-[#121212]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{m.sender_name}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase ${m.status === "unread" ? "bg-[#7C5CFF] text-white" : "bg-white/10 text-[#A0A0A0]"}`}>
                        {m.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#A0A0A0]">
                      {m.sender_email} {m.sender_phone ? `· ${m.sender_phone}` : ""} · {formatRelativeTime(m.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <a href={`mailto:${m.sender_email}?subject=Re: ${encodeURIComponent(m.subject)}`} className="inline-flex items-center gap-1 rounded-lg border border-[#292929] px-2.5 py-1 text-[11px] hover:border-[#7C5CFF]">
                      <Mail className="h-3 w-3" /> Reply
                    </a>
                    {m.status !== "read" && (
                      <button type="button" onClick={() => updateMessageStatus(m.id, "read")} className="rounded-lg border border-[#292929] px-2.5 py-1 text-[11px] hover:border-emerald-500/40">Mark Read</button>
                    )}
                    {m.status !== "archived" && (
                      <button type="button" onClick={() => updateMessageStatus(m.id, "archived")} className="rounded-lg border border-[#292929] px-2.5 py-1 text-[11px]">Archive</button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        confirmAction("Delete Message", `Delete inquiry from ${m.sender_name}?`, async () => {
                          const res = await fetch(`/api/admin/entity/contact_messages?id=${m.id}`, { method: "DELETE" });
                          if (res.ok) onMessagesChange(messages.filter((x) => x.id !== m.id));
                        })
                      }
                      className="rounded-lg border border-[#292929] p-1.5 text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-xs font-medium text-white">{m.subject}</p>
                <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#ccc]">{m.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* WEBSITE SETTINGS (Theme, Colors, Fonts, Logo, Favicon, Footer, SEO, Backup)*/
/* -------------------------------------------------------------------------- */
export function WebsiteSettingsEditor({
  settings,
  media,
  snapshots,
  onMediaUploaded,
  onSettingsUpdated,
  onRestoreSnapshot,
}: {
  settings: SiteSettings;
  media: MediaItem[];
  snapshots: { id: string; version_number: number; is_active: boolean; note: string; created_at: string }[];
  onMediaUploaded: (item: MediaItem) => void;
  onSettingsUpdated: (next: SiteSettings) => void;
  onRestoreSnapshot: (snapshotId: string, versionNumber: number) => Promise<void>;
}) {
  const [form, setForm] = useState({
    brand_name: settings.brand_name,
    brand_tagline: settings.brand_tagline,
    logo_url: settings.logo_url || "",
    favicon_url: settings.favicon_url || "",
    theme_mode: settings.theme_mode as ThemeMode,
    accent_color: settings.accent_color,
    secondary_accent: settings.secondary_accent,
    font_family: settings.font_family as FontFamily,
    maintenance_mode: settings.maintenance_mode,
    maintenance_message: settings.maintenance_message,
  });
  const [footer, setFooter] = useState(settings.footer_data);
  const [navText, setNavText] = useState(
    (settings.footer_data.nav_links || []).map((l) => `${l.label} | ${l.href}`).join("\n")
  );
  const [seo, setSeo] = useState(settings.seo_data);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const nextNav = navText
        .split("\n")
        .map((line) => {
          const [label, ...rest] = line.split("|");
          return { label: (label || "").trim(), href: rest.join("|").trim() };
        })
        .filter((l) => l.label && l.href);

      const next = await patchSettings({
        ...form,
        logo_url: form.logo_url || null,
        favicon_url: form.favicon_url || null,
        footer_data: { ...footer, nav_links: nextNav },
        seo_data: seo,
      });
      onSettingsUpdated(next);
      toast.success("Website settings saved to draft.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Website Settings</h2>
          <p className="text-xs text-[#A0A0A0]">Global theme, colors, fonts, branding, SEO, footer, maintenance mode, and backups.</p>
        </div>
        <div className="flex gap-2">
          <a
            href="/api/admin/export"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#292929] bg-[#121212] px-4 py-2 text-xs font-medium hover:border-[#7C5CFF]"
          >
            <Download className="h-3.5 w-3.5" /> Export Backup JSON
          </a>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2 text-xs font-semibold text-white">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Settings Draft
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Branding & Theme */}
        <div className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6">
          <h3 className="text-sm font-semibold">Brand &amp; Visual Theme</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#A0A0A0]">Brand Name</label>
              <input value={form.brand_name} onChange={(e) => setForm({ ...form, brand_name: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A0A0A0]">Tagline</label>
              <input value={form.brand_tagline} onChange={(e) => setForm({ ...form, brand_tagline: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-[#A0A0A0]">Theme Mode</label>
              <select value={form.theme_mode} onChange={(e) => setForm({ ...form, theme_mode: e.target.value as ThemeMode })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs">
                <option value="dark">Dark (#080808)</option>
                <option value="light">Light (#F7F7F9)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A0A0A0]">Font Family</label>
              <select value={form.font_family} onChange={(e) => setForm({ ...form, font_family: e.target.value as FontFamily })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3 py-2 text-xs">
                <option value="syne">Syne Display + Space Grotesk</option>
                <option value="space_grotesk">Space Grotesk</option>
                <option value="sora">Sora</option>
                <option value="inter">Inter</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A0A0A0]">Accent Color</label>
              <div className="flex items-center gap-2 rounded-xl border border-[#292929] bg-[#080808] px-2 py-1.5">
                <input type="color" value={form.accent_color} onChange={(e) => setForm({ ...form, accent_color: e.target.value })} className="h-6 w-8 cursor-pointer bg-transparent" />
                <input value={form.accent_color} onChange={(e) => setForm({ ...form, accent_color: e.target.value })} className="w-full bg-transparent text-xs uppercase outline-none" />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ImageField label="Custom Logo" value={form.logo_url} folder="Branding" aspectClass="aspect-square" media={media} onMediaUploaded={onMediaUploaded} onChange={(n) => setForm({ ...form, logo_url: n.url })} />
            <ImageField label="Favicon" value={form.favicon_url} folder="Branding" aspectClass="aspect-square" media={media} onMediaUploaded={onMediaUploaded} onChange={(n) => setForm({ ...form, favicon_url: n.url })} />
          </div>
        </div>

        {/* SEO & Footer & Maintenance */}
        <div className="space-y-4">
          <div className="space-y-3 rounded-3xl border border-[#292929] bg-[#121212] p-6">
            <h3 className="text-sm font-semibold">SEO Metadata</h3>
            <input placeholder="SEO Title" value={seo.title} onChange={(e) => setSeo({ ...seo, title: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
            <textarea rows={2} placeholder="SEO Description" value={seo.description} onChange={(e) => setSeo({ ...seo, description: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
            <input placeholder="Keywords (comma-separated)" value={seo.keywords} onChange={(e) => setSeo({ ...seo, keywords: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
          </div>

          <div className="space-y-3 rounded-3xl border border-[#292929] bg-[#121212] p-6">
            <h3 className="text-sm font-semibold">Footer &amp; Navigation</h3>
            <input placeholder="Footer tagline" value={footer.tagline} onChange={(e) => setFooter({ ...footer, tagline: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
            <input placeholder="Copyright text" value={footer.copyright_text} onChange={(e) => setFooter({ ...footer, copyright_text: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
            <textarea rows={4} placeholder="Nav links: Label | #href (one per line)" value={navText} onChange={(e) => setNavText(e.target.value)} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 font-mono text-xs" />
          </div>

          <div className="space-y-3 rounded-3xl border border-[#292929] bg-[#121212] p-6">
            <label className="flex items-center justify-between text-sm font-semibold">
              <span>Maintenance Mode</span>
              <input type="checkbox" checked={form.maintenance_mode} onChange={(e) => setForm({ ...form, maintenance_mode: e.target.checked })} className="h-4 w-4 accent-[#7C5CFF]" />
            </label>
            <textarea rows={2} value={form.maintenance_message} onChange={(e) => setForm({ ...form, maintenance_message: e.target.value })} className="w-full rounded-xl border border-[#292929] bg-[#080808] px-3.5 py-2 text-xs" />
          </div>
        </div>
      </div>

      {/* Snapshot Version History */}
      <div className="space-y-3 rounded-3xl border border-[#292929] bg-[#121212] p-6">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#7C5CFF]" />
          <h3 className="text-sm font-semibold">Published Version History</h3>
        </div>
        {snapshots.length === 0 ? (
          <p className="text-xs text-[#A0A0A0]">No published snapshots yet. Click Publish Changes to create v1.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {snapshots.map((sn) => (
              <div key={sn.id} className="flex items-center justify-between rounded-xl border border-[#292929] bg-[#080808] p-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">v{sn.version_number}</span>
                    {sn.is_active && <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-400">Live</span>}
                  </div>
                  <p className="truncate text-[10px] text-[#A0A0A0]">{formatRelativeTime(sn.created_at)}</p>
                </div>
                {!sn.is_active && (
                  <button type="button" onClick={() => onRestoreSnapshot(sn.id, sn.version_number)} className="inline-flex items-center gap-1 rounded-lg border border-[#292929] px-2.5 py-1 text-[10px] hover:border-[#7C5CFF]">
                    <RotateCcw className="h-3 w-3" /> Load Draft
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </form>
  );
}
