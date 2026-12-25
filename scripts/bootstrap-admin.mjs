#!/usr/bin/env node
/**
 * Secure Admin Bootstrap Script
 * Creates (or promotes) the initial portfolio administrator in Supabase Auth
 * and marks public.profiles.is_admin = true.
 *
 * Usage:
 *   Set environment variables (in .env.local or your shell):
 *     NEXT_PUBLIC_SUPABASE_URL
 *     SUPABASE_SERVICE_ROLE_KEY
 *     ADMIN_EMAIL
 *     ADMIN_PASSWORD (min 12 chars)
 *     ADMIN_FULL_NAME (optional)
 *
 *   Then run:
 *     npm run bootstrap:admin
 *
 * Security: Never hardcode or commit credentials. Remove ADMIN_PASSWORD after setup.
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const rawVal = trimmed.slice(eqIndex + 1).trim();
    const val = rawVal.replace(/^['"]|['"]$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const fullName = process.env.ADMIN_FULL_NAME?.trim() || "Portfolio Admin";

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) in environment / .env.local"
  );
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

const supabase = createClient(url, serviceKey, {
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
