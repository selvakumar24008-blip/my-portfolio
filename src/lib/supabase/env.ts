export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  // Support modern Supabase publishable keys (sb_publishable_...) and legacy anon keys
  const rawPublicKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "";

  // Hard safety guard: NEVER allow a secret/service_role key to be used as a public key.
  const isSecretKeyLeak = rawPublicKey.startsWith("sb_secret_");
  const anonKey = isSecretKeyLeak ? "" : rawPublicKey;

  return { url, anonKey, isSecretKeyLeak };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey, isSecretKeyLeak } = getSupabasePublicEnv();
  if (isSecretKeyLeak) return false;
  if (!url || !anonKey) return false;
  if (
    url.includes("YOUR_PROJECT_REF") ||
    anonKey.includes("YOUR_SUPABASE_") ||
    url.startsWith("sb_")
  ) {
    return false;
  }
  return /^https:\/\/.+\.supabase\.co|^https?:\/\//.test(url);
}

export function getSupabaseEnvIssue(): string | null {
  const { url, anonKey, isSecretKeyLeak } = getSupabasePublicEnv();
  if (isSecretKeyLeak) {
    return "CRITICAL: A secret key (sb_secret_...) is placed in a NEXT_PUBLIC_ variable. Move it to SUPABASE_SECRET_KEY (server-only) and put your sb_publishable_... key in NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.";
  }
  if (!url) return "NEXT_PUBLIC_SUPABASE_URL is missing in .env.local.";
  if (url.startsWith("sb_")) {
    return "NEXT_PUBLIC_SUPABASE_URL contains an API key instead of your Project URL (https://<project-ref>.supabase.co).";
  }
  if (!/^https?:\/\//.test(url)) {
    return "NEXT_PUBLIC_SUPABASE_URL must start with https:// (e.g. https://<project-ref>.supabase.co).";
  }
  if (!anonKey) {
    return "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) is missing in .env.local.";
  }
  return null;
}

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw && /^https?:\/\//.test(raw)) {
    return raw.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}
