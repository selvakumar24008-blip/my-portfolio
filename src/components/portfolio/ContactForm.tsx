"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { toast } from "sonner";

export function ContactForm({
  heading,
  submitLabel,
  isPreview = false,
}: {
  heading: string;
  submitLabel: string;
  isPreview?: boolean;
}) {
  const [form, setForm] = useState({
    sender_name: "",
    sender_email: "",
    sender_phone: "",
    subject: "",
    message: "",
    website: "", // honeypot
  });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (isPreview) {
      toast.info("Contact submission is disabled in draft preview mode.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not send message. Please try again.");
        toast.error(json.error || "Submission failed");
      } else {
        setSent(true);
        setForm({
          sender_name: "",
          sender_email: "",
          sender_phone: "",
          subject: "",
          message: "",
          website: "",
        });
        toast.success("Message sent! I'll get back to you soon.");
      }
    } catch {
      setError("Network error. Please try again or reach out via email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 md:p-8">
      <h3 className="text-xl font-semibold tracking-tight">{heading}</h3>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">
        Share your project goals, timeline, and budget range if known.
      </p>

      {sent ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-6 py-12 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-400" />
          <h4 className="mt-4 text-lg font-semibold">Message Received</h4>
          <p className="mt-2 max-w-sm text-sm text-[var(--text-secondary)]">
            Thank you for reaching out. Your brief has been saved securely and I will reply shortly.
          </p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="mt-6 rounded-xl border border-[var(--border-subtle)] px-5 py-2 text-sm font-medium hover:border-[var(--accent)]"
          >
            Send Another Message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Honeypot anti-spam field */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            className="hidden"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Your Name *
              </label>
              <input
                required
                type="text"
                placeholder="Alex Morgan"
                value={form.sender_name}
                onChange={(e) => setForm({ ...form, sender_name: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-secondary)]/50 focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Email Address *
              </label>
              <input
                required
                type="email"
                placeholder="alex@company.com"
                value={form.sender_email}
                onChange={(e) => setForm({ ...form, sender_email: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-secondary)]/50 focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Phone / WhatsApp
              </label>
              <input
                type="text"
                placeholder="+91 ..."
                value={form.sender_phone}
                onChange={(e) => setForm({ ...form, sender_phone: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-secondary)]/50 focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Subject
              </label>
              <input
                type="text"
                placeholder="Website / Branding / Poster"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-secondary)]/50 focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Project Details *
            </label>
            <textarea
              required
              minLength={10}
              rows={5}
              placeholder="Tell me about what you're building, goals, and preferred launch date..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-secondary)]/50 focus:border-[var(--accent)]"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="accent-glow inline-flex w-full items-center justify-center gap-2 rounded-xl px-7 py-4 text-sm font-bold transition hover:scale-[1.01] disabled:opacity-60 sm:w-auto"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                {submitLabel || "Send Message"}
                <Send className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
