# Selvakumar B — Premium Developer & Creative Designer Portfolio + Private CMS

A production-ready personal portfolio website paired with a **separate, password-protected WordPress-style Admin CMS** powered by Next.js, Tailwind CSS, Framer Motion, React Three Fiber (Three.js), Supabase (Auth, PostgreSQL, RLS, Storage), and Lucide Icons.

Every section, heading, description, image, project, skill, service, testimonial, social link, font, accent color, dark/light theme, SEO metadata, logo, favicon, and CV can be edited privately from `/admin` **without touching source code**.

---

## Key Features

### Public Portfolio (`/`)
- **Award-winning dark aesthetic** (`#080808` / `#121212` / `#7C5CFF` accent) with seamless **Light Mode** toggle from CMS.
- **Interactive 3D Hero centerpiece** built with Three.js & React Three Fiber (graceful WebGL fallback).
- **Dynamic Section Engine**: sections are rendered in custom order, can be enabled/disabled, renamed, and extended with **new custom sections**.
- **Switchable Typography**: Inter, Space Grotesk, and Sora.
- **Project Showcase**: category filter pills, featured badges, multi-image gallery case-study modal, and **full-screen lightbox** with keyboard navigation (`←`, `→`, `Esc`).
- **Services, Skills (animated progress indicators), Experience/Education/Certification Timeline, Testimonials, About Me (with Download CV), and Contact Form** (validated, honeypot-protected, saved securely to Supabase).
- **Maintenance Mode** switchable from Admin Settings.

### Private WordPress-Style Admin CMS (`/admin`)
- **Real server-side authentication**: Supabase Auth + PostgreSQL `profiles.is_admin = true` + Row Level Security (RLS). Never uses hardcoded frontend passwords.
- **15-item sidebar navigation**: Dashboard, Website Content, Hero Section, About Me, Skills, Projects, Services, Experience, Testimonials, Gallery / Media Library, Contact Details (+ Message Inbox), Social Links, Website Settings, Security, Logout.
- **True Draft → Preview → Publish → Discard workflow**:
  - Edits are saved to working draft tables and **never leak** to public visitors.
  - **Preview Draft** (`/admin/preview`) shows unpublished edits privately to the authenticated admin.
  - **Publish Changes** compiles an immutable atomic snapshot in `site_snapshots` and updates the live public site immediately.
  - **Discard Changes** reverts all draft edits back to the live published snapshot.
  - **Version History** lets you load previous published snapshots back into draft.
- **Advanced Media Library**:
  - Drag-and-drop single or multi-file uploads to Supabase Storage.
  - Built-in **Crop & Resize editor** (`react-easy-crop`) exporting optimized WebP.
  - Folder organization (`Hero`, `About`, `Projects`, `Services`, `Testimonials`, `Branding`, `Documents`, `General`).
  - Independent image slots per section (changing Hero photo never affects About, Services, Projects, or Testimonials).
  - Alt text, descriptions, aspect ratio, focal positioning, copy URL, and safe delete confirmation.
  - Always writes unique storage filenames so replacing a draft image never overwrites live published images.
- **CV / Resume Upload & Replacement** (PDF/DOC/DOCX).
- **Backup / Export JSON** download of the full portfolio.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4
- **Animations**: Framer Motion
- **3D Graphics**: Three.js, React Three Fiber, Drei
- **Backend / Database / Auth / Storage**: Supabase
- **Validation**: Zod
- **Icons**: Lucide React
- **Image Cropping**: `react-easy-crop`

