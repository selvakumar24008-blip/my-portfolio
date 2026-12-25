-- =============================================================================
-- Selva Portfolio + Private WordPress-Style Admin CMS
-- Supabase PostgreSQL Schema, RLS Policies, Triggers & Storage Buckets
-- Run this entire file in the Supabase SQL Editor (Project > SQL Editor).
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 0. NON-EXPOSED PRIVATE SCHEMA (keeps SECURITY DEFINER helpers off Data API)
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- -----------------------------------------------------------------------------
-- 1. PROFILES & ADMIN AUTHORIZATION
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper in private schema: checks if the current authenticated user is an admin.
-- Placed outside `public` so it is NEVER exposed as a PostgREST RPC endpoint.
-- SECURITY DEFINER prevents RLS recursion on public.profiles.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and exists (
      select 1
      from public.profiles
      where id = (select auth.uid())
        and is_admin = true
    );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

-- Auto-create profile row on new auth.users signup (ALWAYS is_admin = false).
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, is_admin)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Generic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. SITE SETTINGS (singleton working draft)
-- -----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'Selvakumar B',
  brand_tagline text not null default 'Developer & Creative Designer',
  logo_url text,
  favicon_url text,
  cv_url text,
  cv_file_name text,
  theme_mode text not null default 'dark' check (theme_mode in ('dark', 'light')),
  accent_color text not null default '#39FF14',
  secondary_accent text not null default '#00E676',
  font_family text not null default 'syne' check (font_family in ('syne', 'inter', 'space_grotesk', 'sora')),
  hero_data jsonb not null default '{}'::jsonb,
  about_data jsonb not null default '{}'::jsonb,
  contact_data jsonb not null default '{}'::jsonb,
  footer_data jsonb not null default '{}'::jsonb,
  seo_data jsonb not null default '{}'::jsonb,
  maintenance_mode boolean not null default false,
  maintenance_message text not null default 'This portfolio is currently undergoing scheduled refinements. Please check back shortly.',
  has_unpublished_changes boolean not null default false,
  published_at timestamptz,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_site_settings_updated_at on public.site_settings;
create trigger set_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. SECTIONS (order, visibility, titles, custom dynamic sections)
-- -----------------------------------------------------------------------------
create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  type text not null default 'builtin' check (type in ('builtin', 'custom')),
  eyebrow text not null default '',
  title text not null,
  subtitle text not null default '',
  content jsonb not null default '{}'::jsonb,
  is_enabled boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_sections_updated_at on public.sections;
create trigger set_sections_updated_at
  before update on public.sections
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. SKILLS
-- -----------------------------------------------------------------------------
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  proficiency integer not null default 80 check (proficiency between 1 and 100),
  icon text not null default 'Sparkles',
  description text not null default '',
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_skills_sort on public.skills(sort_order, created_at);

drop trigger if exists set_skills_updated_at on public.skills;
create trigger set_skills_updated_at
  before update on public.skills
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. PROJECTS & PROJECT IMAGES
-- -----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  summary text not null default '',
  description text not null default '',
  category text not null,
  tools text[] not null default '{}',
  project_url text,
  repo_url text,
  client_name text not null default '',
  project_date date,
  cover_image_url text,
  cover_image_alt text not null default '',
  cover_position text not null default '50% 50%',
  aspect_ratio text not null default '16/10',
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_category on public.projects(category);
create index if not exists idx_projects_sort on public.projects(sort_order, created_at desc);

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  image_url text not null,
  alt_text text not null default '',
  caption text not null default '',
  object_position text not null default '50% 50%',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_project_images_project on public.project_images(project_id, sort_order);

-- -----------------------------------------------------------------------------
-- 6. SERVICES
-- -----------------------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  short_description text not null default '',
  description text not null default '',
  image_url text,
  image_alt text not null default '',
  image_position text not null default '50% 50%',
  icon text not null default 'Layers',
  features text[] not null default '{}',
  price_label text not null default '',
  cta_label text not null default 'Start a Project',
  cta_href text not null default '#contact',
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_services_updated_at on public.services;
create trigger set_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. EXPERIENCES / EDUCATION / CERTIFICATIONS / ACHIEVEMENTS
-- -----------------------------------------------------------------------------
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  entry_type text not null default 'experience' check (entry_type in ('experience', 'education', 'certification', 'achievement')),
  title text not null,
  organization text not null default '',
  location text not null default '',
  start_date text not null default '',
  end_date text not null default '',
  is_current boolean not null default false,
  description text not null default '',
  highlights text[] not null default '{}',
  credential_url text,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_experiences_updated_at on public.experiences;
