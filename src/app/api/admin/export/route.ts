import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { compileWorkingDraftSnapshot } from "@/lib/data";

export async function GET() {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const draft = await compileWorkingDraftSnapshot(admin);
    const [mediaRes, messagesRes] = await Promise.all([
      admin.supabase.from("media").select("*").order("created_at", { ascending: false }),
      admin.supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    const exportPayload = {
      exported_at: new Date().toISOString(),
      exported_by: admin.email,
      portfolio: draft,
      media_records: mediaRes.data ?? [],
      contact_messages: messagesRes.data ?? [],
    };

    const fileName = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Export failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
