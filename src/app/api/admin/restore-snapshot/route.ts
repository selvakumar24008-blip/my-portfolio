import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { logActivity, markUnpublishedChanges } from "@/lib/cms";
import type { SiteSnapshotPayload } from "@/lib/types";

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const snapshotId = body?.snapshotId;
    if (!snapshotId || typeof snapshotId !== "string") {
      return NextResponse.json({ error: "Missing snapshotId." }, { status: 400 });
    }

    const { data: snapRow, error } = await admin.supabase
      .from("site_snapshots")
      .select("id, version_number, payload")
      .eq("id", snapshotId)
      .single();

    if (error || !snapRow?.payload) {
      return NextResponse.json({ error: "Snapshot not found." }, { status: 404 });
    }

    const snap = snapRow.payload as SiteSnapshotPayload;
    const { supabase } = admin;

    if (snap.settings) {
      await supabase.from("site_settings").upsert(
        {
          id: 1,
          brand_name: snap.settings.brand_name,
          brand_tagline: snap.settings.brand_tagline,
          logo_url: snap.settings.logo_url,
          favicon_url: snap.settings.favicon_url,
          cv_url: snap.settings.cv_url,
          cv_file_name: snap.settings.cv_file_name,
          theme_mode: snap.settings.theme_mode,
          accent_color: snap.settings.accent_color,
          secondary_accent: snap.settings.secondary_accent,
          font_family: snap.settings.font_family,
          hero_data: snap.settings.hero_data,
          about_data: snap.settings.about_data,
          contact_data: snap.settings.contact_data,
          footer_data: snap.settings.footer_data,
          seo_data: snap.settings.seo_data,
          maintenance_mode: snap.settings.maintenance_mode,
          maintenance_message: snap.settings.maintenance_message,
          has_unpublished_changes: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );
    }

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

    const projects = (snap.projects ?? []).map((p) => {
      const copy = { ...p };
      delete copy.images;
      return copy;
    });
    const allImages = (snap.projects ?? []).flatMap((p) => p.images ?? []);
    await syncTable("project_images", []);
    await syncTable("projects", projects);
    if (allImages.length > 0) {
      await supabase.from("project_images").upsert(allImages, { onConflict: "id" });
    }

    await markUnpublishedChanges(admin);
    await logActivity(admin, {
      action: "restored_draft",
      entityType: "site",
      entityTitle: `Loaded v${snapRow.version_number} into draft`,
      summary: "Restored historical snapshot to working draft (click Publish to go live).",
    });

    return NextResponse.json({ ok: true, versionNumber: snapRow.version_number });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to restore snapshot.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
