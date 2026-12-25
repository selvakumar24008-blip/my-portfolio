-- =============================================================================
-- Selva Portfolio + Private CMS — Initial Editable Seed Data
-- Run AFTER supabase/schema.sql in the Supabase SQL Editor.
-- Everything here is 100% editable and replaceable from /admin.
-- =============================================================================

insert into public.site_settings (
  id,
  brand_name,
  brand_tagline,
  theme_mode,
  accent_color,
  secondary_accent,
  font_family,
  hero_data,
  about_data,
  contact_data,
  footer_data,
  seo_data,
  maintenance_mode,
  has_unpublished_changes,
  published_at
) values (
  1,
  'Selvakumar B',
  'Full-Stack Developer & Creative Visual Designer',
  'dark',
  '#7C5CFF',
  '#00D4FF',
  'space_grotesk',
  '{
    "badge": "Available for Select Freelance Projects",
    "greeting": "Hello, I''m",
    "name": "Selvakumar B",
    "title": "Developer & Creative Designer",
    "subtitle": "Crafting high-performance web applications, bold visual identities, and interactive digital experiences.",
    "description": "I blend modern frontend engineering with graphic design, motion storytelling, and brand direction to help founders, creators, and businesses stand out online.",
    "photo_url": "",
    "photo_alt": "Portrait of Selvakumar B",
    "photo_position": "50% 25%",
    "primary_cta_label": "View My Work",
    "primary_cta_href": "#projects",
    "secondary_cta_label": "Contact Me",
    "secondary_cta_href": "#contact",
    "show_3d": true,
    "location_badge": "India · Working Worldwide"
  }'::jsonb,
  '{
    "heading": "Bridging clean code with bold visual storytelling.",
    "intro": "I am a multidisciplinary developer and creative designer passionate about building fast, expressive digital products. From architecting responsive Next.js websites to designing posters, brand identities, and high-retention video edits, I focus on clarity, craft, and measurable impact.",
    "bio_secondary": "Whether you need a custom portfolio website, a striking campaign identity, or ongoing creative direction for social media, I deliver cohesive work from initial concept to launch.",
    "photo_url": "",
    "photo_alt": "Selvakumar B in the studio",
    "photo_position": "50% 30%",
    "education_summary": "Bachelor of Engineering / Computer Science & Creative Media",
    "interests": ["Interactive WebGL", "Design Systems", "Editorial Posters", "Color Grading", "Brand Strategy", "Motion Design"],
    "highlights": [
      {"label": "Years Crafting", "value": "4+"},
      {"label": "Projects Delivered", "value": "45+"},
      {"label": "Design Tools Mastered", "value": "12+"},
      {"label": "Client Satisfaction", "value": "100%"}
    ],
    "cv_label": "Download CV"
  }'::jsonb,
  '{
    "heading": "Let''s build something unforgettable.",
    "subtitle": "Have a website, branding campaign, poster series, or freelance project in mind? Send a message and I''ll respond within 24 hours.",
    "email": "hello@selvakumar.design",
    "phone": "+91 98765 43210",
    "whatsapp": "https://wa.me/919876543210",
    "location": "Tamil Nadu, India",
    "availability": "Open for freelance & remote collaborations",
    "form_heading": "Send a Project Brief",
    "form_submit_label": "Send Message"
  }'::jsonb,
  '{
    "tagline": "Engineering expressive digital experiences & visual identities.",
    "copyright_text": "© 2026 Selvakumar B. All rights reserved.",
    "nav_links": [
      {"label": "About", "href": "#about"},
      {"label": "Skills", "href": "#skills"},
      {"label": "Projects", "href": "#projects"},
      {"label": "Services", "href": "#services"},
      {"label": "Experience", "href": "#experience"},
      {"label": "Contact", "href": "#contact"}
    ]
  }'::jsonb,
  '{
    "title": "Selvakumar B — Developer & Creative Designer",
    "description": "Portfolio of Selvakumar B, a multidisciplinary web developer, UI/UX designer, graphic designer, and visual storyteller crafting bespoke websites, brands, and digital campaigns.",
    "keywords": "web developer, creative designer, UI/UX designer, graphic designer, portfolio, freelancer, branding, Next.js",
    "og_image_url": ""
  }'::jsonb,
  false,
  false,
  now()
)
on conflict (id) do nothing;

