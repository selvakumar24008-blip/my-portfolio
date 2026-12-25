import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv, isSupabaseConfigured } from "./env";

const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/reset-password"];

function copyCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
}

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminPage = pathname.startsWith("/admin");
  const isPublicAdminPage = PUBLIC_ADMIN_PATHS.some((p) => pathname.startsWith(p));

  let response = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    // Fail closed for protected admin pages when Supabase isn't configured yet.
    if (isAdminPage && !isPublicAdminPage) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/admin/login";
      loginUrl.search = "?setup=required";
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  const { url, anonKey } = getSupabasePublicEnv();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Per Supabase SSR guidance: NEVER trust getSession() on the server.
  // Use getClaims() in middleware for fast JWT verification (falls back to server
  // lookup on symmetric projects). Protected pages & API routes still call
  // getUser() + DB profiles.is_admin check for strict server-side authorization.
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const isAuthenticated = !claimsError && !!claimsData?.claims?.sub;

  if (isAdminPage && !isPublicAdminPage && !isAuthenticated) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = `?next=${encodeURIComponent(pathname)}`;
    const redirectResponse = NextResponse.redirect(loginUrl);
    copyCookies(response, redirectResponse);
    return redirectResponse;
  }

  return response;
}
