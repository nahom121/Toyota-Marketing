import { Resend } from "resend";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const password = request.nextUrl.searchParams.get("password");
  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.RESEND_AUDIENCE_ID) {
    return NextResponse.json(
      { error: "RESEND_AUDIENCE_ID is not set in the environment variables." },
      { status: 500 }
    );
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { data, error } = await resend.contacts.list({
      audienceId: process.env.RESEND_AUDIENCE_ID,
    });
    if (error) {
      return NextResponse.json({ error: error.message || "Failed to list subscribers." }, { status: 500 });
    }

    const subscribers = (data?.data || [])
      .map((c) => ({
        email: c.email,
        firstName: c.first_name || "",
        unsubscribed: c.unsubscribed,
        createdAt: c.created_at,
      }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    return NextResponse.json({ subscribers });
  } catch (error) {
    console.error("List subscribers error:", error);
    return NextResponse.json({ error: "Failed to list subscribers." }, { status: 500 });
  }
}