-- Sections (order & visibility controlled from CMS)
insert into public.sections (key, type, eyebrow, title, subtitle, is_enabled, sort_order) values
  ('hero', 'builtin', 'PORTFOLIO', 'Hero Introduction', 'Primary full-screen introduction with interactive 3D visuals.', true, 1),
  ('about', 'builtin', 'ABOUT ME', 'The Person Behind the Pixels', 'A multidisciplinary creator focused on engineering, visual design, and storytelling.', true, 2),
  ('skills', 'builtin', 'CAPABILITIES', 'Technical & Creative Skills', 'A balanced toolkit spanning modern frontend development and visual media production.', true, 3),
  ('projects', 'builtin', 'SELECTED WORK', 'Featured Projects', 'Web applications, brand identities, editorial posters, social campaigns, and motion pieces.', true, 4),
  ('services', 'builtin', 'SERVICES', 'How I Can Help', 'End-to-end digital and creative services tailored for ambitious founders and brands.', true, 5),
  ('experience', 'builtin', 'JOURNEY', 'Experience & Education', 'Timeline of creative roles, academic foundations, certifications, and milestones.', true, 6),
  ('testimonials', 'builtin', 'TESTIMONIALS', 'Kind Words from Clients', 'Feedback from collaborators, founders, and teams I have partnered with.', true, 7),
  ('contact', 'builtin', 'GET IN TOUCH', 'Start a Conversation', 'Let''s discuss your next website, identity system, or creative project.', true, 8)
on conflict (key) do nothing;

-- Skills
insert into public.skills (name, category, proficiency, icon, description, is_featured, sort_order, status)
select * from (values
  ('Frontend Development', 'Development', 95, 'Code2', 'Next.js, React, TypeScript, Tailwind CSS, responsive architecture, and modern performance optimization.', true, 1, 'published'),
  ('Web Design', 'Design', 92, 'Layout', 'Conversion-focused layouts, editorial typography, grid systems, and high-craft dark/light interfaces.', true, 2, 'published'),
  ('UI/UX Design', 'Design', 90, 'Figma', 'User flows, wireframes, interactive prototypes, design systems, and usability testing.', true, 3, 'published'),
  ('Graphic Design', 'Visual Arts', 94, 'Palette', 'Brand collateral, campaign visuals, typography posters, and digital art direction.', true, 4, 'published'),
  ('Adobe Photoshop', 'Creative Suite', 96, 'Image', 'Photo manipulation, compositing, poster art, retouching, and high-impact social creatives.', true, 5, 'published'),
  ('Adobe Lightroom', 'Creative Suite', 90, 'SlidersHorizontal', 'Color grading, custom LUTs, tonal consistency, and editorial photography finishing.', false, 6, 'published'),
  ('Video Editing', 'Motion & Media', 86, 'Film', 'Short-form reels, promotional cuts, pacing, sound design, and dynamic motion graphics.', true, 7, 'published'),
  ('Social Media Management', 'Strategy', 88, 'Share2', 'Content calendars, brand voice, visual consistency, analytics, and audience growth.', false, 8, 'published')
) as v(name, category, proficiency, icon, description, is_featured, sort_order, status)
where not exists (select 1 from public.skills);