---

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. In **Project Settings → API**, copy:
   - `Project URL` (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon public` key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `service_role` secret key (`SUPABASE_SERVICE_ROLE_KEY` — server/bootstrap only!)

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

| Variable | Visibility | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anonymous key (safe with RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Used only by `npm run bootstrap:admin` |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical site URL for resets & SEO |
| `ADMIN_EMAIL` | Local setup only | Email for initial admin creation |
| `ADMIN_PASSWORD` | Local setup only | Strong password for initial admin (remove after setup!) |

> **Never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY` to client code.**

### 4. Create Database Schema, RLS Policies & Storage Buckets
Open the **Supabase SQL Editor** and run:
1. [`supabase/schema.sql`](supabase/schema.sql) — creates all tables, the non-exposed `private` schema with `private.is_admin()` and `private.handle_new_user()`, explicit least-privilege `GRANT`s, strict `TO`-scoped RLS policies, and the `portfolio-media` / `portfolio-documents` storage buckets.
2. [`supabase/seed.sql`](supabase/seed.sql) — seeds initial editable content and builds the first active published snapshot.

### 4b. Configure Supabase Auth URLs & SSR Password Reset Template
In your **Supabase Dashboard → Authentication**:
1. **URL Configuration**:
   - **Site URL**: `http://localhost:3000` (replace with your production domain when deployed)
   - **Redirect URLs** (add both local and production):
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/auth/confirm`
     - `http://localhost:3000/admin/reset-password`
2. **Email Templates → Reset Password** (required for Next.js SSR PKCE recovery):
   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/admin/reset-password">
     Reset password
   </a>
   ```
3. **Recommended**: Enable **Asymmetric JWT Signing Keys** (default on new projects) so `supabase.auth.getClaims()` in middleware verifies sessions locally with zero Auth round-trips. After setup, run **Database → Advisors** (Security & Performance) in the Supabase Dashboard.

### 5. Create Your Initial Admin Account (Secure Bootstrap)
No default admin password is shipped anywhere in this codebase. Create your private administrator account using:

**PowerShell (Windows):**
```powershell
$env:ADMIN_EMAIL="your-real-email@example.com"
$env:ADMIN_PASSWORD="YourVeryStrongPassword#2026"
$env:ADMIN_FULL_NAME="Selvakumar B"
npm run bootstrap:admin
```

**macOS / Linux:**
```bash
ADMIN_EMAIL="your-real-email@example.com" ADMIN_PASSWORD="YourVeryStrongPassword#2026" npm run bootstrap:admin
```

Alternatively, create the user in **Supabase Dashboard → Authentication → Users**, then run in SQL Editor:
```sql
update public.profiles
set is_admin = true
where email = 'your-real-email@example.com';
```

### 6. Run Locally
```bash
npm run dev
```
- Public Portfolio: `http://localhost:3000`
- Admin Login: `http://localhost:3000/admin/login`
- Private Admin CMS: `http://localhost:3000/admin`
- Private Draft Preview: `http://localhost:3000/admin/preview`

---

## Database Schema Summary

| Table | Purpose |
| --- | --- |
| `profiles` | Maps `auth.users` to `is_admin` flag |
| `site_settings` | Global branding, theme, fonts, colors, hero, about, contact, footer, SEO, maintenance mode |
| `sections` | Section ordering, visibility, headings, and custom dynamic sections |
| `skills` | Skill cards, categories, proficiency, icons |
| `projects` | Project details, category, tools, cover image, featured flag |
| `project_images` | Multi-image galleries per project with ordering |
| `services` | Service cards, features, independent images, CTAs |
| `experiences` | Experience, education, certifications, achievements timeline |
| `testimonials` | Client quotes, independent avatar/logo, ratings |
| `social_links` | Ordered social links & visibility |
| `media` | WordPress-style Media Library metadata |
| `contact_messages` | Public contact form inbox (admin-only reads) |
| `site_snapshots` | Immutable published versions powering atomic draft/preview/publish |
| `activity_logs` | Audit trail of recent edits & publishes |

---

## Deployment (Vercel)
1. Push this repository to GitHub.
2. Import the repo into Vercel.
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` in Vercel Environment Variables.
4. In Supabase **Authentication → URL Configuration**, add your production domain and `https://your-domain.com/admin/reset-password` to Redirect URLs.
5. Deploy!

---

## Scripts
- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run start` — Start production server
- `npm run typecheck` — TypeScript type checking
- `npm run lint` — ESLint check
- `npm run bootstrap:admin` — Secure initial admin account setup
