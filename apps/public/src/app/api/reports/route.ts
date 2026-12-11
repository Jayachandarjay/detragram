import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const b = await req.json();
    if (b.website) return NextResponse.json({ ok: true });

    const name = String(b.name || "").trim();
    const phone = String(b.phone || "").trim();
    const reason = String(b.reason || "").trim();

    if (name.length < 2 || name.length > 100 || phone.length < 7 || phone.length > 25 || reason.length < 2) {
      return NextResponse.json({ error: "Please check the required fields." }, { status: 400 });
    }
    if (!["video", "post", "photo"].includes(b.contentType) || !b.contentId || !b.contentTitle) {
      return NextResponse.json({ error: "Invalid content reference." }, { status: 400 });
    }

    const { error } = await db.from("reports").insert({
      content_id: b.contentId,
      content_type: b.contentType,
      content_title: String(b.contentTitle).slice(0, 200),
      user_name: name,
      phone_number: phone,
      reason: reason.slice(0, 100),
      details: String(b.details || "").slice(0, 2000),
    });

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to submit report right now." }, { status: 500 });
  }
}
