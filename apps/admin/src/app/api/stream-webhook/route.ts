import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Webhook handler not configured. Verify Cloudflare signatures before enabling automated processing updates.",
    },
    { status: 501 }
  );
}