-- Projects
insert into public.projects (title, slug, summary, description, category, tools, project_url, client_name, project_date, cover_image_url, cover_image_alt, is_featured, sort_order, status)
select * from (values
  (
    'Aether Commerce Platform',
    'aether-commerce-platform',
    'A sleek dark-mode headless storefront engineered for speed, tactile micro-interactions, and effortless checkout.',
    'Designed and developed a bespoke e-commerce storefront using Next.js, TypeScript, Tailwind CSS, and Framer Motion. Built reusable product cards, instant category filters, fluid page transitions, and a performance-first image pipeline achieving top Core Web Vitals scores.',
    'Web Development',
    array['Next.js', 'TypeScript', 'Tailwind CSS', 'Framer Motion'],
    'https://example.com',
    'Aether Studio',
    date '2026-08-14',
    'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1400&q=80',
    'Modern code editor on dark desk representing Aether Commerce Platform',
    true,
    1,
    'published'
  ),
  (
    'Nocturne Visual Identity',
    'nocturne-visual-identity',
    'Complete brand architecture, geometric monogram, color system, and print guidelines for a boutique music label.',
    'Crafted a bold monochrome-and-violet brand identity system built for vinyl sleeves, stage visuals, and digital platforms. Deliverables included logo suite, typography hierarchy, stationery mockups, and a comprehensive brand manual.',
    'Branding',
    array['Adobe Illustrator', 'Adobe Photoshop', 'Figma'],
    'https://example.com',
    'Nocturne Records',
    date '2026-06-22',
    'https://images.unsplash.com/photo-1634942537034-2531766767d1?auto=format&fit=crop&w=1400&q=80',
    'Minimalist dark branding mockup system for Nocturne Records',
    true,
    2,
    'published'
  ),
  (
    'Chromatic Sound Poster Series',
    'chromatic-sound-poster-series',
    'A series of experimental brutalist typography posters created for an annual electronic arts festival.',
    'Explored kinetic grids, duotone textures, and layered lighting effects inside Adobe Photoshop to deliver a 6-piece exhibition poster series optimized for both large-format print and Instagram carousels.',
    'Posters',
    array['Adobe Photoshop', 'Adobe Lightroom', 'Typography'],
    'https://example.com',
    'Chromatic Festival',
    date '2026-04-10',
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=80',
    'Abstract violet and dark gradient artwork for Chromatic Sound Poster Series',
    true,
    3,
    'published'
  ),
  (
    'Veloce Social Launch Pack',
    'veloce-social-launch-pack',
    'High-converting launch templates, reel covers, and campaign direction for a specialty coffee roaster.',
    'Directed and produced a 30-day visual social media campaign including carousel storytelling templates, product retouching, color-graded photography, and motion-first announcement graphics.',
    'Social Media Designs',
    array['Adobe Photoshop', 'Adobe Lightroom', 'Figma'],
    'https://example.com',
    'Veloce Roasters',
    date '2026-03-05',
    'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1400&q=80',
    'Social media campaign visual presentation',
    false,
    4,
    'published'
  ),
  (
    'Obsidian Launch Film',
    'obsidian-launch-film',
    'Fast-paced 60-second teaser reel combining kinetic typography, sound-synced cuts, and moody color grading.',
    'Edited and graded a product reveal film designed for Instagram Reels and YouTube Shorts. Handled narrative pacing, rhythmic transitions, audio riser layering, and subtle VFX polish.',
    'Video Editing',
    array['Premiere Pro', 'After Effects', 'Color Grading'],
    'https://example.com',
    'Obsidian Gear',
    date '2026-02-18',
    'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1400&q=80',
    'Video editing timeline workstation in moody lighting',
    false,
    5,
    'published'
  ),
  (
    'Monolith Design System',
    'monolith-design-system',
    'Personal UI exploration featuring dark-first tokens, accessible components, and interactive motion specs.',
    'A personal research project exploring how glassmorphism, hairline borders, and disciplined spacing can elevate developer-focused interfaces without sacrificing legibility or speed.',
    'Personal Projects',
    array['Figma', 'React', 'Tailwind CSS'],
    'https://example.com',
    'Personal Lab',
    date '2026-01-12',
    'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1400&q=80',
    'Clean graphic design system layout and interface components',
    false,
    6,
    'published'
  )
) as v(title, slug, summary, description, category, tools, project_url, client_name, project_date, cover_image_url, cover_image_alt, is_featured, sort_order, status)
where not exists (select 1 from public.projects);

