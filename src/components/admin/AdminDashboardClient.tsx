"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileCode2,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  RotateCcw,
  Settings,
  Share2,
  Shield,
  Sparkles,
  User,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type {
  ActivityLog,
  ContactMessage,
  MediaItem,
  SiteSettings,
  SiteSnapshotPayload,
} from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";
import { MediaLibraryPanel } from "./editors/MediaLibraryPanel";
import { ProjectsEditor } from "./editors/ProjectsEditor";
import {
  ExperienceEditor,
  SectionsEditor,
  ServicesEditor,
  SkillsEditor,
  SocialLinksEditor,
  TestimonialsEditor,
} from "./editors/CollectionsEditors";
import {
  AboutEditor,
  ContactEditor,
  HeroEditor,
  WebsiteSettingsEditor,
} from "./editors/SettingsEditors";

type TabId =
  | "dashboard"
  | "content"
  | "hero"
  | "about"
  | "skills"
  | "projects"
  | "services"
  | "experience"
  | "testimonials"
  | "media"
  | "contact"
  | "social"
  | "settings"
  | "security";

const SIDEBAR_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "content", label: "Website Content", icon: Layers },
  { id: "hero", label: "Hero Section", icon: Sparkles },
  { id: "about", label: "About Me", icon: User },
  { id: "skills", label: "Skills", icon: FileCode2 },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "services", label: "Services", icon: Wrench },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "testimonials", label: "Testimonials", icon: MessageSquareQuote },
  { id: "media", label: "Gallery / Media Library", icon: ImageIcon },
  { id: "contact", label: "Contact Details", icon: Mail },
  { id: "social", label: "Social Links", icon: Share2 },
  { id: "settings", label: "Website Settings", icon: Settings },
  { id: "security", label: "Security", icon: Shield },
];

interface SnapshotSummary {
  id: string;
  version_number: number;
  is_active: boolean;
  note: string;
  created_at: string;
}

