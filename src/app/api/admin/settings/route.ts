import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { siteSettingsPatchSchema } from "@/lib/validators";
import { logActivity, markUnpublishedChanges } from "@/lib/cms";
import { DEFAULT_PORTFOLIO_CONTENT } from "@/lib/default-content";

export async function PATCH(request: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = siteSettingsPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings payload." },
        { status: 400 }
      );
    }

    const { data: existing } = await admin.supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    const base = existing ?? DEFAULT_PORTFOLIO_CONTENT.settings;
    const patch = parsed.data;

    const merged = {
      id: 1,
      brand_name: patch.brand_name ?? base.brand_name,
      brand_tagline: patch.brand_tagline ?? base.brand_tagline,
      logo_url: patch.logo_url !== undefined ? patch.logo_url : base.logo_url,
      favicon_url:
        patch.favicon_url !== undefined ? patch.favicon_url : base.favicon_url,
      cv_url: patch.cv_url !== undefined ? patch.cv_url : base.cv_url,
      cv_file_name:
        patch.cv_file_name !== undefined ? patch.cv_file_name : base.cv_file_name,
      theme_mode: patch.theme_mode ?? base.theme_mode,
      accent_color: patch.accent_color ?? base.accent_color,
      secondary_accent: patch.secondary_accent ?? base.secondary_accent,
      font_family: patch.font_family ?? base.font_family,
      hero_data: patch.hero_data
        ? { ...(base.hero_data || {}), ...patch.hero_data }
        : base.hero_data,
      about_data: patch.about_data
        ? { ...(base.about_data || {}), ...patch.about_data }
        : base.about_data,
      contact_data: patch.contact_data
        ? { ...(base.contact_data || {}), ...patch.contact_data }
        : base.contact_data,
      footer_data: patch.footer_data
        ? { ...(base.footer_data || {}), ...patch.footer_data }
        : base.footer_data,
      seo_data: patch.seo_data
        ? { ...(base.seo_data || {}), ...patch.seo_data }
        : base.seo_data,
      maintenance_mode: patch.maintenance_mode ?? base.maintenance_mode,
      maintenance_message: patch.maintenance_message ?? base.maintenance_message,
      has_unpublished_changes: true,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await admin.supabase
      .from("site_settings")
      .upsert(merged, { onConflict: "id" })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await markUnpublishedChanges(admin);
    await logActivity(admin, {
      action: "updated",
      entityType: "settings",
      entityTitle: Object.keys(patch).slice(0, 3).join(", "),
      summary: "Saved draft updates to site settings.",
    });

    return NextResponse.json({ settings: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save settings.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
