"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setCheckingSession(false);
      setError("Supabase is not configured yet.");
      return;
    }
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setHasSession(!!data.user);
      setCheckingSession(false);
    });
  }, []);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 10) {
      setError("Password must be at least 10 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message);
        return;
      }
      toast.success("Password updated! Redirecting to dashboard...");
      router.push("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080808] px-4 text-white">
      <div className="w-full max-w-md rounded-3xl border border-[#292929] bg-[#121212] p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C5CFF]/20 text-[#7C5CFF]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Set New Password</h1>
            <p className="text-xs text-[#A0A0A0]">Choose a strong administrator password</p>
          </div>
        </div>

        {checkingSession ? (
          <div className="flex items-center justify-center py-10 text-xs text-[#A0A0A0]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#7C5CFF]" />
            Verifying recovery session...
          </div>
        ) : !hasSession ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100">
              {error ||
                "No active password recovery session found. Please open the password reset link sent to your email or request a new one."}
            </div>
            <Link
              href="/admin/login"
              className="flex w-full items-center justify-center rounded-xl bg-[#7C5CFF] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6a49f5]"
            >
              Return to Login
            </Link>
          </div>
        ) : (
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs text-[#A0A0A0]">New Password</label>
            <input
              required
              minLength={10}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#292929] bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-[#7C5CFF]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#A0A0A0]">Confirm Password</label>
            <input
              required
              minLength={10}
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-xl border border-[#292929] bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-[#7C5CFF]"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7C5CFF] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6a49f5] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Update Password
          </button>

          <Link
            href="/admin/login"
            className="block text-center text-xs text-[#A0A0A0] hover:text-white"
          >
            Return to Login
          </Link>
        </form>
        )}
      </div>
    </div>
  );
}
