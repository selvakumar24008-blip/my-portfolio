import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { logActivity, markUnpublishedChanges } from "@/lib/cms";
import {
  experienceSchema,
  projectSchema,
  sectionSchema,
  serviceSchema,
  skillSchema,
  socialLinkSchema,
  testimonialSchema,
} from "@/lib/validators";

const ALLOWED_TABLES = new Set([
  "sections",
  "skills",
  "projects",
  "project_images",
  "services",
  "experiences",
  "testimonials",
  "social_links",
  "contact_messages",
]);

const SCHEMAS: Record<string, z.ZodSchema> = {
  sections: sectionSchema,
  skills: skillSchema,
  projects: projectSchema,
  services: serviceSchema,
  experiences: experienceSchema,
  testimonials: testimonialSchema,
  social_links: socialLinkSchema,
  project_images: z.object({
    project_id: z.string().uuid(),
    image_url: z.string().trim().min(1),
    alt_text: z.string().trim().max(240).default(""),
    caption: z.string().trim().max(400).default(""),
    object_position: z.string().trim().max(40).default("50% 50%"),
    sort_order: z.number().int().min(0).default(0),
  }),
  contact_messages: z.object({
    status: z.enum(["unread", "read", "archived"]),
  }),
};

function getTitle(row: Record<string, unknown>): string {
  return String(
    row.title || row.name || row.client_name || row.platform || row.sender_name || row.key || "item"
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ type: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { type } = await context.params;
  if (!ALLOWED_TABLES.has(type) || type === "contact_messages") {
    return NextResponse.json({ error: "Invalid resource type." }, { status: 400 });
  }

  try {
    const body = await request.json();

    // Special action: bulk reorder items
    if (body?.action === "reorder" && Array.isArray(body?.items)) {
      const updates = body.items as { id: string; sort_order: number }[];
      await Promise.all(
        updates.map((u) =>
          admin.supabase
            .from(type)
            .update({ sort_order: u.sort_order })
            .eq("id", u.id)
        )
      );
      await markUnpublishedChanges(admin);
      await logActivity(admin, {
        action: "reordered",
        entityType: type,
        entityTitle: `${updates.length} items`,
        summary: `Reordered ${type} list.`,
      });
      return NextResponse.json({ ok: true });
    }

    const schema = SCHEMAS[type];
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation error." },
        { status: 400 }
      );
    }

    const payload = { ...(parsed.data as Record<string, unknown>) };
    if (type !== "sections" && type !== "social_links" && type !== "project_images") {
      payload.status = "draft";
    }

    const { data, error } = await admin.supabase
      .from(type)
      .insert(payload)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await markUnpublishedChanges(admin);
    await logActivity(admin, {
      action: "created",
      entityType: type,
      entityTitle: getTitle(data),
      summary: `Added new ${type.replace("_", " ")} entry (draft).`,
    });

    return NextResponse.json({ item: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create item.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ type: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { type } = await context.params;
  if (!ALLOWED_TABLES.has(type)) {
    return NextResponse.json({ error: "Invalid resource type." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const id = body?.id;
    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "Missing item id." }, { status: 400 });
    }

    const patchData = { ...body };
    delete patchData.id;

    // Validate full or partial update against schema
    const schema = SCHEMAS[type];
    const parsed =
      type === "contact_messages"
        ? schema.safeParse(patchData)
        : (schema as z.AnyZodObject).partial().safeParse(patchData);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation error." },
        { status: 400 }
      );
    }

    const updatePayload = { ...(parsed.data as Record<string, unknown>) };
    if (
      type !== "contact_messages" &&
      type !== "sections" &&
      type !== "social_links" &&
      type !== "project_images"
    ) {
      updatePayload.status = "draft";
    }

    const { data, error } = await admin.supabase
      .from(type)
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (type !== "contact_messages") {
      await markUnpublishedChanges(admin);
    }
    await logActivity(admin, {
      action: "updated",
      entityType: type,
      entityTitle: getTitle(data),
      summary: `Updated ${type.replace("_", " ")} item.`,
    });

    return NextResponse.json({ item: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update item.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ type: string }> }
) {
  const { admin, errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const { type } = await context.params;
  if (!ALLOWED_TABLES.has(type)) {
    return NextResponse.json({ error: "Invalid resource type." }, { status: 400 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id query parameter." }, { status: 400 });
    }

    const { data: existing } = await admin.supabase
      .from(type)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    const { error } = await admin.supabase.from(type).delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (type !== "contact_messages") {
      await markUnpublishedChanges(admin);
    }
    await logActivity(admin, {
      action: "deleted",
      entityType: type,
      entityTitle: existing ? getTitle(existing) : id,
      summary: `Removed ${type.replace("_", " ")} item.`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete item.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
