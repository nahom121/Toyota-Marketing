import Stripe from "stripe";
import { Resend } from "resend";
import { NextRequest, NextResponse } from "next/server";
import {
  fetchAllSubscribers,
  fetchAllCompletedSessions,
  emailsFromSessions,
  emailsForWorkshopDate,
  inSegment,
  SegmentKey,
  SegmentContext,
  SubscriberRecord,
} from "@/lib/campaign";
import { getVisibleWorkshopDates } from "@/lib/slots";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.houstonskateproject.org";
const VALID_SEGMENTS: SegmentKey[] = ["full_list", "never_attended", "past_customers", "past_customers_excl_current"];

// Sending is paced to respect Resend's rate limit, so give this route
// more time on hosts that support a longer serverless function duration.
export const maxDuration = 60;

export async function POST(request: NextRequest) {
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
    const { subject, message, segments: rawSegments, campaignId, dryRun } = await request.json();

    const segments: SegmentKey[] = Array.isArray(rawSegments)
      ? rawSegments.filter((s): s is SegmentKey => VALID_SEGMENTS.includes(s))
      : [];
    if (segments.length === 0) {
      return NextResponse.json({ error: "Select at least one audience segment." }, { status: 400 });
    }
    if (!dryRun) {
      if (!subject?.trim() || !message?.trim()) {
        return NextResponse.json({ error: "Subject and message are required." }, { status: 400 });
      }
      if (!campaignId || typeof campaignId !== "string") {
        return NextResponse.json({ error: "Missing campaignId." }, { status: 400 });
      }
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

    const [subscribers, sessions] = await Promise.all([
      fetchAllSubscribers(resend, process.env.RESEND_AUDIENCE_ID),
      fetchAllCompletedSessions(stripe),
    ]);
    const currentWorkshopDate = getVisibleWorkshopDates()[0]?.value;
    const ctx: SegmentContext = {
      attendeeEmails: emailsFromSessions(sessions),
      currentWorkshopEmails: currentWorkshopDate ? emailsForWorkshopDate(sessions, currentWorkshopDate) : new Set(),
    };

    // Union of everyone in any selected segment, deduped by normalized email
    // so a person in more than one selected segment is only counted/emailed
    // once for this campaign.
    const recipients = new Map<string, SubscriberRecord>();
    const breakdown: Record<SegmentKey, number> = {
      full_list: 0,
      never_attended: 0,
      past_customers: 0,
      past_customers_excl_current: 0,
    };
    for (const segment of segments) {
      for (const sub of subscribers) {
        if (!inSegment(segment, sub, ctx)) continue;
        breakdown[segment]++;
        if (!recipients.has(sub.email)) recipients.set(sub.email, sub);
      }
    }

    if (dryRun) {
      return NextResponse.json({
        success: true,
        dryRun: true,
        uniqueRecipients: recipients.size,
        breakdown,
      });
    }

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const escapedMessage = String(message).replace(/</g, "&lt;").replace(/>/g, "&gt;");

    const sendOne = (sub: SubscriberRecord) => {
      const greeting = sub.firstName ? `Hey ${sub.firstName}!` : "Hey!";
      return resend.emails.send(
        {
          from: "Houston Skate Project <info@houstonskateproject.org>",
          to: sub.rawEmail,
          subject,
          html: `
            <div style="font-family:sans-serif;max-width:500px;margin:0 auto;background:#F5EDD9;padding:32px;border-radius:16px">
              <div style="text-align:center;margin-bottom:24px">
                <img src="${SITE_URL}/logo.png" alt="Houston Skate Project" width="180" style="display:block;margin:0 auto 16px;border-radius:12px" />
              </div>

              <div style="background:white;border-radius:12px;padding:24px;margin-bottom:20px;border:1px solid rgba(28,28,28,0.1)">
                <p style="font-size:14px;color:#1C1C1C;margin:0 0 12px">${greeting}</p>
                <div style="font-size:14px;color:#1C1C1C;line-height:1.7;white-space:pre-line">${escapedMessage}</div>
              </div>

              <div style="text-align:center;padding:16px;background:#8B5E3C;border-radius:12px;margin-bottom:20px">
                <a href="${SITE_URL}/#tickets" style="color:white;font-size:16px;font-weight:bold;text-decoration:none">Register Now →</a>
              </div>

              <p style="text-align:center;font-size:11px;color:#8A8A8A;margin:0">
                Questions? info@houstonskateproject.org
                <br/><br/>
                <a href="${SITE_URL}/unsubscribe?email=${encodeURIComponent(sub.rawEmail)}" style="color:#8A8A8A">Unsubscribe</a>
              </p>
            </div>
          `,
        },
        // Pinning the idempotency key to this specific campaign + recipient
        // means a retried or accidentally-resubmitted request for the same
        // campaign can't send this person a second copy — Resend recognizes
        // the repeat key and returns the original send instead of a new one.
        { idempotencyKey: `${campaignId}:${sub.email}` }
      );
    };

    let sent = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const sub of recipients.values()) {
      try {
        let { error } = await sendOne(sub);
        if (error && (error as { statusCode?: number }).statusCode === 429) {
          await sleep(1200);
          ({ error } = await sendOne(sub));
        }
        if (error) throw new Error(error.message || "Resend error");
        sent++;
      } catch (err) {
        failed++;
        errors.push(`${sub.rawEmail}: ${err instanceof Error ? err.message : "unknown error"}`);
      }
      await sleep(550); // stay under ~2 requests/sec
    }

    return NextResponse.json({ success: true, total: recipients.size, sent, failed, errors, breakdown });
  } catch (error) {
    console.error("Send campaign error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to send campaign." }, { status: 500 });
  }
}
