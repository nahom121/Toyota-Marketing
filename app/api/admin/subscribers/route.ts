import Stripe from "stripe";
import { Resend } from "resend";
import { NextRequest, NextResponse } from "next/server";
import { fetchAllSubscribers, fetchAllCompletedSessions, emailsFromSessions } from "@/lib/campaign";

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
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

    const [subs, sessions] = await Promise.all([
      fetchAllSubscribers(resend, process.env.RESEND_AUDIENCE_ID),
      fetchAllCompletedSessions(stripe),
    ]);
    const attendeeEmails = emailsFromSessions(sessions);

    const subscribers = subs
      .map((s) => ({
        email: s.rawEmail,
        firstName: s.firstName,
        unsubscribed: s.unsubscribed,
        createdAt: s.createdAt,
        attended: attendeeEmails.has(s.email),
      }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

    return NextResponse.json({ subscribers });
  } catch (error) {
    console.error("List subscribers error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to list subscribers." }, { status: 500 });
  }
}