-- Services
insert into public.services (title, slug, short_description, description, image_url, image_alt, icon, features, price_label, cta_label, cta_href, is_featured, sort_order, status)
select * from (values
  (
    'Website Development',
    'website-development',
    'Fast, modern, SEO-ready websites built with Next.js, TypeScript, and clean architecture.',
    'From custom landing pages to full-stack CMS-powered web platforms, every build is engineered for responsiveness, accessibility, and effortless maintainability.',
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
    'Laptop displaying clean web development code',
    'Code2',
    array['Responsive Next.js & Tailwind builds', 'CMS & database integration', 'Core Web Vitals optimization', 'SEO & analytics setup'],
    'Custom Quote',
    'Discuss Your Site',
    '#contact',
    true,
    1,
    'published'
  ),
  (
    'Portfolio Website Design',
    'portfolio-website-design',
    'Signature interactive portfolios tailored for developers, creatives, photographers, and founders.',
    'Stand out with editorial art direction, subtle 3D motion, curated project galleries, and optional private admin dashboards to manage your work without touching code.',
    'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80',
    'Minimalist designer desk showcasing portfolio website layout',
    'Sparkles',
    array['Bespoke dark or light art direction', 'Smooth Framer Motion transitions', 'Interactive project case studies', 'Optional self-managed CMS'],
    'Custom Quote',
    'Build My Portfolio',
    '#contact',
    true,
    2,
    'published'
  ),
  (
    'Graphic Design',
    'graphic-design',
    'High-impact visuals for digital campaigns, product launches, presentations, and print media.',
    'Cohesive visual assets crafted with obsessive attention to typography, contrast, hierarchy, and brand tone across every touchpoint.',
    'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=1200&q=80',
    'Creative graphic design workspace and color tools',
    'Palette',
    array['Campaign & ad creatives', 'Photo manipulation & retouching', 'Pitch decks & digital lookbooks', 'Print-ready source files'],
    'Custom Quote',
    'Request Design',
    '#contact',
    false,
    3,
    'published'
  ),
  (
    'Poster Design',
    'poster-design',
    'Striking event, music, film, and editorial posters engineered to stop people in their tracks.',
    'Original typographic compositions and dramatic compositing suited for large-format prints, college/cultural fests, product teasers, and social feeds.',
    'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=1200&q=80',
    'Colorful typography and poster composition swatches',
    'Image',
    array['Custom concept & art direction', 'Print-ready 300 DPI exports', 'Social resize pack included', 'Multiple revision rounds'],
    'Custom Quote',
    'Order a Poster',
    '#contact',
    false,
    4,
    'published'
  ),
  (
    'Social Media Management',
    'social-media-management',
    'Consistent visual storytelling, content planning, and reel production that grows engaged audiences.',
    'Align your Instagram, LinkedIn, and brand channels with cohesive templates, crisp Lightroom color grading, engaging video edits, and strategic scheduling.',
    'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?auto=format&fit=crop&w=1200&q=80',
    'Social media strategy and content creation showcase',
    'Share2',
    array['Monthly content calendar', 'Custom carousel & reel covers', 'Short-form video editing', 'Performance insights & iteration'],
    'Custom Quote',
    'Grow My Brand',
    '#contact',
    false,
    5,
    'published'
  ),
  (
    'Branding and Visual Identity',
    'branding-and-visual-identity',
    'End-to-end identity systems that make your brand unmistakable across web, social, and print.',
    'Strategic visual systems combining timeless marks, distinctive color palettes, typography rules, and practical brand guidelines your team can scale with confidence.',
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
    'Architectural moodboard representing branding and visual identity',
    'Layers',
    array['Logo suite & monogram marks', 'Color palette & type hierarchy', 'Mockups & social kit', 'Brand guidelines PDF'],
    'Custom Quote',
    'Define My Brand',
    '#contact',
    true,
    6,
    'published'
  )
) as v(title, slug, short_description, description, image_url, image_alt, icon, features, price_label, cta_label, cta_href, is_featured, sort_order, status)
where not exists (select 1 from public.services);

-- Experiences & Education
insert into public.experiences (entry_type, title, organization, location, start_date, end_date, is_current, description, highlights, sort_order, status)
select * from (values
  ('experience', 'Freelance Full-Stack Developer & Creative Designer', 'Independent Studio', 'Remote / India', '2023', 'Present', true, 'Partnering with startups, creators, and businesses to ship custom websites, brand identities, posters, and social media visuals.', array['Delivered 40+ web and design projects', 'Built CMS-driven client portfolios', 'Maintained 100% repeat/referral momentum'], 1, 'published'),
  ('experience', 'UI/UX & Graphic Designer', 'Creative Digital Projects', 'India', '2022', '2023', false, 'Led visual direction for digital campaigns, landing pages, poster series, and social launch assets.', array['Designed responsive web interfaces in Figma', 'Produced 100+ Photoshop & Lightroom visuals', 'Improved campaign engagement consistency'], 2, 'published'),
  ('education', 'Bachelor''s Degree in Computer Science / Engineering', 'University', 'Tamil Nadu, India', '2021', '2025', false, 'Focused on web engineering, software architecture, human-computer interaction, and creative media technologies.', array['Built full-stack academic capstone', 'Led college media & poster design team'], 3, 'published'),
  ('certification', 'Modern React, Next.js & UI/UX Specialization', 'Online Credentials', 'Remote', '2024', '2024', false, 'Deepened practical mastery of App Router, TypeScript, design systems, and motion-first interfaces.', array['Production Next.js architecture', 'Accessible design tokens'], 4, 'published')
) as v(entry_type, title, organization, location, start_date, end_date, is_current, description, highlights, sort_order, status)
where not exists (select 1 from public.experiences);

