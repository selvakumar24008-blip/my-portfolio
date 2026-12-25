#!/usr/bin/env node
/**
 * Safe Supabase Connection & Schema Verifier
 * Run: npm run verify:supabase
 * NEVER prints secret key values.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    console.error("ERROR: Root .env.local not found at:", envPath);
    if (fs.existsSync(path.resolve(process.cwd(), "supabase", ".env.local"))) {
      console.error(
        "NOTE: Found supabase/.env.local — Next.js only reads .env.local from the PROJECT ROOT."
      );
    }
    process.exit(1);
  }
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^['"]|['"]$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const pubKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  "";
const secretKey =
  process.env.SUPABASE_SECRET_KEY?.trim() ||
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  "";

let hasError = false;

if (!url || !/^https?:\/\//.test(url) || url.startsWith("sb_")) {
  console.error(
    "FAIL: NEXT_PUBLIC_SUPABASE_URL must be your Project URL (https://<project-ref>.supabase.co)."
  );
  hasError = true;
} else {
  console.log("OK: NEXT_PUBLIC_SUPABASE_URL =", url);
}

if (!pubKey) {
  console.error(
    "FAIL: Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY)."
  );
  hasError = true;
} else if (pubKey.startsWith("sb_secret_")) {
  console.error(
    "CRITICAL SECURITY FAIL: An sb_secret_... key is inside a NEXT_PUBLIC_ variable! Move it to SUPABASE_SECRET_KEY immediately."
  );
  hasError = true;
} else {
  console.log("OK: Public/publishable key is set (prefix safe).");
}

if (!secretKey) {
  console.log(
    "WARN: SUPABASE_SECRET_KEY is not set (only needed locally for npm run bootstrap:admin)."
  );
} else {
  console.log("OK: Server-only SUPABASE_SECRET_KEY is set.");
}

if (hasError) process.exit(1);

async function main() {
  const pubClient = createClient(url, pubKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: snap, error: snapErr } = await pubClient
    .from("site_snapshots")
    .select("version_number, is_active, created_at")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (snapErr) {
    console.error("FAIL: Querying public.site_snapshots failed:", snapErr.message);
    console.error("-> Run supabase/schema.sql and supabase/seed.sql in Supabase SQL Editor.");
    process.exit(1);
  }

  console.log(
    snap
      ? `OK: Active published snapshot found (v${snap.version_number}).`
      : "WARN: site_snapshots table exists, but no active snapshot yet (run supabase/seed.sql)."
  );

  // Confirm RLS blocks anonymous reads from admin-only tables
  const { data: adminCheck, error: rlsErr } = await pubClient
    .from("contact_messages")
    .select("id")
    .limit(1);

  if (rlsErr || (Array.isArray(adminCheck) && adminCheck.length === 0)) {
    console.log("OK: RLS correctly blocks anonymous SELECT on contact_messages.");
  } else {
    console.error("SECURITY FAIL: Anonymous caller could read contact_messages! Check RLS.");
    process.exit(1);
  }

  if (secretKey) {
    const adminClient = createClient(url, secretKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: buckets, error: bucketErr } = await adminClient.storage.listBuckets();
    if (bucketErr) {
      console.error("WARN: Storage bucket check failed:", bucketErr.message);
    } else {
      const names = buckets.map((b) => b.name);
      console.log("OK: Storage buckets found:", names.join(", "));
    }
    const { data: admins, error: admErr } = await adminClient
      .from("profiles")
      .select("email, is_admin")
      .eq("is_admin", true);
    if (admErr) {
      console.error("WARN: Profiles admin check failed:", admErr.message);
    } else {
      console.log(
        `OK: Admin profiles count = ${(admins || []).length}` +
          ((admins || []).length === 0 ? " (run npm run bootstrap:admin)" : "")
      );
    }
  }

  console.log("Verification complete!");
}

main().catch((err) => {
  console.error("Verification error:", err.message || err);
  process.exit(1);
});
