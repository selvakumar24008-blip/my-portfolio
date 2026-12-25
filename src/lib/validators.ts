import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (v) =>
      v === "" ||
      v.startsWith("/") ||
      v.startsWith("#") ||
      v.startsWith("https://") ||
      v.startsWith("http://") ||
      v.startsWith("mailto:") ||
      v.startsWith("tel:"),
    { message: "Must be a valid http(s), mailto, tel, relative path, or #anchor URL." }
  )
  .optional()
  .nullable();

export const contactMessageSchema = z.object({
  sender_name: z.string().trim().min(2, "Please enter your name.").max(120),
  sender_email: z.string().trim().email("Please enter a valid email address.").max(180),
  sender_phone: z.string().trim().max(40).optional().default(""),
  subject: z.string().trim().max(200).optional().default("Portfolio Inquiry"),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters about your project.")
    .max(5000),
  website: z.string().optional(), // honeypot field
});

export const siteSettingsPatchSchema = z.object({
  brand_name: z.string().trim().min(1).max(120).optional(),
  brand_tagline: z.string().trim().max(240).optional(),
  logo_url: optionalUrl,
  favicon_url: optionalUrl,
  cv_url: optionalUrl,
  cv_file_name: z.string().trim().max(200).optional().nullable(),
  theme_mode: z.enum(["dark", "light"]).optional(),
  accent_color: z
    .string()
    .trim()
    .regex(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, "Invalid hex color")
    .optional(),
  secondary_accent: z
    .string()
    .trim()
    .regex(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, "Invalid hex color")
    .optional(),
  font_family: z.enum(["syne", "inter", "space_grotesk", "sora"]).optional(),
  hero_data: z.record(z.unknown()).optional(),
  about_data: z.record(z.unknown()).optional(),
  contact_data: z.record(z.unknown()).optional(),
  footer_data: z.record(z.unknown()).optional(),
  seo_data: z.record(z.unknown()).optional(),
  maintenance_mode: z.boolean().optional(),
  maintenance_message: z.string().trim().max(1000).optional(),
});

export const sectionSchema = z.object({
  key: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/),
  type: z.enum(["builtin", "custom"]).default("custom"),
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(500).default(""),
  content: z.record(z.unknown()).default({}),
  is_enabled: z.boolean().default(true),
  sort_order: z.number().int().min(0).default(0),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(80),
  proficiency: z.number().int().min(1).max(100),
  icon: z.string().trim().max(60).default("Sparkles"),
  description: z.string().trim().max(600).default(""),
  is_featured: z.boolean().default(false),
  sort_order: z.number().int().min(0).default(0),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const projectSchema = z.object({
  title: z.string().trim().min(1).max(160),
  slug: z.string().trim().min(1).max(180),
  summary: z.string().trim().max(600).default(""),
  description: z.string().trim().max(8000).default(""),
  category: z.string().trim().min(1).max(80),
  tools: z.array(z.string().trim()).default([]),
  project_url: optionalUrl,
  repo_url: optionalUrl,
  client_name: z.string().trim().max(140).default(""),
  project_date: z.string().trim().optional().nullable(),
  cover_image_url: optionalUrl,
  cover_image_alt: z.string().trim().max(240).default(""),
  cover_position: z.string().trim().max(40).default("50% 50%"),
  aspect_ratio: z.string().trim().max(20).default("16/10"),
  is_featured: z.boolean().default(false),
  sort_order: z.number().int().min(0).default(0),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const serviceSchema = z.object({
  title: z.string().trim().min(1).max(140),
  slug: z.string().trim().min(1).max(160),
  short_description: z.string().trim().max(500).default(""),
  description: z.string().trim().max(4000).default(""),
  image_url: optionalUrl,
  image_alt: z.string().trim().max(240).default(""),
  image_position: z.string().trim().max(40).default("50% 50%"),
  icon: z.string().trim().max(60).default("Layers"),
  features: z.array(z.string().trim()).default([]),
  price_label: z.string().trim().max(80).default("Custom Quote"),
  cta_label: z.string().trim().max(80).default("Start a Project"),
  cta_href: optionalUrl,
  is_featured: z.boolean().default(false),
  sort_order: z.number().int().min(0).default(0),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const experienceSchema = z.object({
  entry_type: z.enum(["experience", "education", "certification", "achievement"]),
  title: z.string().trim().min(1).max(160),
  organization: z.string().trim().max(160).default(""),
  location: z.string().trim().max(120).default(""),
  start_date: z.string().trim().max(40).default(""),
  end_date: z.string().trim().max(40).default(""),
  is_current: z.boolean().default(false),
  description: z.string().trim().max(3000).default(""),
  highlights: z.array(z.string().trim()).default([]),
  credential_url: optionalUrl,
  sort_order: z.number().int().min(0).default(0),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const testimonialSchema = z.object({
  client_name: z.string().trim().min(1).max(120),
  role_company: z.string().trim().max(160).default(""),
  feedback: z.string().trim().min(5).max(2000),
  avatar_url: optionalUrl,
  avatar_alt: z.string().trim().max(200).default(""),
  avatar_position: z.string().trim().max(40).default("50% 50%"),
  rating: z.number().int().min(1).max(5).default(5),
  is_featured: z.boolean().default(false),
  sort_order: z.number().int().min(0).default(0),
  status: z.enum(["draft", "published"]).default("draft"),
});

export const socialLinkSchema = z.object({
  platform: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1).max(120),
  url: z
    .string()
    .trim()
    .min(1)
    .refine(
      (v) =>
        v.startsWith("https://") ||
        v.startsWith("http://") ||
        v.startsWith("mailto:") ||
        v.startsWith("tel:"),
      { message: "URL must start with https://, http://, mailto:, or tel:" }
    ),
  icon: z.string().trim().max(60).default("Globe"),
  is_visible: z.boolean().default(true),
  sort_order: z.number().int().min(0).default(0),
});
