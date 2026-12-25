import { NextResponse } from "next/server";
import { contactMessageSchema } from "@/lib/validators";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = contactMessageSchema.safeParse(body);

    if (!parsed.success) {
      const firstErr = parsed.error.issues[0]?.message || "Invalid input.";
      return NextResponse.json({ error: firstErr }, { status: 400 });
    }

    // Honeypot check: pretend success if bot filled hidden field
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json({ ok: true });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Contact database is not configured yet. Please email directly while Supabase is being connected.",
        },
        { status: 503 }
      );
    }

    const supabase = createPublicSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
    }

    const { error } = await supabase.from("contact_messages").insert({
      sender_name: parsed.data.sender_name,
      sender_email: parsed.data.sender_email,
      sender_phone: parsed.data.sender_phone || "",
      subject: parsed.data.subject || "Portfolio Inquiry",
      message: parsed.data.message,
      status: "unread",
    });

    if (error) {
      return NextResponse.json(
        { error: "Unable to save message right now. Please try again later." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
