import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function getSafeAdminRedirect(rawNext: string | null): string {
  if (!rawNext) return "/admin";
  if (rawNext.startsWith("/admin") && !rawNext.startsWith("//")) {
    return rawNext;
  }
  return "/admin";
}

/**
 * Supabase SSR PKCE Code Exchange Handler
 * Add `${SITE_URL}/auth/callback` to Supabase Auth → URL Configuration → Redirect URLs.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const nextPath = getSafeAdminRedirect(searchParams.get("next"));

  if (code) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const redirectTo = request.nextUrl.clone();
        redirectTo.pathname = nextPath;
        redirectTo.search = "";
        return NextResponse.redirect(redirectTo);
      }
    }
  }

  const errorUrl = request.nextUrl.clone();
  errorUrl.pathname = "/admin/login";
  errorUrl.search = "?error=auth_callback_failed";
  return NextResponse.redirect(errorUrl);
}
