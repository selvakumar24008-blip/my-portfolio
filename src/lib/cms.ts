import type { AuthenticatedAdmin } from "./auth";
import { compileWorkingDraftSnapshot } from "./data";
import type { SiteSnapshotPayload } from "./types";

export async function markUnpublishedChanges(admin: AuthenticatedAdmin) {
  await admin.supabase
    .from("site_settings")
    .update({ has_unpublished_changes: true, updated_at: new Date().toISOString() })
    .eq("id", 1);
}

export async function logActivity(
  admin: AuthenticatedAdmin,
  params: {
    action: string;
    entityType: string;
    entityTitle?: string;
    summary?: string;
  }
) {
  await admin.supabase.from("activity_logs").insert({
    actor_id: admin.userId,
    actor_email: admin.email,
    action: params.action,
    entity_type: params.entityType,
    entity_title: params.entityTitle ?? "",
    summary: params.summary ?? "",
  });
}

/**
 * Compiles all working draft tables into an immutable published snapshot
 * and activates it atomically for public visitors.
 */
export async function publishCurrentDraft(
  admin: AuthenticatedAdmin,
  note = "Published from admin dashboard"
) {
  const payload = await compileWorkingDraftSnapshot(admin);

  // Mark existing active snapshots inactive
  await admin.supabase
    .from("site_snapshots")
    .update({ is_active: false })
    .eq("is_active", true);

  // Insert new active snapshot
  const { data: snapshot, error } = await admin.supabase
    .from("site_snapshots")
    .insert({
      payload,
      is_active: true,
      note,
      published_by: admin.userId,
    })
    .select("id, version_number, created_at")
    .single();

  if (error) throw error;

  // Mark all working items as published & clear unpublished flag
  const now = new Date().toISOString();
  await Promise.all([
    admin.supabase
      .from("site_settings")
      .update({ has_unpublished_changes: false, published_at: now, updated_at: now })
      .eq("id", 1),
    admin.supabase.from("skills").update({ status: "published" }).neq("status", "published"),
    admin.supabase.from("projects").update({ status: "published" }).neq("status", "published"),
    admin.supabase.from("services").update({ status: "published" }).neq("status", "published"),
    admin.supabase
      .from("experiences")
      .update({ status: "published" })
      .neq("status", "published"),
    admin.supabase
      .from("testimonials")
      .update({ status: "published" })
      .neq("status", "published"),
  ]);

  await logActivity(admin, {
    action: "published",
    entityType: "site",
    entityTitle: `Version v${snapshot.version_number}`,
    summary: note,
  });

  return snapshot;
}

/**
 * Restores all working draft tables back to the active published snapshot.
 */
export async function discardDraftToPublished(admin: AuthenticatedAdmin) {
  const { data: active, error } = await admin.supabase
    .from("site_snapshots")
    .select("version_number, payload")
    .eq("is_active", true)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!active?.payload) {
    throw new Error("No published snapshot exists to restore from.");
  }

  const snap = active.payload as SiteSnapshotPayload;
  const { supabase } = admin;

  // 1. Restore site_settings
  const { settings } = snap;
  if (settings) {
    await supabase.from("site_settings").upsert(
      {
        id: 1,
        brand_name: settings.brand_name,
        brand_tagline: settings.brand_tagline,
        logo_url: settings.logo_url,
        favicon_url: settings.favicon_url,
        cv_url: settings.cv_url,
        cv_file_name: settings.cv_file_name,
        theme_mode: settings.theme_mode,
        accent_color: settings.accent_color,
        secondary_accent: settings.secondary_accent,
        font_family: settings.font_family,
        hero_data: settings.hero_data,
        about_data: settings.about_data,
        contact_data: settings.contact_data,
        footer_data: settings.footer_data,
        seo_data: settings.seo_data,
        maintenance_mode: settings.maintenance_mode,
        maintenance_message: settings.maintenance_message,
        has_unpublished_changes: false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
  }

  // Helper to sync a flat table with snapshot rows
  async function syncTable<T extends { id: string }>(table: string, rows: T[]) {
    const keepIds = rows.map((r) => r.id);
    if (keepIds.length === 0) {
      await supabase.from(table).delete().neq("id", "00000000-0000-0000-0000-000000000000");
    } else {
      await supabase
        .from(table)
        .delete()
        .not("id", "in", `(${keepIds.map((id) => `"${id}"`).join(",")})`);
      await supabase.from(table).upsert(rows, { onConflict: "id" });
    }
  }

  await syncTable("sections", snap.sections ?? []);
  await syncTable("skills", snap.skills ?? []);
  await syncTable("services", snap.services ?? []);
  await syncTable("experiences", snap.experiences ?? []);
  await syncTable("testimonials", snap.testimonials ?? []);
  await syncTable("social_links", snap.social_links ?? []);

  // Projects + nested project_images
  const projects = (snap.projects ?? []).map((p) => {
    const copy = { ...p };
    delete copy.images;
    return copy;
  });
  const allProjectImages = (snap.projects ?? []).flatMap((p) => p.images ?? []);
  await syncTable("project_images", []);
  await syncTable("projects", projects);
  if (allProjectImages.length > 0) {
    await supabase.from("project_images").upsert(allProjectImages, { onConflict: "id" });
  }

  await logActivity(admin, {
    action: "discarded",
    entityType: "site",
    entityTitle: `Restored v${active.version_number}`,
    summary: "Discarded unpublished draft changes and restored active snapshot.",
  });

  return { versionNumber: active.version_number };
}
