import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminApi } from "@/lib/auth";
import { publishCurrentDraft } from "@/lib/cms";

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    let note = "Published from admin dashboard";
    try {
      const body = await request.json();
      if (typeof body?.note === "string" && body.note.trim()) {
        note = body.note.trim().slice(0, 200);
      }
    } catch {
      // Optional body
    }

    const snapshot = await publishCurrentDraft(admin, note);
    revalidatePath("/");

    return NextResponse.json({ ok: true, snapshot });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to publish changes.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
