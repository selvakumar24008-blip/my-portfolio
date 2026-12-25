#!/usr/bin/env node
/**
 * Secure Admin Bootstrap Script (Server-Side / Local CLI Only)
 * Creates (or promotes) the initial portfolio administrator in Supabase Auth
 * and marks public.profiles.is_admin = true.
 *
 * Reads environment variables from project root `.env.local` (or shell env):
 *   - NEXT_PUBLIC_SUPABASE_URL        (https://<project-ref>.supabase.co)
 *   - SUPABASE_SECRET_KEY             (sb_secret_... — server-only)
 *     OR SUPABASE_SERVICE_ROLE_KEY    (legacy service_role JWT or sb_secret_... — server-only)
 *   - ADMIN_EMAIL
 *   - ADMIN_PASSWORD                  (min 10 chars)
 *   - ADMIN_FULL_NAME                 (optional)
 *
 * Run:
 *   npm run bootstrap:admin
 *
 * Security:
 *   - NEVER expose SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY in NEXT_PUBLIC_ vars.
 *   - NEVER hardcode or commit credentials. Remove ADMIN_PASSWORD after setup.
 *   - NEVER prints secret values.
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const rootEnvPath = path.resolve(process.cwd(), ".env.local");
  const nestedEnvPath = path.resolve(process.cwd(), "supabase", ".env.local");

  if (!fs.existsSync(rootEnvPath)) {
    console.error(`ERROR: Project root .env.local not found at: ${rootEnvPath}`);
    if (fs.existsSync(nestedEnvPath)) {
      console.error(
        `FOUND: ${nestedEnvPath} — Next.js and this script ONLY read .env.local from the PROJECT ROOT.`
      );
      console.error(
        "Move it to the project root (E:\\PORTFOLIO SELVA\\.env.local) and verify its variable values."
      );
    }
    return false;
  }

  // Strip UTF-8 BOM if saved by Windows Notepad/PowerShell
  const rawContent = fs.readFileSync(rootEnvPath, "utf8").replace(/^\uFEFF/, "");

  for (const rawLine of rawContent.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    // Support optional `export KEY=value`
    const line = trimmed.startsWith("export ") ? trimmed.slice(7).trim() : trimmed;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    const rawVal = line.slice(eqIndex + 1).trim();
    if (!key) continue;

    // Strip matching surrounding quotes only
    const val =
      (rawVal.startsWith('"') && rawVal.endsWith('"')) ||
      (rawVal.startsWith("'") && rawVal.endsWith("'"))
        ? rawVal.slice(1, -1).trim()
        : rawVal;

    // Keep explicit shell environment variables higher priority
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }

  return true;
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const secretKey =
  process.env.SUPABASE_SECRET_KEY?.trim() ||
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  "";
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";
const password = process.env.ADMIN_PASSWORD || "";
const fullName = process.env.ADMIN_FULL_NAME?.trim() || "Portfolio Admin";

const configErrors = [];

if (!url) {
  configErrors.push(
    "Missing NEXT_PUBLIC_SUPABASE_URL (set it to https://<project-ref>.supabase.co)."
  );
} else if (url.startsWith("sb_")) {
  configErrors.push(
    "NEXT_PUBLIC_SUPABASE_URL appears to contain an API key (sb_...) instead of your Project URL (https://<project-ref>.supabase.co). Move your sb_publishable_... key to NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
  );
} else if (!/^https?:\/\//.test(url)) {
  configErrors.push(
    "NEXT_PUBLIC_SUPABASE_URL must start with https:// (e.g. https://<project-ref>.supabase.co)."
  );
} else if (url.includes("YOUR_PROJECT_REF")) {
  configErrors.push(
    "NEXT_PUBLIC_SUPABASE_URL still contains the placeholder YOUR_PROJECT_REF."
  );
}

if (!secretKey) {
  configErrors.push(
    "Missing server-only SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY). Never prefix this key with NEXT_PUBLIC_."
  );
} else if (secretKey.startsWith("sb_publishable_")) {
  configErrors.push(
    "SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY contains a publishable key (sb_publishable_...). Use your server-only secret key (sb_secret_... or legacy service_role JWT)."
  );
} else if (secretKey.includes("YOUR_")) {
  configErrors.push(
    "SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY still contains a placeholder value."
  );
}

if (
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim().startsWith("sb_secret_") ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim().startsWith("sb_secret_")
) {
  configErrors.push(
    "SECURITY ERROR: A secret key (sb_secret_...) was found inside a NEXT_PUBLIC_ variable. Remove it from NEXT_PUBLIC_ immediately and rotate it in Supabase Dashboard."
  );
}

if (configErrors.length > 0) {
  console.error("Supabase bootstrap configuration error:");
  for (const msg of configErrors) {
    console.error(`  - ${msg}`);
  }
  process.exit(1);
}

if (!email || !password) {
  console.error("Missing ADMIN_EMAIL or ADMIN_PASSWORD.");
  console.error(
    "Example (PowerShell):\n  $env:ADMIN_EMAIL='you@example.com'; $env:ADMIN_PASSWORD='StrongPassword#2026'; npm run bootstrap:admin"
  );
  process.exit(1);
}

if (password.length < 10) {
  console.error("ADMIN_PASSWORD must be at least 10 characters long.");
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  console.log(`Looking up existing user for ${email}...`);
  const { data: listData, error: listError } = await supabase.auth.admin.listUsers({
    perPage: 1000,
  });
  if (listError) throw listError;

  let user = listData.users.find((u) => u.email?.toLowerCase() === email);

  if (!user) {
    console.log("Creating new Supabase Auth user...");
    const { data: created, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createError) throw createError;
    user = created.user;
  } else {
    console.log("User already exists; promoting to admin (keeping existing password)...");
  }

  const { error: upsertError } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      email,
      full_name: fullName,
      is_admin: true,
    },
    { onConflict: "id" }
  );

  if (upsertError) throw upsertError;

  console.log("SUCCESS: Admin account ready.");
  console.log(`  Email: ${email}`);
  console.log(`  User ID: ${user.id}`);
  console.log("  Sign in at: /admin/login");
  console.log("Reminder: Remove ADMIN_PASSWORD from .env.local if you placed it there.");
}

main().catch((err) => {
  console.error("Bootstrap failed:", err.message || err);
  process.exit(1);
});
