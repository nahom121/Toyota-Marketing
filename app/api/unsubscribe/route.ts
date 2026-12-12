import { Resend } from "resend";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { email: rawEmail } = await request.json();
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email required." }, { status: 400 });
    }

    if (!process.env.RESEND_AUDIENCE_ID) {
      return NextResponse.json(
        { error: "Email list is not configured. Contact the site admin." },
        { status: 500 }
      );
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.contacts.update({
      email,
      audienceId: process.env.RESEND_AUDIENCE_ID,
      unsubscribed: true,
    });
    if (error) {
      return NextResponse.json({ error: error.message || "Failed to unsubscribe." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unsubscribe error:", error);
    return NextResponse.json({ error: "Failed to unsubscribe." }, { status: 500 });
  }
}
