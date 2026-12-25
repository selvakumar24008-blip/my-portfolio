"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Maximize2,
  User,
  X,
} from "lucide-react";
import type { Project } from "@/lib/types";
import { formatDate, safeHref } from "@/lib/utils";

interface GalleryItem {
  url: string;
  alt: string;
  caption?: string;
  position?: string;
}

export function ProjectModal({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const gallery: GalleryItem[] = project
    ? [
        ...(project.cover_image_url
          ? [
              {
                url: project.cover_image_url,
                alt: project.cover_image_alt || project.title,
                caption: project.summary,
                position: project.cover_position || "50% 50%",
              },
            ]
          : []),
        ...(project.images ?? []).map((img) => ({
          url: img.image_url,
          alt: img.alt_text || project.title,
          caption: img.caption,
          position: img.object_position || "50% 50%",
        })),
      ]
    : [];

  useEffect(() => {
    setActiveIndex(0);
    setLightboxOpen(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxOpen) setLightboxOpen(false);
        else onClose();
      }
      if (e.key === "ArrowRight" && gallery.length > 1) {
        setActiveIndex((i) => (i + 1) % gallery.length);
      }
      if (e.key === "ArrowLeft" && gallery.length > 1) {
        setActiveIndex((i) => (i - 1 + gallery.length) % gallery.length);
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [project, lightboxOpen, gallery.length, onClose]);

  const current = gallery[activeIndex];

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md md:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-2xl"
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header bar */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className="rounded-full px-3 py-1 text-xs font-semibold tracking-wide"
                  style={{ backgroundColor: "rgba(var(--accent-rgb), 0.16)", color: "var(--accent-text)" }}
                >
                  {project.category}
                </span>
                {project.is_featured && (
                  <span className="rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                    Featured
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                aria-label="Close project preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto p-6 md:p-8">
              {gallery.length > 0 && current && (
                <div className="mb-7 space-y-3">
                  <div className="group relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black/40">
                    <img
                      src={current.url}
                      alt={current.alt}
                      className="h-full w-full object-cover transition duration-500"
                      style={{ objectPosition: current.position || "50% 50%" }}
                    />
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition hover:bg-black"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                      Fullscreen
                    </button>

                    {gallery.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveIndex((i) => (i - 1 + gallery.length) % gallery.length)
                          }
                          className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur transition hover:bg-black"
                          aria-label="Previous image"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveIndex((i) => (i + 1) % gallery.length)}
                          className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur transition hover:bg-black"
                          aria-label="Next image"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {current.caption && (
                    <p className="text-xs text-[var(--text-secondary)]">{current.caption}</p>
                  )}

                  {gallery.length > 1 && (
                    <div className="flex gap-2.5 overflow-x-auto pb-1">
                      {gallery.map((item, idx) => (
                        <button
                          type="button"
                          key={`${item.url}-${idx}`}
                          onClick={() => setActiveIndex(idx)}
                          className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border transition ${
                            idx === activeIndex
                              ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/40"
                              : "border-[var(--border-subtle)] opacity-60 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={item.url}
                            alt={item.alt}
                            className="h-full w-full object-cover"
                            style={{ objectPosition: item.position || "50% 50%" }}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid gap-8 md:grid-cols-3">
                <div className="md:col-span-2">
                  <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
                    {project.title}
                  </h2>
                  {project.summary && (
                    <p className="mt-3 text-base font-medium text-[var(--text-secondary)]">
                      {project.summary}
                    </p>
                  )}
                  <div className="mt-5 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
                    {project.description}
                  </div>
                </div>

                <div className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-5">
                  {project.client_name && (
                    <div className="flex items-start gap-3">
                      <User className="mt-0.5 h-4 w-4 text-[var(--accent)]" />
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                          Client
                        </div>
                        <div className="text-sm font-medium">{project.client_name}</div>
                      </div>
                    </div>
                  )}

                  {project.project_date && (
                    <div className="flex items-start gap-3">
                      <Calendar className="mt-0.5 h-4 w-4 text-[var(--accent)]" />
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                          Date
                        </div>
                        <div className="text-sm font-medium">
                          {formatDate(project.project_date)}
                        </div>
                      </div>
                    </div>
                  )}

                  {project.tools?.length > 0 && (
                    <div>
                      <div className="mb-2 text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                        Tools & Stack
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {project.tools.map((tool) => (
                          <span
                            key={tool}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-2 pt-2">
                    {project.project_url && (
                      <a
                        href={safeHref(project.project_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition hover:opacity-90"
                        style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
                      >
                        Visit Live Project
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                    {project.repo_url && (
                      <a
                        href={safeHref(project.repo_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
                      >
                        View Source Code
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Fullscreen Lightbox */}
          <AnimatePresence>
            {lightboxOpen && current && (
              <motion.div
                className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxOpen(false);
                }}
              >
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
                  aria-label="Exit fullscreen"
                >
                  <X className="h-5 w-5" />
                </button>
                <img
                  src={current.url}
                  alt={current.alt}
                  className="max-h-[90vh] max-w-[94vw] rounded-xl object-contain"
                  onClick={(e) => e.stopPropagation()}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
