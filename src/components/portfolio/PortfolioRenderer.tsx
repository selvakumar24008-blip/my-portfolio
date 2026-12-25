"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Download,
  Eye,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Moon,
  Phone,
  Sparkles,
  Star,
  Sun,
  Wrench,
  X,
} from "lucide-react";
import type { ExperienceType, Project, Section, SiteSnapshotPayload, ThemeMode } from "@/lib/types";
import { DynamicIcon } from "@/lib/icons";
import { cn, hexToRgb, isLightColor, safeHref } from "@/lib/utils";
import { ProjectModal } from "./ProjectModal";
import { ContactForm } from "./ContactForm";

const HeroScene3D = dynamic(
  () => import("./HeroScene3D").then((mod) => mod.HeroScene3D),
  { ssr: false }
);

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
  },
};

function SectionHeader({ section }: { section: Section }) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.25 }}
      className="mb-14 max-w-3xl"
    >
      {section.eyebrow && (
        <span
          className="font-mono-label inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em]"
          style={{ color: "var(--accent-text)" }}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--accent)" }}
          />
          {section.eyebrow}
        </span>
      )}
      <h2 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl">
        {section.title}
      </h2>
      {section.subtitle && (
        <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
          {section.subtitle}
        </p>
      )}
    </motion.div>
  );
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
}