export function AdminDashboardClient({
  initialEmail,
  initialName,
}: {
  initialEmail: string;
  initialName: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  const [draft, setDraft] = useState<SiteSnapshotPayload | null>(null);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [snapshots, setSnapshots] = useState<SnapshotSummary[]>([]);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPw, setUpdatingPw] = useState(false);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/bootstrap", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.push("/admin/login");
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to load CMS data.");
        return;
      }
      setDraft(json.draft);
      setMedia(json.media ?? []);
      setMessages(json.messages ?? []);
      setLogs(json.logs ?? []);
      setSnapshots(json.snapshots ?? []);
    } catch {
      toast.error("Network error loading dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  function markDirty() {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            settings: { ...prev.settings, has_unpublished_changes: true },
          }
        : prev
    );
  }

  function updateSettings(next: SiteSettings) {
    setDraft((prev) => (prev ? { ...prev, settings: next } : prev));
  }

  function handleMediaUploaded(item: MediaItem) {
    setMedia((prev) => [item, ...prev]);
  }

  function confirmAction(title: string, message: string, onConfirm: () => Promise<void>) {
    setConfirmState({ title, message, onConfirm });
  }

  async function handlePublish() {
    setPublishing(true);
    try {
      const res = await fetch("/api/admin/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: "Published from CMS dashboard" }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Publish failed.");
        return;
      }
      toast.success(`Published Version v${json.snapshot.version_number} live!`);
      await loadBootstrap();
    } finally {
      setPublishing(false);
    }
  }

  function handleDiscard() {
    confirmAction(
      "Discard Unpublished Changes",
      "This will revert every unpublished draft edit back to your currently live published website. Continue?",
      async () => {
        setDiscarding(true);
        try {
          const res = await fetch("/api/admin/discard", { method: "POST" });
          const json = await res.json();
          if (!res.ok) {
            toast.error(json.error || "Could not discard changes.");
            return;
          }
          toast.success(`Restored draft to live v${json.versionNumber}.`);
          await loadBootstrap();
        } finally {
          setDiscarding(false);
        }
      }
    );
  }

  async function handleRestoreSnapshot(snapshotId: string, versionNumber: number) {
    confirmAction(
      `Restore v${versionNumber} to Draft`,
      `Load snapshot v${versionNumber} into your working draft? It will not go live until you click Publish Changes.`,
      async () => {
        const res = await fetch("/api/admin/restore-snapshot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ snapshotId }),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json.error || "Restore failed.");
          return;
        }
        toast.success(`Loaded v${versionNumber} into draft.`);
        await loadBootstrap();
      }
    );
  }

  async function handleLogout() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // Continue with server-side signout regardless
    }
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    toast.success("Signed out.");
    router.push("/admin/login");
    router.refresh();
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 10) {
      toast.error("Password must be at least 10 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setUpdatingPw(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        toast.error(error.message);
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password updated securely.");
    } finally {
      setUpdatingPw(false);
    }
  }

  const unreadCount = messages.filter((m) => m.status === "unread").length;
  const hasUnpublished = !!draft?.settings?.has_unpublished_changes;

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-[#292929] px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C5CFF] text-xs font-bold text-white">
          CMS
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">Portfolio Admin</p>
          <p className="truncate text-[10px] text-[#A0A0A0]">{initialEmail}</p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${
                active
                  ? "bg-[#7C5CFF] text-white shadow-lg shadow-[#7C5CFF]/25"
                  : "text-[#A0A0A0] hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </span>
              {item.id === "contact" && unreadCount > 0 && (
                <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#292929] p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-red-400 transition hover:bg-red-500/10"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#080808] text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#292929] bg-[#0E0E11] lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 h-full w-72 border-r border-[#292929] bg-[#0E0E11]">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-[#A0A0A0]"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent Top Publish Bar */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#292929] bg-[#0E0E11]/95 px-4 py-3 backdrop-blur-xl md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-[#292929] p-2 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              {hasUnpublished ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-[11px] font-medium text-amber-300">
                  <Clock className="h-3 w-3" />
                  Unpublished Draft Changes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-medium text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  All Changes Live
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#292929] px-3 py-2 text-xs text-[#A0A0A0] transition hover:text-white"
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Live Site</span>
              <ExternalLink className="h-3 w-3" />
            </Link>

            <Link
              href="/admin/preview"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#292929] bg-[#16161b] px-3.5 py-2 text-xs font-medium text-white transition hover:border-[#7C5CFF]"
            >
              <Eye className="h-3.5 w-3.5 text-[#7C5CFF]" />
              Preview Draft
            </Link>

            <button
              type="button"
              onClick={handleDiscard}
              disabled={discarding || !hasUnpublished}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#292929] px-3.5 py-2 text-xs font-medium text-[#A0A0A0] transition hover:border-red-500/40 hover:text-red-300 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Discard
            </button>

            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#6a49f5] disabled:opacity-60"
            >
              {publishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              Publish Changes
            </button>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 p-5 md:p-8">
          {loading || !draft ? (
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-xs text-[#A0A0A0]">
              <Loader2 className="h-7 w-7 animate-spin text-[#7C5CFF]" />
              Loading your portfolio CMS...
            </div>
          ) : (
            <>
              {/* 1. DASHBOARD OVERVIEW */}
              {activeTab === "dashboard" && (
                <div className="space-y-8">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                      Welcome back, {initialName}
                    </h1>
                    <p className="mt-1 text-xs text-[#A0A0A0]">
                      Edit drafts privately, preview changes at any time, and click{" "}
                      <strong className="text-white">Publish Changes</strong> to update your public portfolio.
                    </p>
                  </div>

                  {/* Live Database Counters */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: "Total Projects", value: draft.projects.length, tab: "projects" as TabId, icon: FolderKanban },
                      { label: "Uploaded Images", value: media.length, tab: "media" as TabId, icon: ImageIcon },
                      { label: "Active Services", value: draft.services.length, tab: "services" as TabId, icon: Wrench },
                      { label: "Contact Messages", value: messages.length, sub: `${unreadCount} unread`, tab: "contact" as TabId, icon: Mail },
                    ].map((stat) => {
                      const Icon = stat.icon;
                      return (
                        <button
                          key={stat.label}
                          type="button"
                          onClick={() => setActiveTab(stat.tab)}
                          className="group rounded-2xl border border-[#292929] bg-[#121212] p-5 text-left transition hover:border-[#7C5CFF]/60"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-[#A0A0A0]">{stat.label}</span>
                            <Icon className="h-4 w-4 text-[#7C5CFF]" />
                          </div>
                          <div className="mt-3 text-3xl font-bold tracking-tight">
                            {stat.value}
                          </div>
                          {stat.sub && (
                            <div className="mt-1 text-[11px] text-[#7C5CFF]">{stat.sub}</div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid gap-6 lg:grid-cols-12">
                    {/* Quick Edit Shortcuts */}
                    <div className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6 lg:col-span-5">
                      <h2 className="text-sm font-semibold">Quick Edit Shortcuts</h2>
                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          { label: "Edit Hero", tab: "hero" as TabId },
                          { label: "About & CV", tab: "about" as TabId },
                          { label: "Add Project", tab: "projects" as TabId },
                          { label: "Upload Media", tab: "media" as TabId },
                          { label: "Reorder Sections", tab: "content" as TabId },
                          { label: "Colors & Fonts", tab: "settings" as TabId },
                        ].map((q) => (
                          <button
                            key={q.label}
                            type="button"
                            onClick={() => setActiveTab(q.tab)}
                            className="rounded-xl border border-[#292929] bg-[#080808] px-3 py-3 text-left text-xs font-medium transition hover:border-[#7C5CFF] hover:text-white"
                          >
                            {q.label} →
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Recent Edits Log */}
                    <div className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6 lg:col-span-7">
                      <h2 className="text-sm font-semibold">Recent Activity</h2>
                      {logs.length === 0 ? (
                        <p className="text-xs text-[#A0A0A0]">
                          Your edits and publish actions will appear here.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#292929]">
                          {logs.slice(0, 8).map((log) => (
                            <div key={log.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                              <div>
                                <span className="font-semibold capitalize text-[#7C5CFF]">
                                  {log.action}
                                </span>{" "}
                                <span className="text-white">{log.entity_type}</span>
                                {log.entity_title && (
                                  <span className="text-[#A0A0A0]"> — {log.entity_title}</span>
                                )}
                              </div>
                              <span className="shrink-0 text-[10px] text-[#A0A0A0]">
                                {formatRelativeTime(log.created_at)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "content" && (
                <SectionsEditor
                  sections={draft.sections}
                  media={media}
                  onMediaUploaded={handleMediaUploaded}
                  onChange={(sections) => setDraft({ ...draft, sections })}
                  onDirty={markDirty}
                  confirmAction={confirmAction}
                />
              )}

              {activeTab === "hero" && (
                <HeroEditor
                  settings={draft.settings}
                  media={media}
                  onMediaUploaded={handleMediaUploaded}
                  onSettingsUpdated={updateSettings}
                />
              )}

              {activeTab === "about" && (
                <AboutEditor
                  settings={draft.settings}
                  media={media}
                  onMediaUploaded={handleMediaUploaded}
                  onSettingsUpdated={updateSettings}
                />
              )}

              {activeTab === "skills" && (
                <SkillsEditor
                  skills={draft.skills}
                  onChange={(skills) => setDraft({ ...draft, skills })}
                  onDirty={markDirty}
                  confirmAction={confirmAction}
                />
              )}

              {activeTab === "projects" && (
                <ProjectsEditor
                  projects={draft.projects}
                  media={media}
                  onMediaUploaded={handleMediaUploaded}
                  onChange={(projects) => setDraft({ ...draft, projects })}
                  onDirty={markDirty}
                  confirmAction={confirmAction}
                />
              )}

              {activeTab === "services" && (
                <ServicesEditor
                  services={draft.services}
                  media={media}
                  onMediaUploaded={handleMediaUploaded}
                  onChange={(services) => setDraft({ ...draft, services })}
                  onDirty={markDirty}
                  confirmAction={confirmAction}
                />
              )}

              {activeTab === "experience" && (
                <ExperienceEditor
                  experiences={draft.experiences}
                  onChange={(experiences) => setDraft({ ...draft, experiences })}
                  onDirty={markDirty}
                  confirmAction={confirmAction}
                />
              )}

              {activeTab === "testimonials" && (
                <TestimonialsEditor
                  testimonials={draft.testimonials}
                  media={media}
                  onMediaUploaded={handleMediaUploaded}
                  onChange={(testimonials) => setDraft({ ...draft, testimonials })}
                  onDirty={markDirty}
                  confirmAction={confirmAction}
                />
              )}

              {activeTab === "media" && (
                <MediaLibraryPanel
                  media={media}
                  onChange={setMedia}
                  confirmAction={confirmAction}
                />
              )}

              {activeTab === "contact" && (
                <ContactEditor
                  settings={draft.settings}
                  messages={messages}
                  onSettingsUpdated={updateSettings}
                  onMessagesChange={setMessages}
                  confirmAction={confirmAction}
                />
              )}

              {activeTab === "social" && (
                <SocialLinksEditor
                  links={draft.social_links}
                  onChange={(social_links) => setDraft({ ...draft, social_links })}
                  onDirty={markDirty}
                  confirmAction={confirmAction}
                />
              )}

              {activeTab === "settings" && (
                <WebsiteSettingsEditor
                  settings={draft.settings}
                  media={media}
                  snapshots={snapshots}
                  onMediaUploaded={handleMediaUploaded}
                  onSettingsUpdated={updateSettings}
                  onRestoreSnapshot={handleRestoreSnapshot}
                />
              )}

              {/* 14. SECURITY */}
              {activeTab === "security" && (
                <div className="max-w-xl space-y-6">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">Security &amp; Account</h2>
                    <p className="text-xs text-[#A0A0A0]">
                      Protected by Supabase Auth, Row Level Security (RLS), and server-side admin verification.
                    </p>
                  </div>

                  <div className="rounded-3xl border border-[#292929] bg-[#121212] p-6 text-xs">
                    <div className="text-[#A0A0A0]">Signed in administrator</div>
                    <div className="mt-1 text-sm font-semibold">{initialEmail}</div>
                    <div className="mt-2 inline-flex rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-medium text-emerald-400">
                      Verified Admin Role (profiles.is_admin = true)
                    </div>
                  </div>

                  <form
                    onSubmit={handleChangePassword}
                    className="space-y-4 rounded-3xl border border-[#292929] bg-[#121212] p-6"
                  >
                    <h3 className="text-sm font-semibold">Change Password</h3>
                    <input
                      required
                      minLength={10}
                      type="password"
                      placeholder="New password (min 10 chars)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full rounded-xl border border-[#292929] bg-[#080808] px-4 py-2.5 text-sm outline-none focus:border-[#7C5CFF]"
                    />
                    <input
                      required
                      minLength={10}
                      type="password"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full rounded-xl border border-[#292929] bg-[#080808] px-4 py-2.5 text-sm outline-none focus:border-[#7C5CFF]"
                    />
                    <button
                      type="submit"
                      disabled={updatingPw}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#7C5CFF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#6a49f5]"
                    >
                      {updatingPw && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Update Password
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Confirmation Modal */}
      {confirmState && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#292929] bg-[#121212] p-6 shadow-2xl">
            <h3 className="text-base font-bold">{confirmState.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A0A0A0]">
              {confirmState.message}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="rounded-xl border border-[#292929] px-4 py-2 text-xs text-[#A0A0A0] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmState.onConfirm;
                  setConfirmState(null);
                  await fn();
                }}
                className="rounded-xl bg-red-500 px-4 py-2 text-xs font-semibold text-white hover:bg-red-600"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