create trigger set_experiences_updated_at
  before update on public.experiences
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 8. TESTIMONIALS
-- -----------------------------------------------------------------------------
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  role_company text not null default '',
  feedback text not null,
  avatar_url text,
  avatar_alt text not null default '',
  avatar_position text not null default '50% 50%',
  rating integer not null default 5 check (rating between 1 and 5),
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_testimonials_updated_at on public.testimonials;
create trigger set_testimonials_updated_at
  before update on public.testimonials
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. SOCIAL LINKS
-- -----------------------------------------------------------------------------
create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  label text not null,
  url text not null,
  icon text not null default 'Globe',
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_social_links_updated_at on public.social_links;
create trigger set_social_links_updated_at
  before update on public.social_links
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 10. MEDIA LIBRARY
-- -----------------------------------------------------------------------------
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  storage_path text not null unique,
  bucket text not null default 'portfolio-media',
  public_url text not null,
  mime_type text not null,
  file_size bigint not null default 0,
  width integer,
  height integer,
  alt_text text not null default '',
  description text not null default '',
  folder text not null default 'General',
  aspect_ratio text not null default 'auto',
  object_position text not null default '50% 50%',
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_media_folder on public.media(folder, created_at desc);
create index if not exists idx_media_uploaded_by on public.media(uploaded_by);

