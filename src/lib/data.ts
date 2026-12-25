import { DEFAULT_PORTFOLIO_CONTENT } from "./default-content";
import { createPublicSupabaseClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";
import type {
  PortfolioDataResult,
  Project,
  ProjectImage,
  SiteSnapshotPayload,
} from "./types";
import type { AuthenticatedAdmin } from "./auth";

/**
 * PUBLIC read: fetches ONLY the active published snapshot from `site_snapshots`.
 * Unpublished drafts are NEVER exposed here.
 */
export async function getPublishedPortfolio(): Promise<PortfolioDataResult> {
  if (!isSupabaseConfigured()) {
    return {
      data: DEFAULT_PORTFOLIO_CONTENT,
      source: "fallback",
      supabaseConfigured: false,
      hasPublishedSnapshot: false,
      publishedAt: null,
    };
  }

  try {
    const supabase = createPublicSupabaseClient();
    if (!supabase) {
      return {
        data: DEFAULT_PORTFOLIO_CONTENT,
        source: "fallback",
        supabaseConfigured: false,
        hasPublishedSnapshot: false,
      };
    }

    const { data, error } = await supabase
      .from("site_snapshots")
      .select("version_number, payload, created_at")
      .eq("is_active", true)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data?.payload) {
      return {
        data: DEFAULT_PORTFOLIO_CONTENT,
        source: "fallback",
        supabaseConfigured: true,
        hasPublishedSnapshot: false,
        publishedAt: null,
      };
    }

    return {
      data: normalizeSnapshot(data.payload as SiteSnapshotPayload),
      source: "snapshot",
      supabaseConfigured: true,
      hasPublishedSnapshot: true,
      versionNumber: data.version_number,
      publishedAt: data.created_at,
    };
  } catch {
    return {
      data: DEFAULT_PORTFOLIO_CONTENT,
      source: "fallback",
      supabaseConfigured: true,
      hasPublishedSnapshot: false,
    };
  }
}

/**
 * ADMIN-ONLY read: compiles live working draft data from all normalized CMS tables.
 */
export async function compileWorkingDraftSnapshot(
  admin: AuthenticatedAdmin
): Promise<SiteSnapshotPayload> {
  const { supabase } = admin;

  const [
    settingsRes,
    sectionsRes,
    skillsRes,
    projectsRes,
    projectImagesRes,
    servicesRes,
    experiencesRes,
    testimonialsRes,
    socialRes,
  ] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("sections").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("skills")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("projects")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("project_images")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase.from("services").select("*").order("sort_order", { ascending: true }),
    supabase.from("experiences").select("*").order("sort_order", { ascending: true }),
    supabase.from("testimonials").select("*").order("sort_order", { ascending: true }),
    supabase.from("social_links").select("*").order("sort_order", { ascending: true }),
  ]);

  const imagesByProject = new Map<string, ProjectImage[]>();
  for (const img of (projectImagesRes.data ?? []) as ProjectImage[]) {
    const list = imagesByProject.get(img.project_id) ?? [];
    list.push(img);
    imagesByProject.set(img.project_id, list);
  }

  const projects: Project[] = ((projectsRes.data ?? []) as Project[]).map((p) => ({
    ...p,
    images: imagesByProject.get(p.id) ?? [],
  }));

  return normalizeSnapshot({
    settings: settingsRes.data ?? DEFAULT_PORTFOLIO_CONTENT.settings,
    sections: sectionsRes.data ?? [],
    skills: skillsRes.data ?? [],
    projects,
    services: servicesRes.data ?? [],
    experiences: experiencesRes.data ?? [],
    testimonials: testimonialsRes.data ?? [],
    social_links: socialRes.data ?? [],
  });
}

function normalizeSnapshot(raw: Partial<SiteSnapshotPayload>): SiteSnapshotPayload {
  const def = DEFAULT_PORTFOLIO_CONTENT;
  return {
    settings: {
      ...def.settings,
      ...(raw.settings ?? {}),
      hero_data: { ...def.settings.hero_data, ...(raw.settings?.hero_data ?? {}) },
      about_data: { ...def.settings.about_data, ...(raw.settings?.about_data ?? {}) },
      contact_data: { ...def.settings.contact_data, ...(raw.settings?.contact_data ?? {}) },
      footer_data: { ...def.settings.footer_data, ...(raw.settings?.footer_data ?? {}) },
      seo_data: { ...def.settings.seo_data, ...(raw.settings?.seo_data ?? {}) },
    },
    sections: Array.isArray(raw.sections) ? raw.sections : [],
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    projects: Array.isArray(raw.projects) ? raw.projects : [],
    services: Array.isArray(raw.services) ? raw.services : [],
    experiences: Array.isArray(raw.experiences) ? raw.experiences : [],
    testimonials: Array.isArray(raw.testimonials) ? raw.testimonials : [],
    social_links: Array.isArray(raw.social_links) ? raw.social_links : [],
  };
}
