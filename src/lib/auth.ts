import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";

export interface AuthenticatedAdmin {
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabaseClient>>>;
  userId: string;
  email: string;
  fullName: string;
}

/**
 * Verifies BOTH an active Supabase Auth session AND `public.profiles.is_admin === true`.
 * Always call this at the top of every admin server page, route handler, and server action.
 */
export async function getVerifiedAdmin(): Promise<{
  admin: AuthenticatedAdmin | null;
  reason?: "unconfigured" | "unauthenticated" | "forbidden";
}> {
  if (!isSupabaseConfigured()) {
    return { admin: null, reason: "unconfigured" };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { admin: null, reason: "unconfigured" };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { admin: null, reason: "unauthenticated" };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, full_name, is_admin")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || !profile.is_admin) {
    return { admin: null, reason: "forbidden" };
  }

  return {
    admin: {
      supabase,
      userId: user.id,
      email: profile.email || user.email || "",
      fullName: profile.full_name || "Admin",
    },
  };
}

export async function requireAdminApi(): Promise<
  | { admin: AuthenticatedAdmin; errorResponse: null }
  | { admin: null; errorResponse: NextResponse }
> {
  const { admin, reason } = await getVerifiedAdmin();
  if (admin) {
    return { admin, errorResponse: null };
  }
  if (reason === "unconfigured") {
    return {
      admin: null,
      errorResponse: NextResponse.json(
        { error: "Supabase is not configured. Check your environment variables." },
        { status: 503 }
      ),
    };
  }
  if (reason === "forbidden") {
    return {
      admin: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: administrator privileges required." },
        { status: 403 }
      ),
    };
  }
  return {
    admin: null,
    errorResponse: NextResponse.json(
      { error: "Unauthorized: please sign in." },
      { status: 401 }
    ),
  };
}
