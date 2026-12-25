import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { compileWorkingDraftSnapshot } from "@/lib/data";

export async function GET() {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const [draft, mediaRes, messagesRes, logsRes, snapshotsRes] = await Promise.all([
      compileWorkingDraftSnapshot(admin),
      admin.supabase
        .from("media")
        .select("*")
        .order("created_at", { ascending: false }),
      admin.supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false }),
      admin.supabase
        .from("activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
      admin.supabase
        .from("site_snapshots")
        .select("id, version_number, is_active, note, created_at")
        .order("version_number", { ascending: false })
        .limit(15),
    ]);

    return NextResponse.json({
      adminUser: {
        id: admin.userId,
        email: admin.email,
        fullName: admin.fullName,
      },
      draft,
      media: mediaRes.data ?? [],
      messages: messagesRes.data ?? [],
      logs: logsRes.data ?? [],
      snapshots: snapshotsRes.data ?? [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load dashboard data.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