export function PortfolioRenderer({
  data,
  isPreview = false,
  supabaseConfigured = true,
  hasPublishedSnapshot = true,
}: {
  data: SiteSnapshotPayload;
  isPreview?: boolean;
  supabaseConfigured?: boolean;
  hasPublishedSnapshot?: boolean;
}) {
  const { settings, sections, skills, projects, services, experiences, testimonials, social_links } =
    data;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [experienceFilter, setExperienceFilter] = useState<"all" | ExperienceType>("all");
  const [themeMode, setThemeMode] = useState<ThemeMode>(settings.theme_mode || "dark");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("portfolio-theme");
      if (saved === "dark" || saved === "light") {
        setThemeMode(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  function toggleTheme() {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem("portfolio-theme", next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  const accentHex = settings.accent_color || "#39FF14";
  const accentRgb = hexToRgb(accentHex);
  const accentFg = isLightColor(accentHex) ? "#040804" : "#FFFFFF";
  const accentText =
    themeMode === "light" && isLightColor(accentHex) ? "#118A08" : accentHex;

  const styleVars = {
    "--accent": accentHex,
    "--accent-rgb": accentRgb,
    "--accent-fg": accentFg,
    "--accent-text": accentText,
    "--accent-secondary": settings.secondary_accent || "#00E676",
  } as React.CSSProperties;

  const enabledSections = useMemo(
    () => [...sections].filter((s) => s.is_enabled).sort((a, b) => a.sort_order - b.sort_order),
    [sections]
  );

  const visibleSocials = useMemo(
    () => [...social_links].filter((s) => s.is_visible).sort((a, b) => a.sort_order - b.sort_order),
    [social_links]
  );

  const categories = useMemo(() => {
    const found = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));
    return ["All", ...found];
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === "All") return projects;
    return projects.filter((p) => p.category === selectedCategory);
  }, [projects, selectedCategory]);

  const filteredExperiences = useMemo(() => {
    if (experienceFilter === "all") return experiences;
    return experiences.filter((e) => e.entry_type === experienceFilter);
  }, [experiences, experienceFilter]);

  const fontClass = `font-portfolio-${settings.font_family || "syne"}`;

  // Maintenance screen for public visitors when enabled in CMS
  if (settings.maintenance_mode && !isPreview) {
    return (
      <div
        data-theme={themeMode}
        style={styleVars}
        className={cn(
          fontClass,
          "flex min-h-screen flex-col items-center justify-center bg-[var(--bg-primary)] px-6 text-center text-[var(--text-primary)]"
        )}
      >
        <div
          className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
          style={{ color: "var(--accent-text)" }}
        >
          <Wrench className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
          {settings.brand_name}
        </h1>
        <p className="mt-4 max-w-md text-[var(--text-secondary)]">
          {settings.maintenance_message}
        </p>
        <Link
          href="/admin/login"
          className="mt-8 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-5 py-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
        >
          <Lock className="h-3.5 w-3.5" />
          Admin Sign In
        </Link>
      </div>
    );
  }

  const hero = settings.hero_data;
  const about = settings.about_data;
  const contact = settings.contact_data;
  const footer = settings.footer_data;

  const navLinks =
    footer.nav_links && footer.nav_links.length > 0
      ? footer.nav_links
      : enabledSections
          .filter((s) => s.key !== "hero")
          .map((s) => ({ label: s.title, href: `#${s.key}` }));

  return (
    <div
      data-theme={themeMode}
      style={styleVars}
      className={cn(
        fontClass,
        "relative min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]"
      )}
    >
      {/* Ambient Grid & Radial Accent Background */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="bg-grid-subtle absolute inset-0 opacity-60" />
        <div
          className="absolute -top-48 left-1/2 h-[540px] w-[960px] -translate-x-1/2 rounded-full opacity-20 blur-[130px]"
          style={{ backgroundColor: "var(--accent)" }}
        />
      </div>

      {/* Private Draft Preview Bar */}
      {isPreview && (
        <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/30 bg-amber-500/15 px-4 py-2.5 text-xs text-amber-100 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-2 font-medium">
            <Eye className="h-4 w-4 text-amber-400" />
            <span>
              <strong>Private Draft Preview</strong> — Showing unpublished CMS edits visible only to you.
            </span>
          </div>
          <Link
            href="/admin"
            className="rounded-full bg-amber-400 px-3.5 py-1 text-xs font-semibold text-black transition hover:bg-amber-300"
          >
            Back to Admin
          </Link>
        </div>
      )}

      {/* Unconfigured Setup Notice (only if env vars missing) */}
      {!isPreview && !supabaseConfigured && (
        <div className="relative z-40 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/90 px-4 py-2 text-xs text-[var(--text-secondary)] backdrop-blur md:px-8">
          <span>
            Preview mode: connect Supabase environment variables and run{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-white">
              supabase/schema.sql
            </code>{" "}
            +{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-white">
              seed.sql
            </code>{" "}
            to activate live CMS persistence.
          </span>
          <Link href="/admin/login" className="text-[var(--accent)] hover:underline">
            Admin Setup →
          </Link>
        </div>
      )}

      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)]/70 glass-panel">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 md:px-8">
          <a href="#top" className="flex items-center gap-3">
            {settings.logo_url ? (
              <img
                src={settings.logo_url}
                alt={settings.brand_name}
                className="h-9 w-9 rounded-xl object-contain"
              />
            ) : (
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl text-sm font-extrabold shadow-lg"
                style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
              >
                {getInitials(settings.brand_name) || "SB"}
              </div>
            )}
            <div className="leading-tight">
              <div className="text-base font-bold tracking-tight">{settings.brand_name}</div>
              <div className="hidden text-xs text-[var(--text-secondary)] sm:block">
                {settings.brand_tagline}
              </div>
            </div>
          </a>

          <nav className="hidden items-center gap-6 md:flex">
            {navLinks.map((item) => (
              <a
                key={`${item.label}-${item.href}`}
                href={safeHref(item.href)}
                className="text-sm font-medium text-[var(--text-secondary)] transition hover:text-[var(--accent-text)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]"
              aria-label={themeMode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={themeMode === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {themeMode === "dark" ? (
                <>
                  <Sun className="h-4 w-4 text-[var(--accent-text)]" />
                  Light
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-[var(--accent-text)]" />
                  Dark
                </>
              )}
            </button>
            <a
              href={safeHref(hero.secondary_cta_href || "#contact")}
              className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-bold transition hover:scale-[1.02]"
              style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
            >
              Let&apos;s Talk
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--accent-text)]"
              aria-label={themeMode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            >
              {themeMode === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-5 py-5 md:hidden">
            <div className="flex flex-col gap-3">
              {navLinks.map((item) => (
                <a
                  key={`m-${item.label}-${item.href}`}
                  href={safeHref(item.href)}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm text-[var(--text-primary)] hover:bg-white/5"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      <main id="top" className="relative z-10">
        {enabledSections.map((section) => {
          // 1. HERO SECTION
          if (section.key === "hero") {
            return (
              <section
                key={section.id}
                id="hero"
                className="relative mx-auto flex min-h-[calc(100vh-76px)] max-w-7xl items-center px-5 py-16 md:px-8 lg:py-24"
              >
                <div className="grid w-full items-center gap-12 lg:grid-cols-12">
                  <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                    className="lg:col-span-7"
                  >
                    {hero.badge && (
                      <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/85 px-4 py-1.5 text-xs font-medium backdrop-blur">
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                        </span>
                        {hero.badge}
                      </div>
                    )}

                    <p className="font-mono-label text-sm font-semibold uppercase tracking-[0.22em] text-[var(--text-secondary)] sm:text-base">
                      {hero.greeting}
                    </p>
                    <h1 className="mt-3 text-5xl font-extrabold leading-[1.03] tracking-tight sm:text-7xl lg:text-[5.25rem]">
                      {hero.name}
                    </h1>
                    <p
                      className="radio-text-glow mt-4 text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl"
                      style={{ color: "var(--accent-text)" }}
                    >
                      {hero.title}
                    </p>
                    <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[var(--text-secondary)] sm:text-xl">
                      {hero.subtitle}
                    </p>
                    {hero.description && (
                      <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]/90">
                        {hero.description}
                      </p>
                    )}

                    <div className="mt-9 flex flex-wrap items-center gap-4">
                      <a
                        href={safeHref(hero.primary_cta_href)}
                        className="accent-glow inline-flex items-center gap-2 rounded-full px-7 py-4 text-base font-bold transition hover:scale-[1.03]"
                        style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                      >
                        {hero.primary_cta_label || "View My Work"}
                        <ArrowRight className="h-5 w-5" />
                      </a>
                      <a
                        href={safeHref(hero.secondary_cta_href)}
                        className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 px-7 py-4 text-base font-semibold text-[var(--text-primary)] backdrop-blur transition hover:border-[var(--accent)]"
                      >
                        {hero.secondary_cta_label || "Contact Me"}
                      </a>
                    </div>

                    {visibleSocials.length > 0 && (
                      <div className="mt-9 flex flex-wrap items-center gap-2.5">
                        {visibleSocials.map((soc) => (
                          <a
                            key={soc.id}
                            href={safeHref(soc.url)}
                            target={soc.url.startsWith("mailto:") ? undefined : "_blank"}
                            rel="noopener noreferrer"
                            title={soc.platform}
                            aria-label={soc.platform}
                            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 text-[var(--text-secondary)] transition hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                          >
                            <DynamicIcon name={soc.icon} className="h-4 w-4" />
                          </a>
                        ))}
                        {hero.location_badge && (
                          <span className="ml-2 inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                            <MapPin className="h-3.5 w-3.5" />
                            {hero.location_badge}
                          </span>
                        )}
                      </div>
                    )}
                  </motion.div>

                  {/* Right Visual: Interactive 3D + Hero Portrait */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.7, delay: 0.1 }}
                    className="relative flex items-center justify-center lg:col-span-5"
                  >
                    <div className="relative aspect-square w-full max-w-[440px]">
                      {hero.show_3d && (
                        <div className="absolute -inset-6 z-0">
                          <HeroScene3D accentColor={settings.accent_color || "#7C5CFF"} />
                        </div>
                      )}

                      {hero.photo_url ? (
                        <div className="relative z-10 flex h-full w-full items-center justify-center p-8">
                          <div className="relative h-full w-full overflow-hidden rounded-[2rem] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-2xl">
                            <img
                              src={hero.photo_url}
                              alt={hero.photo_alt || hero.name}
                              className="h-full w-full object-cover"
                              style={{ objectPosition: hero.photo_position || "50% 25%" }}
                            />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                          </div>
                        </div>
                      ) : !hero.show_3d ? (
                        <div className="relative z-10 flex h-full w-full items-center justify-center rounded-[2rem] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                          <div
                            className="flex h-32 w-32 items-center justify-center rounded-3xl text-4xl font-extrabold"
                            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                          >
                            {getInitials(hero.name)}
                          </div>
                        </div>
                      ) : null}

                      {/* Floating editorial chip */}
                      <div className="glass-panel absolute bottom-4 right-2 z-20 rounded-2xl px-4 py-3 shadow-xl">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex h-9 w-9 items-center justify-center rounded-lg"
                            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                          >
                            <Sparkles className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-sm font-bold">
                              {projects.length}+ Works
                            </div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              Code · Design · Motion
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </section>
            );
          }

          // 2. ABOUT SECTION
          if (section.key === "about") {
            return (
              <section
                key={section.id}
                id="about"
                className="mx-auto max-w-7xl border-t border-[var(--border-subtle)]/60 px-5 py-24 md:px-8"
              >
                <SectionHeader section={section} />

                <div className="grid items-start gap-10 lg:grid-cols-12">
                  {/* Independent About Photo */}
                  <motion.div
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    className="lg:col-span-5"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                      {about.photo_url ? (
                        <img
                          src={about.photo_url}
                          alt={about.photo_alt || settings.brand_name}
                          className="h-full w-full object-cover"
                          style={{ objectPosition: about.photo_position || "50% 30%" }}
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-gradient-to-br from-[var(--bg-secondary)] via-[var(--bg-elevated)] to-[var(--bg-primary)] p-8 text-center">
                          <div
                            className="flex h-24 w-24 items-center justify-center rounded-3xl text-3xl font-extrabold shadow-xl"
                            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                          >
                            {getInitials(settings.brand_name)}
                          </div>
                          <div>
                            <div className="text-lg font-semibold">{settings.brand_name}</div>
                            <div className="mt-1 text-xs text-[var(--text-secondary)]">
                              Upload an About portrait from Admin → About Me
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>

                  {/* Bio & Highlights */}
                  <motion.div
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                    className="flex flex-col justify-between space-y-8 lg:col-span-7"
                  >
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight md:text-3xl">
                        {about.heading}
                      </h3>
                      <p className="mt-5 text-base leading-relaxed text-[var(--text-secondary)]">
                        {about.intro}
                      </p>
                      {about.bio_secondary && (
                        <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {about.bio_secondary}
                        </p>
                      )}
                    </div>

                    {about.education_summary && (
                      <div className="flex items-start gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
                        <GraduationCap
                          className="mt-0.5 h-5 w-5 shrink-0"
                          style={{ color: "var(--accent-text)" }}
                        />
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                            Education Focus
                          </div>
                          <div className="mt-0.5 text-sm font-medium">
                            {about.education_summary}
                          </div>
                        </div>
                      </div>
                    )}

                    {about.highlights?.length > 0 && (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {about.highlights.map((h) => (
                          <div
                            key={h.label}
                            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4"
                          >
                            <div
                              className="text-2xl font-bold tracking-tight md:text-3xl"
                              style={{ color: "var(--accent-text)" }}
                            >
                              {h.value}
                            </div>
                            <div className="mt-1 text-xs text-[var(--text-secondary)]">
                              {h.label}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {about.interests?.length > 0 && (
                      <div>
                        <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                          Interests & Focus
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {about.interests.map((item) => (
                            <span
                              key={item}
                              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-1.5 text-xs font-medium"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      {settings.cv_url ? (
                        <a
                          href={safeHref(settings.cv_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="accent-glow inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold transition hover:opacity-90"
                          style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                        >
                          <Download className="h-4 w-4" />
                          {about.cv_label || "Download CV"}
                        </a>
                      ) : (
                        <a
                          href="#contact"
                          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-6 py-3 text-sm font-semibold transition hover:border-[var(--accent)]"
                        >
                          <Mail className="h-4 w-4" />
                          Request Resume / CV
                        </a>
                      )}
                    </div>
                  </motion.div>
                </div>
              </section>
            );
          }

          // 3. SKILLS SECTION
          if (section.key === "skills") {
            return (
              <section
                key={section.id}
                id="skills"
                className="mx-auto max-w-7xl border-t border-[var(--border-subtle)]/60 px-5 py-24 md:px-8"
              >
                <SectionHeader section={section} />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {skills.map((skill, idx) => (
                    <motion.div
                      key={skill.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.04, 0.3) }}
                      className="accent-ring-hover group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 transition duration-300"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] transition group-hover:scale-105"
                            style={{ color: "var(--accent-text)" }}
                          >
                            <DynamicIcon name={skill.icon} className="h-5 w-5" />
                          </div>
                          <span className="rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                            {skill.category}
                          </span>
                        </div>
                        <h3 className="mt-4 text-base font-semibold tracking-tight">
                          {skill.name}
                        </h3>
                        {skill.description && (
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {skill.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-5">
                        <div className="mb-1.5 flex items-center justify-between text-[11px]">
                          <span className="text-[var(--text-secondary)]">Proficiency</span>
                          <span className="font-semibold">{skill.proficiency}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-primary)]">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ backgroundColor: "var(--accent)" }}
                            initial={{ width: 0 }}
                            whileInView={{ width: `${skill.proficiency}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.9, ease: "easeOut" }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            );
          }

          // 4. PROJECTS SECTION
          if (section.key === "projects") {
            return (
              <section
                key={section.id}
                id="projects"
                className="mx-auto max-w-7xl border-t border-[var(--border-subtle)]/60 px-5 py-24 md:px-8"
              >
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                  <SectionHeader section={section} />
                </div>

                {/* Category Filter Tabs */}
                <div className="mb-9 flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={cn(
                          "rounded-full border px-4 py-2 text-sm font-semibold transition",
                          active
                            ? "border-transparent shadow-lg"
                            : "border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                        )}
                        style={
                          active
                            ? { backgroundColor: "var(--accent)", color: "var(--accent-fg)" }
                            : undefined
                        }
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                {filteredProjects.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-[var(--border-subtle)] p-12 text-center text-sm text-[var(--text-secondary)]">
                    No projects in this category yet.
                  </div>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {filteredProjects.map((project, idx) => (
                      <motion.article
                        key={project.id}
                        layout
                        initial={{ opacity: 0, y: 22 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{ duration: 0.45, delay: Math.min(idx * 0.04, 0.25) }}
                        onClick={() => setSelectedProject(project)}
                        className="accent-ring-hover group cursor-pointer overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] transition duration-300"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-elevated)]">
                          {project.cover_image_url ? (
                            <img
                              src={project.cover_image_url}
                              alt={project.cover_image_alt || project.title}
                              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                              style={{
                                objectPosition: project.cover_position || "50% 50%",
                              }}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-[var(--text-secondary)]">
                              No cover image
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent opacity-80" />
                          <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                            <span className="rounded-full bg-black/65 px-3 py-1 text-[11px] font-medium text-white backdrop-blur">
                              {project.category}
                            </span>
                            {project.is_featured && (
                              <span
                                className="rounded-full px-2.5 py-1 text-[11px] font-bold"
                                style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                              >
                                Featured
                              </span>
                            )}
                          </div>
                          {(project.images?.length ?? 0) > 0 && (
                            <span className="absolute bottom-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-[10px] text-white backdrop-blur">
                              +{(project.images?.length ?? 0)} photos
                            </span>
                          )}
                        </div>

                        <div className="p-5">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-lg font-semibold tracking-tight transition group-hover:text-[var(--accent)]">
                              {project.title}
                            </h3>
                            <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[var(--text-secondary)] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
                          </div>
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {project.summary || project.description}
                          </p>
                          {project.tools?.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-1.5">
                              {project.tools.slice(0, 3).map((tool) => (
                                <span
                                  key={tool}
                                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                                >
                                  {tool}
                                </span>
                              ))}
                              {project.tools.length > 3 && (
                                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                                  +{project.tools.length - 3}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </motion.article>
                    ))}
                  </div>
                )}
              </section>
            );
          }

          // 5. SERVICES SECTION
          if (section.key === "services") {
            return (
              <section
                key={section.id}
                id="services"
                className="mx-auto max-w-7xl border-t border-[var(--border-subtle)]/60 px-5 py-24 md:px-8"
              >
                <SectionHeader section={section} />

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {services.map((service, idx) => (
                    <motion.div
                      key={service.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.04, 0.25) }}
                      className="accent-ring-hover group flex flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] transition duration-300"
                    >
                      <div className="relative h-48 w-full overflow-hidden bg-[var(--bg-elevated)]">
                        {service.image_url ? (
                          <img
                            src={service.image_url}
                            alt={service.image_alt || service.title}
                            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                            style={{ objectPosition: service.image_position || "50% 50%" }}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <DynamicIcon
                              name={service.icon}
                              className="h-10 w-10 text-[var(--accent)] opacity-70"
                            />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-secondary)] via-black/20 to-transparent" />
                        <div
                          className="absolute bottom-3 left-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur"
                          style={{ color: "var(--accent-text)" }}
                        >
                          <DynamicIcon name={service.icon} className="h-5 w-5" />
                        </div>
                        {service.price_label && (
                          <span className="absolute right-3 top-3 rounded-full bg-black/65 px-3 py-1 text-[11px] font-medium text-white backdrop-blur">
                            {service.price_label}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-6">
                        <div>
                          <h3 className="text-lg font-semibold tracking-tight">
                            {service.title}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                            {service.short_description}
                          </p>
                          {service.features?.length > 0 && (
                            <ul className="mt-5 space-y-2">
                              {service.features.map((feat) => (
                                <li
                                  key={feat}
                                  className="flex items-start gap-2 text-xs text-[var(--text-secondary)]"
                                >
                                  <Check
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                    style={{ color: "var(--accent-text)" }}
                                  />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <a
                          href={safeHref(service.cta_href || "#contact")}
                          className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-xs font-semibold transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          {service.cta_label || "Start a Project"}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            );
          }

          // 6. EXPERIENCE / EDUCATION TIMELINE
          if (section.key === "experience") {
            const tabs: { value: "all" | ExperienceType; label: string }[] = [
              { value: "all", label: "All" },
              { value: "experience", label: "Experience" },
              { value: "education", label: "Education" },
              { value: "certification", label: "Certifications" },
              { value: "achievement", label: "Achievements" },
            ];
            return (
              <section
                key={section.id}
                id="experience"
                className="mx-auto max-w-7xl border-t border-[var(--border-subtle)]/60 px-5 py-24 md:px-8"
              >
                <SectionHeader section={section} />

                <div className="mb-10 flex flex-wrap gap-2">
                  {tabs.map((tab) => {
                    const active = experienceFilter === tab.value;
                    return (
                      <button
                        type="button"
                        key={tab.value}
                        onClick={() => setExperienceFilter(tab.value)}
                        className={cn(
                          "rounded-full border px-4 py-2 text-sm font-semibold transition",
                          active
                            ? "border-transparent"
                            : "border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--accent)]"
                        )}
                        style={
                          active
                            ? { backgroundColor: "var(--accent)", color: "var(--accent-fg)" }
                            : undefined
                        }
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative space-y-6 border-l border-[var(--border-subtle)] pl-6 md:pl-8">
                  {filteredExperiences.map((entry, idx) => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, x: -16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25) }}
                      className="relative rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6"
                    >
                      <span
                        className="absolute -left-[31px] top-7 h-3.5 w-3.5 rounded-full border-2 border-[var(--bg-primary)] md:-left-[39px]"
                        style={{ backgroundColor: "var(--accent)" }}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className="rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wider"
                          style={{
                            backgroundColor: "rgba(var(--accent-rgb), 0.16)",
                            color: "var(--accent-text)",
                          }}
                        >
                          {entry.entry_type}
                        </span>
                        <span className="text-xs font-medium text-[var(--text-secondary)]">
                          {entry.start_date} — {entry.is_current ? "Present" : entry.end_date}
                        </span>
                      </div>
                      <h3 className="mt-3 text-lg font-semibold tracking-tight">
                        {entry.title}
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)]">
                        {entry.organization}
                        {entry.location ? ` · ${entry.location}` : ""}
                      </p>
                      {entry.description && (
                        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {entry.description}
                        </p>
                      )}
                      {entry.highlights?.length > 0 && (
                        <ul className="mt-4 flex flex-wrap gap-2">
                          {entry.highlights.map((hl) => (
                            <li
                              key={hl}
                              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1 text-xs text-[var(--text-secondary)]"
                            >
                              {hl}
                            </li>
                          ))}
                        </ul>
                      )}
                      {entry.credential_url && (
                        <a
                          href={safeHref(entry.credential_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex items-center gap-1 text-xs font-medium hover:underline"
                          style={{ color: "var(--accent-text)" }}
                        >
                          View Credential <ExternalLinkIcon />
                        </a>
                      )}
                    </motion.div>
                  ))}
                  {filteredExperiences.length === 0 && (
                    <p className="text-sm text-[var(--text-secondary)]">
                      No entries found for this filter.
                    </p>
                  )}
                </div>
              </section>
            );
          }

          // 7. TESTIMONIALS
          if (section.key === "testimonials") {
            return (
              <section
                key={section.id}
                id="testimonials"
                className="mx-auto max-w-7xl border-t border-[var(--border-subtle)]/60 px-5 py-24 md:px-8"
              >
                <SectionHeader section={section} />

                <div className="grid gap-6 md:grid-cols-3">
                  {testimonials.map((t, idx) => (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25) }}
                      className="flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6"
                    >
                      <div>
                        <div className="flex items-center gap-1 text-amber-400">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={cn(
                                "h-4 w-4",
                                i < t.rating ? "fill-amber-400" : "opacity-25"
                              )}
                            />
                          ))}
                        </div>
                        <p className="mt-4 text-sm leading-relaxed text-[var(--text-primary)]/90">
                          &ldquo;{t.feedback}&rdquo;
                        </p>
                      </div>

                      <div className="mt-6 flex items-center gap-3 border-t border-[var(--border-subtle)] pt-4">
                        {t.avatar_url ? (
                          <img
                            src={t.avatar_url}
                            alt={t.avatar_alt || t.client_name}
                            className="h-11 w-11 rounded-full border border-[var(--border-subtle)] object-cover"
                            style={{ objectPosition: t.avatar_position || "50% 50%" }}
                          />
                        ) : (
                          <div
                            className="flex h-11 w-11 items-center justify-center rounded-full text-xs font-extrabold"
                            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                          >
                            {getInitials(t.client_name)}
                          </div>
                        )}
                        <div>
                          <div className="text-sm font-semibold">{t.client_name}</div>
                          <div className="text-xs text-[var(--text-secondary)]">
                            {t.role_company}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            );
          }

          // 8. CONTACT SECTION
          if (section.key === "contact") {
            return (
              <section
                key={section.id}
                id="contact"
                className="mx-auto max-w-7xl border-t border-[var(--border-subtle)]/60 px-5 py-24 md:px-8"
              >
                <SectionHeader section={section} />

                <div className="grid gap-8 lg:grid-cols-12">
                  <div className="space-y-4 lg:col-span-5">
                    <h3 className="text-2xl font-bold tracking-tight">{contact.heading}</h3>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {contact.subtitle}
                    </p>

                    <div className="space-y-3 pt-3">
                      {contact.email && (
                        <a
                          href={`mailto:${contact.email}`}
                          className="accent-ring-hover flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 transition"
                        >
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-primary)]"
                            style={{ color: "var(--accent-text)" }}
                          >
                            <Mail className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                              Email
                            </div>
                            <div className="text-sm font-medium">{contact.email}</div>
                          </div>
                        </a>
                      )}
                      {contact.phone && (
                        <a
                          href={`tel:${contact.phone.replace(/\s+/g, "")}`}
                          className="accent-ring-hover flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 transition"
                        >
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-primary)]"
                            style={{ color: "var(--accent-text)" }}
                          >
                            <Phone className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                              Phone
                            </div>
                            <div className="text-sm font-medium">{contact.phone}</div>
                          </div>
                        </a>
                      )}
                      {contact.whatsapp && (
                        <a
                          href={safeHref(contact.whatsapp)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="accent-ring-hover flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 transition"
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                            <MessageCircle className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                              WhatsApp
                            </div>
                            <div className="text-sm font-medium">Start a direct chat</div>
                          </div>
                        </a>
                      )}
                      {contact.location && (
                        <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-primary)]"
                            style={{ color: "var(--accent-text)" }}
                          >
                            <MapPin className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                              Location
                            </div>
                            <div className="text-sm font-medium">{contact.location}</div>
                          </div>
                        </div>
                      )}
                    </div>

                    {visibleSocials.length > 0 && (
                      <div className="pt-3">
                        <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                          Connect Online
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {visibleSocials.map((soc) => (
                            <a
                              key={soc.id}
                              href={safeHref(soc.url)}
                              target={soc.url.startsWith("mailto:") ? undefined : "_blank"}
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs font-medium transition hover:border-[var(--accent)]"
                            >
                              <DynamicIcon name={soc.icon} className="h-3.5 w-3.5" />
                              {soc.platform}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-7">
                    <ContactForm
                      heading={contact.form_heading || "Send a Project Brief"}
                      submitLabel={contact.form_submit_label || "Send Message"}
                      isPreview={isPreview}
                    />
                  </div>
                </div>
              </section>
            );
          }

          // 9. CUSTOM ADMIN-CREATED SECTIONS
          const content = section.content || {};
          const layout = content.layout || "split-right";
          return (
            <section
              key={section.id}
              id={section.key}
              className="mx-auto max-w-7xl border-t border-[var(--border-subtle)]/60 px-5 py-24 md:px-8"
            >
              {layout === "centered" ? (
                <div className="mx-auto max-w-3xl text-center">
                  {section.eyebrow && (
                    <span
                      className="text-xs font-semibold uppercase tracking-[0.2em]"
                      style={{ color: "var(--accent-text)" }}
                    >
                      {section.eyebrow}
                    </span>
                  )}
                  <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">
                    {section.title}
                  </h2>
                  {section.subtitle && (
                    <p className="mt-4 text-base text-[var(--text-secondary)]">
                      {section.subtitle}
                    </p>
                  )}
                  {content.body && (
                    <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                      {content.body}
                    </p>
                  )}
                  {content.image_url && (
                    <div className="mt-8 overflow-hidden rounded-3xl border border-[var(--border-subtle)]">
                      <img
                        src={content.image_url}
                        alt={content.image_alt || section.title}
                        className="max-h-[460px] w-full object-cover"
                        style={{ objectPosition: content.image_position || "50% 50%" }}
                      />
                    </div>
                  )}
                  {content.cta_label && (
                    <a
                      href={safeHref(content.cta_href || "#contact")}
                      className="mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
                      style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                    >
                      {content.cta_label}
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="grid items-center gap-10 lg:grid-cols-12">
                  <div
                    className={cn(
                      "lg:col-span-6",
                      layout === "split-left" ? "lg:order-2" : "lg:order-1"
                    )}
                  >
                    <SectionHeader section={section} />
                    {content.body && (
                      <p className="-mt-6 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                        {content.body}
                      </p>
                    )}
                    {content.cta_label && (
                      <a
                        href={safeHref(content.cta_href || "#contact")}
                        className="mt-7 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
                        style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                      >
                        {content.cta_label}
                        <ArrowRight className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                  {content.image_url && (
                    <div
                      className={cn(
                        "overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] lg:col-span-6",
                        layout === "split-left" ? "lg:order-1" : "lg:order-2"
                      )}
                    >
                      <img
                        src={content.image_url}
                        alt={content.image_alt || section.title}
                        className="aspect-[16/10] w-full object-cover"
                        style={{ objectPosition: content.image_position || "50% 50%" }}
                      />
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70">
        <div className="mx-auto max-w-7xl px-5 py-12 md:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-3">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-xs font-extrabold"
                  style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                >
                  {getInitials(settings.brand_name)}
                </div>
                <span className="text-base font-bold tracking-tight">
                  {settings.brand_name}
                </span>
              </div>
              {footer.tagline && (
                <p className="mt-2.5 max-w-sm text-xs text-[var(--text-secondary)]">
                  {footer.tagline}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-5 text-xs text-[var(--text-secondary)]">
              {navLinks.map((item) => (
                <a
                  key={`f-${item.label}`}
                  href={safeHref(item.href)}
                  className="transition hover:text-[var(--text-primary)]"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {visibleSocials.map((soc) => (
                <a
                  key={`fs-${soc.id}`}
                  href={safeHref(soc.url)}
                  target={soc.url.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  aria-label={soc.platform}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                >
                  <DynamicIcon name={soc.icon} className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center">
            <p>{footer.copyright_text}</p>
            <div className="flex items-center gap-4">
              {!hasPublishedSnapshot && supabaseConfigured && !isPreview && (
                <span className="text-amber-400">Draft not yet published</span>
              )}
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] transition hover:text-[var(--accent)]"
              >
                <Lock className="h-3 w-3" />
                Admin
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Project Case-Study & Lightbox Modal */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}

function ExternalLinkIcon() {
  return <ArrowUpRight className="h-3.5 w-3.5" />;
}
