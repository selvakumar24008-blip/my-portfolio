export type ThemeMode = "dark" | "light";
export type FontFamily = "syne" | "space_grotesk" | "sora" | "inter";
export type PublishStatus = "draft" | "published";
export type ExperienceType = "experience" | "education" | "certification" | "achievement";
export type MessageStatus = "unread" | "read" | "archived";

export const PROJECT_CATEGORIES = [
  "Web Development",
  "Graphic Design",
  "Posters",
  "Branding",
  "Social Media Designs",
  "Video Editing",
  "Personal Projects",
] as const;

export const SKILL_CATEGORIES = [
  "Development",
  "Design",
  "Visual Arts",
  "Creative Suite",
  "Motion & Media",
  "Strategy",
] as const;

export const MEDIA_FOLDERS = [
  "General",
  "Hero",
  "About",
  "Projects",
  "Services",
  "Testimonials",
  "Branding",
  "Documents",
] as const;

export interface HeroData {
  badge: string;
  greeting: string;
  name: string;
  title: string;
  subtitle: string;
  description: string;
  photo_url: string;
  photo_alt: string;
  photo_position: string;
  primary_cta_label: string;
  primary_cta_href: string;
  secondary_cta_label: string;
  secondary_cta_href: string;
  show_3d: boolean;
  location_badge: string;
}

export interface AboutHighlight {
  label: string;
  value: string;
}

export interface AboutData {
  heading: string;
  intro: string;
  bio_secondary: string;
  photo_url: string;
  photo_alt: string;
  photo_position: string;
  education_summary: string;
  interests: string[];
  highlights: AboutHighlight[];
  cv_label: string;
}

export interface ContactData {
  heading: string;
  subtitle: string;
  email: string;
  phone: string;
  whatsapp: string;
  location: string;
  availability: string;
  form_heading: string;
  form_submit_label: string;
}

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface FooterData {
  tagline: string;
  copyright_text: string;
  nav_links: NavLinkItem[];
}

export interface SeoData {
  title: string;
  description: string;
  keywords: string;
  og_image_url: string;
}

export interface SiteSettings {
  id: number;
  brand_name: string;
  brand_tagline: string;
  logo_url: string | null;
  favicon_url: string | null;
  cv_url: string | null;
  cv_file_name: string | null;
  theme_mode: ThemeMode;
  accent_color: string;
  secondary_accent: string;
  font_family: FontFamily;
  hero_data: HeroData;
  about_data: AboutData;
  contact_data: ContactData;
  footer_data: FooterData;
  seo_data: SeoData;
  maintenance_mode: boolean;
  maintenance_message: string;
  has_unpublished_changes: boolean;
  published_at: string | null;
  updated_at: string;
}

export interface CustomSectionContent {
  body?: string;
  image_url?: string;
  image_alt?: string;
  image_position?: string;
  cta_label?: string;
  cta_href?: string;
  layout?: "centered" | "split-left" | "split-right";
}

export interface Section {
  id: string;
  key: string;
  type: "builtin" | "custom";
  eyebrow: string;
  title: string;
  subtitle: string;
  content: CustomSectionContent;
  is_enabled: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  proficiency: number;
  icon: string;
  description: string;
  is_featured: boolean;
  sort_order: number;
  status: PublishStatus;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectImage {
  id: string;
  project_id: string;
  image_url: string;
  alt_text: string;
  caption: string;
  object_position: string;
  sort_order: number;
  created_at?: string;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  category: string;
  tools: string[];
  project_url: string | null;
  repo_url: string | null;
  client_name: string;
  project_date: string | null;
  cover_image_url: string | null;
  cover_image_alt: string;
  cover_position: string;
  aspect_ratio: string;
  is_featured: boolean;
  sort_order: number;
  status: PublishStatus;
  images?: ProjectImage[];
  created_at?: string;
  updated_at?: string;
}

export interface Service {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  description: string;
  image_url: string | null;
  image_alt: string;
  image_position: string;
  icon: string;
  features: string[];
  price_label: string;
  cta_label: string;
  cta_href: string;
  is_featured: boolean;
  sort_order: number;
  status: PublishStatus;
  created_at?: string;
  updated_at?: string;
}

export interface Experience {
  id: string;
  entry_type: ExperienceType;
  title: string;
  organization: string;
  location: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  description: string;
  highlights: string[];
  credential_url: string | null;
  sort_order: number;
  status: PublishStatus;
  created_at?: string;
  updated_at?: string;
}

export interface Testimonial {
  id: string;
  client_name: string;
  role_company: string;
  feedback: string;
  avatar_url: string | null;
  avatar_alt: string;
  avatar_position: string;
  rating: number;
  is_featured: boolean;
  sort_order: number;
  status: PublishStatus;
  created_at?: string;
  updated_at?: string;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
  icon: string;
  is_visible: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface MediaItem {
  id: string;
  file_name: string;
  storage_path: string;
  bucket: string;
  public_url: string;
  mime_type: string;
  file_size: number;
  width: number | null;
  height: number | null;
  alt_text: string;
  description: string;
  folder: string;
  aspect_ratio: string;
  object_position: string;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContactMessage {
  id: string;
  sender_name: string;
  sender_email: string;
  sender_phone: string;
  subject: string;
  message: string;
  status: MessageStatus;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string | null;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_title: string;
  summary: string;
  created_at: string;
}

export interface SiteSnapshotPayload {
  settings: SiteSettings;
  sections: Section[];
  skills: Skill[];
  projects: Project[];
  services: Service[];
  experiences: Experience[];
  testimonials: Testimonial[];
  social_links: SocialLink[];
}

export interface SiteSnapshotRecord {
  id: string;
  version_number: number;
  payload: SiteSnapshotPayload;
  is_active: boolean;
  note: string;
  published_by: string | null;
  created_at: string;
}

export interface PortfolioDataResult {
  data: SiteSnapshotPayload;
  source: "snapshot" | "draft" | "fallback";
  supabaseConfigured: boolean;
  hasPublishedSnapshot: boolean;
  versionNumber?: number;
  publishedAt?: string | null;
}
