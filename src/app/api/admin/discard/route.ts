import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { discardDraftToPublished } from "@/lib/cms";

export async function POST() {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const result = await discardDraftToPublished(admin);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to discard changes.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
