"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, KeyRound, Loader2, Lock, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

function getSafeNextPath(raw: string | null): string {
  if (!raw) return "/admin";
  if (raw.startsWith("/admin") && !raw.startsWith("//")) return raw;
  return "/admin";
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const configured = isSupabaseConfigured();
  const setupParam = searchParams.get("setup") === "required";
  const errorParam = searchParams.get("error");
  const nextPath = getSafeNextPath(searchParams.get("next"));

  const [mode, setMode] = useState<"login" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    errorParam === "invalid_link"
      ? "That verification or reset link is invalid or has expired. Please request a new one."
      : errorParam === "auth_callback_failed"
      ? "Could not complete authentication. Please sign in again."
      : null
  );
  const [resetSent, setResetSent] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(signInError.message);
        return;
      }
      toast.success("Signed in successfully.");
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/admin/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo }
      );
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setResetSent(true);
      toast.success("Password reset link sent to your email.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#080808] px-4 py-12 text-white">
      <div className="bg-grid-subtle pointer-events-none fixed inset-0 opacity-50" />
      <div className="pointer-events-none fixed -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[#7C5CFF]/20 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-xs text-[#A0A0A0] transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Public Portfolio
        </Link>

        <div className="rounded-3xl border border-[#292929] bg-[#121212]/95 p-8 shadow-2xl backdrop-blur-xl">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#7C5CFF]/20 text-[#7C5CFF]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Portfolio CMS</h1>
              <p className="text-xs text-[#A0A0A0]">Private Administrator Access</p>
            </div>
          </div>

          {!configured || setupParam ? (
            <div className="space-y-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
              <div className="flex items-center gap-2 font-semibold text-amber-300">
                <ShieldAlert className="h-4 w-4" />
                Supabase Setup Required
              </div>
              <p>
                Authentication is fail-closed until your Supabase project is connected. Complete
                these steps to unlock your private admin dashboard:
              </p>
              <ol className="list-decimal space-y-1.5 pl-4 text-amber-100/90">
                <li>
                  Copy <code className="rounded bg-black/40 px-1">.env.example</code> to{" "}
                  <code className="rounded bg-black/40 px-1">.env.local</code> and add your
                  Supabase URL &amp; keys.
                </li>
                <li>
                  Run <code className="rounded bg-black/40 px-1">supabase/schema.sql</code> and{" "}
                  <code className="rounded bg-black/40 px-1">supabase/seed.sql</code> in the
                  Supabase SQL Editor.
                </li>
                <li>
                  Run <code className="rounded bg-black/40 px-1">npm run bootstrap:admin</code>{" "}
                  with your chosen email and strong password.
                </li>
                <li>Restart the Next.js server and sign in here.</li>
              </ol>
            </div>
          ) : mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#A0A0A0]">
                  Admin Email
                </label>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-xl border border-[#292929] bg-[#080808] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#666] focus:border-[#7C5CFF]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-[#A0A0A0]">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("reset");
                      setError(null);
                      setResetSent(false);
                    }}
                    className="text-[11px] text-[#7C5CFF] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-[#292929] bg-[#080808] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#666] focus:border-[#7C5CFF]"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7C5CFF] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#6a49f5] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <KeyRound className="h-4 w-4" />
                    Sign In to Dashboard
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <p className="text-xs text-[#A0A0A0]">
                Enter your administrator email and we&apos;ll send a secure password reset link.
              </p>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#A0A0A0]">
                  Admin Email
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full rounded-xl border border-[#292929] bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-[#7C5CFF]"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                  {error}
                </div>
              )}

              {resetSent && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                  Reset email sent. Check your inbox and open the link to set a new password.
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7C5CFF] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#6a49f5] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Send Reset Link
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className="w-full text-center text-xs text-[#A0A0A0] hover:text-white"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080808] text-white">
          <Loader2 className="h-6 w-6 animate-spin text-[#7C5CFF]" />
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
