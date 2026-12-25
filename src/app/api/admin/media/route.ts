import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { logActivity } from "@/lib/cms";
import { sanitizeFileName } from "@/lib/utils";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);

const ALLOWED_DOC_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export async function GET() {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { data, error } = await admin.supabase
    .from("media")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ media: data ?? [] });
}

export async function POST(request: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "General").slice(0, 60);
    const altText = String(formData.get("alt_text") || "").slice(0, 240);
    const description = String(formData.get("description") || "").slice(0, 500);
    const objectPosition = String(formData.get("object_position") || "50% 50%").slice(0, 40);
    const aspectRatio = String(formData.get("aspect_ratio") || "auto").slice(0, 20);
    const widthVal = formData.get("width") ? Number(formData.get("width")) : null;
    const heightVal = formData.get("height") ? Number(formData.get("height")) : null;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
    const isDoc = ALLOWED_DOC_TYPES.has(file.type);
    if (!isImage && !isDoc) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type}` },
        { status: 400 }
      );
    }

    const maxBytes = isDoc ? 15 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File too large. Max size is ${isDoc ? "15MB" : "10MB"}.` },
        { status: 400 }
      );
    }

    const bucket = isDoc ? "portfolio-documents" : "portfolio-media";
    const safeName = sanitizeFileName(file.name);
    const safeFolder = folder.toLowerCase().replace(/[^a-z0-9-]/g, "-") || "general";
    // Always generate a unique path so draft replacements never overwrite live published assets.
    const uniquePath = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;

    const arrayBuffer = await file.arrayBuffer();
    const { error: uploadError } = await admin.supabase.storage
      .from(bucket)
      .upload(uniquePath, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const {
      data: { publicUrl },
    } = admin.supabase.storage.from(bucket).getPublicUrl(uniquePath);

    const { data: mediaRow, error: dbError } = await admin.supabase
      .from("media")
      .insert({
        file_name: file.name,
        storage_path: uniquePath,
        bucket,
        public_url: publicUrl,
        mime_type: file.type,
        file_size: file.size,
        width: widthVal && Number.isFinite(widthVal) ? Math.round(widthVal) : null,
        height: heightVal && Number.isFinite(heightVal) ? Math.round(heightVal) : null,
        alt_text: altText || file.name.replace(/\.[a-zA-Z0-9]+$/, ""),
        description,
        folder: isDoc ? "Documents" : folder,
        aspect_ratio: aspectRatio,
        object_position: objectPosition,
        uploaded_by: admin.userId,
      })
      .select("*")
      .single();

    if (dbError) {
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }

    await logActivity(admin, {
      action: "uploaded",
      entityType: "media",
      entityTitle: file.name,
      summary: `Uploaded to ${isDoc ? "Documents" : folder} folder.`,
    });

    return NextResponse.json({ item: mediaRow }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const id = body?.id;
    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "Missing media id." }, { status: 400 });
    }

    const updates: Record<string, string> = {};
    if (typeof body.alt_text === "string") updates.alt_text = body.alt_text.slice(0, 240);
    if (typeof body.description === "string")
      updates.description = body.description.slice(0, 500);
    if (typeof body.folder === "string") updates.folder = body.folder.slice(0, 60);
    if (typeof body.aspect_ratio === "string")
      updates.aspect_ratio = body.aspect_ratio.slice(0, 20);
    if (typeof body.object_position === "string")
      updates.object_position = body.object_position.slice(0, 40);

    const { data, error } = await admin.supabase
      .from("media")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ item: data });
  } catch {
    return NextResponse.json({ error: "Failed to update media metadata." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id query parameter." }, { status: 400 });
  }

  const { data: item } = await admin.supabase
    .from("media")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!item) {
    return NextResponse.json({ error: "Media item not found." }, { status: 404 });
  }

  await admin.supabase.storage.from(item.bucket).remove([item.storage_path]);
  const { error } = await admin.supabase.from("media").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logActivity(admin, {
    action: "deleted",
    entityType: "media",
    entityTitle: item.file_name,
    summary: "Deleted asset from Media Library.",
  });

  return NextResponse.json({ ok: true });
}