drop trigger if exists set_media_updated_at on public.media;
create trigger set_media_updated_at
  before update on public.media
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 11. CONTACT MESSAGES
-- -----------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null check (char_length(sender_name) between 2 and 120),
  sender_email text not null check (char_length(sender_email) between 5 and 180),
  sender_phone text not null default '',
  subject text not null default 'Portfolio Inquiry' check (char_length(subject) <= 200),
  message text not null check (char_length(message) between 10 and 5000),
  status text not null default 'unread' check (status in ('unread', 'read', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_status on public.contact_messages(status, created_at desc);

-- -----------------------------------------------------------------------------
-- 12. PUBLISHED SNAPSHOTS (powers atomic Draft -> Preview -> Publish -> Discard)
-- -----------------------------------------------------------------------------
create table if not exists public.site_snapshots (
  id uuid primary key default gen_random_uuid(),
  version_number serial not null,
  payload jsonb not null,
  is_active boolean not null default false,
  note text not null default '',
  published_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_site_snapshots_active on public.site_snapshots(is_active, version_number desc);
create index if not exists idx_site_snapshots_published_by on public.site_snapshots(published_by);

-- -----------------------------------------------------------------------------
-- 13. ACTIVITY LOGS (Recent edits in admin dashboard)
-- -----------------------------------------------------------------------------
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text not null default '',
  action text not null,
  entity_type text not null,
  entity_title text not null default '',
  summary text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_created on public.activity_logs(created_at desc);
create index if not exists idx_activity_logs_actor on public.activity_logs(actor_id);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Strictly locked down:
--   - Public visitors can ONLY read the active published snapshot
--     and submit validated contact_messages.
--   - ONLY authenticated admins (private.is_admin()) can read/write CMS data.
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.sections enable row level security;
alter table public.skills enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;
alter table public.services enable row level security;
alter table public.experiences enable row level security;
alter table public.testimonials enable row level security;
alter table public.social_links enable row level security;
alter table public.media enable row level security;
alter table public.contact_messages enable row level security;
alter table public.site_snapshots enable row level security;
alter table public.activity_logs enable row level security;

-- Explicit least-privilege Data API grants (works even when auto-expose is off)
revoke all on all tables in schema public from anon, authenticated;
grant select on public.site_snapshots to anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on
  public.site_settings,
  public.sections,
  public.skills,
  public.projects,
  public.project_images,
  public.services,
  public.experiences,
  public.testimonials,
  public.social_links,
  public.media,
  public.contact_messages,
  public.site_snapshots,
  public.activity_logs
to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- PROFILES: users can view their own profile; admins can view all. Nobody can self-promote.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "profiles_update_own_non_admin_fields" on public.profiles;
create policy "profiles_update_own_non_admin_fields" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and is_admin = (select p.is_admin from public.profiles p where p.id = (select auth.uid()))
  );

-- SITE SNAPSHOTS: public reads active snapshot; admins read/write all (single SELECT policy per role).
drop policy if exists "snapshots_public_read_active" on public.site_snapshots;
drop policy if exists "snapshots_admin_all" on public.site_snapshots;
drop policy if exists "snapshots_anon_read_active" on public.site_snapshots;
drop policy if exists "snapshots_authenticated_read" on public.site_snapshots;
drop policy if exists "snapshots_admin_insert" on public.site_snapshots;
drop policy if exists "snapshots_admin_update" on public.site_snapshots;
drop policy if exists "snapshots_admin_delete" on public.site_snapshots;

create policy "snapshots_anon_read_active" on public.site_snapshots
  for select to anon
  using (is_active = true);

create policy "snapshots_authenticated_read" on public.site_snapshots
  for select to authenticated
  using (is_active = true or (select private.is_admin()));

create policy "snapshots_admin_insert" on public.site_snapshots
  for insert to authenticated
  with check ((select private.is_admin()));

create policy "snapshots_admin_update" on public.site_snapshots
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "snapshots_admin_delete" on public.site_snapshots
  for delete to authenticated
  using ((select private.is_admin()));

-- CONTACT MESSAGES: anyone can submit (insert); ONLY admin can read/update/delete.
drop policy if exists "contact_messages_public_insert" on public.contact_messages;
create policy "contact_messages_public_insert" on public.contact_messages
  for insert to anon, authenticated
  with check (
    status = 'unread'
    and char_length(sender_name) between 2 and 120
    and char_length(sender_email) between 5 and 180
    and char_length(message) between 10 and 5000
  );

drop policy if exists "contact_messages_admin_manage" on public.contact_messages;
create policy "contact_messages_admin_manage" on public.contact_messages
  for select to authenticated
  using ((select private.is_admin()));

drop policy if exists "contact_messages_admin_update" on public.contact_messages;
create policy "contact_messages_admin_update" on public.contact_messages
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "contact_messages_admin_delete" on public.contact_messages;
create policy "contact_messages_admin_delete" on public.contact_messages
  for delete to authenticated
  using ((select private.is_admin()));

-- ALL WORKING DRAFT CMS TABLES: admin-only full access.
-- Public site reads from site_snapshots (is_active = true), never draft tables!
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'site_settings',
    'sections',
    'skills',
    'projects',
    'project_images',
    'services',
    'experiences',
    'testimonials',
    'social_links',
    'media',
    'activity_logs'
  ] loop
    execute format('drop policy if exists "%s_admin_all" on public.%I', tbl, tbl);
    execute format(
      'create policy "%s_admin_all" on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))',
      tbl, tbl
    );
  end loop;
end $$;

-- =============================================================================
-- SUPABASE STORAGE BUCKETS & POLICIES
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon']
)
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-documents',
  'portfolio-documents',
  true,
  15728640,
  array['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read for media and CV documents
drop policy if exists "portfolio_media_public_read" on storage.objects;
create policy "portfolio_media_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id in ('portfolio-media', 'portfolio-documents'));

-- Admin-only upload / update / delete (upsert requires INSERT + SELECT + UPDATE)
drop policy if exists "portfolio_media_admin_insert" on storage.objects;
create policy "portfolio_media_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('portfolio-media', 'portfolio-documents') and (select private.is_admin()));

drop policy if exists "portfolio_media_admin_update" on storage.objects;
create policy "portfolio_media_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id in ('portfolio-media', 'portfolio-documents') and (select private.is_admin()))
  with check (bucket_id in ('portfolio-media', 'portfolio-documents') and (select private.is_admin()));

drop policy if exists "portfolio_media_admin_delete" on storage.objects;
create policy "portfolio_media_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id in ('portfolio-media', 'portfolio-documents') and (select private.is_admin()));

-- =============================================================================
-- SECURITY NOTE: Promoting your first admin user
-- After creating your user in Supabase Authentication > Users (or via
-- `npm run bootstrap:admin`), run:
--
--   update public.profiles
--   set is_admin = true
--   where email = 'your-real-email@example.com';
-- =============================================================================