-- Testimonials
insert into public.testimonials (client_name, role_company, feedback, avatar_url, avatar_alt, rating, is_featured, sort_order, status)
select * from (values
  ('Arjun Mehta', 'Founder, Aether Studio', 'Selvakumar delivered a website that feels like an international design studio built it. Fast, responsive, and obsessed with every pixel.', '', 'Arjun Mehta', 5, true, 1, 'published'),
  ('Priya Nair', 'Creative Lead, Veloce Roasters', 'From our campaign posters to our social launch kit, every visual felt intentional and elevated our brand immediately.', '', 'Priya Nair', 5, true, 2, 'published'),
  ('Daniel Thomas', 'Music Director, Nocturne Records', 'Rare combination of technical skill and artistic instinct. He understands lighting, typography, and motion just as deeply as clean code.', '', 'Daniel Thomas', 5, true, 3, 'published')
) as v(client_name, role_company, feedback, avatar_url, avatar_alt, rating, is_featured, sort_order, status)
where not exists (select 1 from public.testimonials);

-- Social Links
insert into public.social_links (platform, label, url, icon, is_visible, sort_order)
select * from (values
  ('Instagram', '@selvakumar.design', 'https://instagram.com/', 'Instagram', true, 1),
  ('LinkedIn', 'Selvakumar B', 'https://linkedin.com/', 'Linkedin', true, 2),
  ('GitHub', 'github.com/selvakumar', 'https://github.com/', 'Github', true, 3),
  ('WhatsApp', 'Chat on WhatsApp', 'https://wa.me/919876543210', 'MessageCircle', true, 4),
  ('Email', 'hello@selvakumar.design', 'mailto:hello@selvakumar.design', 'Mail', true, 5)
) as v(platform, label, url, icon, is_visible, sort_order)
where not exists (select 1 from public.social_links);

-- Build initial active published snapshot directly from working tables
insert into public.site_snapshots (payload, is_active, note)
select
  jsonb_build_object(
    'settings', (select to_jsonb(s) from public.site_settings s where s.id = 1),
    'sections', coalesce((select jsonb_agg(to_jsonb(sec) order by sec.sort_order) from public.sections sec), '[]'::jsonb),
    'skills', coalesce((select jsonb_agg(to_jsonb(sk) order by sk.sort_order, sk.created_at) from public.skills sk), '[]'::jsonb),
    'projects', coalesce((
      select jsonb_agg(
        to_jsonb(p) || jsonb_build_object(
          'images', coalesce((
            select jsonb_agg(to_jsonb(pi) order by pi.sort_order)
            from public.project_images pi
            where pi.project_id = p.id
          ), '[]'::jsonb)
        )
        order by p.sort_order, p.created_at desc
      )
      from public.projects p
    ), '[]'::jsonb),
    'services', coalesce((select jsonb_agg(to_jsonb(sv) order by sv.sort_order) from public.services sv), '[]'::jsonb),
    'experiences', coalesce((select jsonb_agg(to_jsonb(ex) order by ex.sort_order) from public.experiences ex), '[]'::jsonb),
    'testimonials', coalesce((select jsonb_agg(to_jsonb(t) order by t.sort_order) from public.testimonials t), '[]'::jsonb),
    'social_links', coalesce((select jsonb_agg(to_jsonb(sl) order by sl.sort_order) from public.social_links sl), '[]'::jsonb)
  ),
  true,
  'Initial seeded portfolio snapshot'
where not exists (select 1 from public.site_snapshots where is_active = true);
