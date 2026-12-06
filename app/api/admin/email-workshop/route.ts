import Stripe from "stripe";
import { Resend } from "resend";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.houstonskateproject.org";

// Sending is paced to respect Resend's rate limit, so give this route
// more time on hosts that support a longer serverless function duration.
export const maxDuration = 60;

function campaignKey(subject: string): string {
  const hash = crypto.createHash("sha256").update(subject.trim().toLowerCase()).digest("hex").slice(0, 10);
  return `camp_${hash}`;
}

export async function POST(request: NextRequest) {
  const password = request.nextUrl.searchParams.get("password");
  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const event = request.nextUrl.searchParams.get("event") || "current";

  try {
    const { subject, message, emails: targetEmailsRaw, force } = await request.json();
    if (!subject?.trim() || !message?.trim()) {
      return NextResponse.json({ error: "Subject and message are required." }, { status: 400 });
    }

    // Optional: restrict sending to a specific list of emails (e.g. retrying
    // just the ones that failed last time) instead of the whole workshop.
    const targetEmails: string[] | null = Array.isArray(targetEmailsRaw) && targetEmailsRaw.length > 0
      ? targetEmailsRaw.map((e: string) => e.trim().toLowerCase()).filter(Boolean)
      : null;

    // Each registration records the actual workshop date it was bought for
    // (set once, at checkout, in metadata.date) — matching against that exact
    // label is the reliable way to know which workshop someone signed up for,
    // instead of guessing from when the sale happened relative to a cutoff.
    const EVENT_DATE_LABELS: Record<string, string> = {
      current: "December 13, 2026",
      workshop15: "November 29, 2026",
      workshop14: "November 22, 2026",
      workshop13: "November 18, 2026",
      workshop12: "November 8, 2026",
      workshop11: "October 25, 2026",
      workshop10: "October 21, 2026",
      workshop9: "October 18, 2026",
      workshop8: "October 14, 2026",
      workshop7: "October 11, 2026",
      workshop6: "October 4, 2026",
      workshop5: "September 27, 2026",
      workshop4: "September 13, 2026",
      workshop3: "September 6, 2026",
    };

    const WORKSHOP2_START = new Date("2026-08-18T00:00:00Z").getTime() / 1000;
    const WORKSHOP2_SLOTS = new Set(["9:30 AM", "10:30 AM", "11:30 AM", "12:30 PM"]);

    // Coarse Stripe query bounds with generous padding — only used to limit how
    // much data is fetched for performance. Exact classification below is by
    // metadata.date, so imprecise padding here can't cause anyone to be missed.
    const QUERY_RANGE: Record<string, { gte?: number; lt?: number }> = {
      current:    { gte: new Date("2026-10-02T00:00:00Z").getTime() / 1000 },
      workshop15: { gte: new Date("2026-10-02T00:00:00Z").getTime() / 1000, lt: new Date("2026-12-18T00:00:00Z").getTime() / 1000 },
      workshop14: { gte: new Date("2026-10-02T00:00:00Z").getTime() / 1000, lt: new Date("2026-12-04T00:00:00Z").getTime() / 1000 },
      workshop13: { gte: new Date("2026-10-02T00:00:00Z").getTime() / 1000, lt: new Date("2026-11-27T00:00:00Z").getTime() / 1000 },
      workshop12: { gte: new Date("2026-10-02T00:00:00Z").getTime() / 1000, lt: new Date("2026-11-13T00:00:00Z").getTime() / 1000 },
      workshop11: { gte: new Date("2026-10-02T00:00:00Z").getTime() / 1000, lt: new Date("2026-11-04T00:00:00Z").getTime() / 1000 },
      workshop10: { gte: new Date("2026-10-02T00:00:00Z").getTime() / 1000, lt: new Date("2026-10-30T00:00:00Z").getTime() / 1000 },
      workshop9:  { gte: new Date("2026-10-02T00:00:00Z").getTime() / 1000, lt: new Date("2026-10-23T00:00:00Z").getTime() / 1000 },
      workshop8: { gte: new Date("2026-10-02T00:00:00Z").getTime() / 1000, lt: new Date("2026-10-23T00:00:00Z").getTime() / 1000 },
      workshop7: { gte: new Date("2026-10-02T00:00:00Z").getTime() / 1000, lt: new Date("2026-10-16T00:00:00Z").getTime() / 1000 },
      workshop6: { gte: new Date("2026-09-25T00:00:00Z").getTime() / 1000, lt: new Date("2026-10-09T00:00:00Z").getTime() / 1000 },
      workshop5: { gte: new Date("2026-09-20T00:00:00Z").getTime() / 1000, lt: new Date("2026-10-02T00:00:00Z").getTime() / 1000 },
      workshop4: { gte: new Date("2026-09-06T00:00:00Z").getTime() / 1000, lt: new Date("2026-09-21T00:00:00Z").getTime() / 1000 },
      workshop3: { gte: new Date("2026-08-25T00:00:00Z").getTime() / 1000, lt: new Date("2026-09-10T00:00:00Z").getTime() / 1000 },
      workshop2: { gte: WORKSHOP2_START },
      previous:  { lt: WORKSHOP2_START },
    };

    const created = QUERY_RANGE[event] || {};

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

    const sessions: Stripe.Checkout.Session[] = [];
    let hasMore = true;
    let startingAfter: string | undefined;

    while (hasMore) {
      const page = await stripe.checkout.sessions.list({
        limit: 100,
        created,
        expand: ["data.payment_intent.latest_charge"],
        ...(startingAfter ? { starting_after: startingAfter } : {}),
      });
      sessions.push(...page.data);
      hasMore = page.has_more;
      if (page.data.length > 0) startingAfter = page.data[page.data.length - 1].id;
    }

    const paid = sessions.filter((s) => {
      // A 100%-off order has nothing to charge, so Stripe marks it
      // "no_payment_required" instead of "paid" — count both as registered.
      if (s.payment_status !== "paid" && s.payment_status !== "no_payment_required") return false;
      const pi = s.payment_intent as Stripe.PaymentIntent | null;
      const charge = pi?.latest_charge as Stripe.Charge | null;
      if (charge?.refunded) return false;

      const label = EVENT_DATE_LABELS[event];
      if (label) return s.metadata?.date === label;

      // Workshop 2 / Workshop 1 predate reliable date metadata — fall back
      // to slot-based matching for those.
      const slot = s.metadata?.time_slot || "";
      if (event === "workshop2") return WORKSHOP2_SLOTS.has(slot);
      if (event === "previous")  return true;
      return false;
    });

    const key = campaignKey(subject);

    // Dedupe by email, remembering the underlying session (to check/mark the
    // "already emailed this campaign" flag) and first name for personalizing
    type Recipient = { firstName: string; sessionId: string | null; alreadySent: boolean };
    const byEmail = new Map<string, Recipient>();
    for (const s of paid) {
      const email = s.customer_email || "";
      if (!email) continue;
      const fullName = s.metadata?.primary_name || "";
      const firstName = fullName.split(" ")[0] || "";
      const alreadySent = s.metadata?.[key] === "sent";
      if (!byEmail.has(email)) {
        byEmail.set(email, { firstName, sessionId: s.id, alreadySent });
      }
    }

    // If a specific list of emails was requested, narrow down to just those
    if (targetEmails) {
      const targetSet = new Set(targetEmails);
      for (const email of [...byEmail.keys()]) {
        if (!targetSet.has(email.toLowerCase())) byEmail.delete(email);
      }
      // Include any requested emails that weren't found in this workshop's
      // registrant list (still worth trying, e.g. name/casing mismatch)
      for (const email of targetEmails) {
        const alreadyIn = [...byEmail.keys()].some((e) => e.toLowerCase() === email);
        if (!alreadyIn) byEmail.set(email, { firstName: "", sessionId: null, alreadySent: false });
      }
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    let sent = 0;
    let failed = 0;
    let skipped = 0;
    const errors: string[] = [];

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const sendOne = (email: string, greeting: string) =>
      resend.emails.send({
        from: "Houston Skate Project <info@houstonskateproject.org>",
        to: email,
        subject,
        html: `
          <div style="font-family:sans-serif;max-width:500px;margin:0 auto;background:#F5EDD9;padding:32px;border-radius:16px">
            <div style="text-align:center;margin-bottom:24px">
              <img src="${SITE_URL}/logo.png" alt="Houston Skate Project" width="180" style="display:block;margin:0 auto 16px;border-radius:12px" />
            </div>

            <div style="background:white;border-radius:12px;padding:24px;margin-bottom:20px;border:1px solid rgba(28,28,28,0.1)">
              <p style="font-size:14px;color:#1C1C1C;margin:0 0 12px">${greeting}</p>
              <div style="font-size:14px;color:#1C1C1C;line-height:1.7;white-space:pre-line">${message.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>
            </div>

            <div style="text-align:center;padding:16px;background:#8B5E3C;border-radius:12px;margin-bottom:20px">
              <a href="${SITE_URL}/#tickets" style="color:white;font-size:16px;font-weight:bold;text-decoration:none">Register Now →</a>
            </div>

            <p style="text-align:center;font-size:12px;color:#8A8A8A;margin:0">
              Questions? info@houstonskateproject.org
            </p>
          </div>
        `,
      });

    // Resend enforces a rate limit (2 requests/sec on most plans), so we
    // pace sends and retry once on a 429 before giving up on a recipient.
    for (const [email, r] of byEmail) {
      if (r.alreadySent && !force) {
        skipped++;
        continue;
      }
      const greeting = r.firstName ? `Hey ${r.firstName}!` : "Hey!";
      try {
        let { error } = await sendOne(email, greeting);
        if (error && (error as { statusCode?: number }).statusCode === 429) {
          await sleep(1200);
          ({ error } = await sendOne(email, greeting));
        }
        if (error) throw new Error(error.message || "Resend error");
        sent++;
        // Mark this registrant as having received this specific campaign so
        // a future retry (same subject) automatically skips them.
        if (r.sessionId) {
          try {
            const original = paid.find((s) => s.id === r.sessionId);
            await stripe.checkout.sessions.update(r.sessionId, {
              metadata: { ...(original?.metadata || {}), [key]: "sent" },
            });
          } catch {
            // Non-fatal: the email went out even if we couldn't record it
          }
        }
      } catch (err) {
        failed++;
        errors.push(`${email}: ${err instanceof Error ? err.message : "unknown error"}`);
      }
      await sleep(550); // stay under ~2 requests/sec
    }

    return NextResponse.json({ success: true, total: byEmail.size, sent, skipped, failed, errors });
  } catch (error) {
    console.error("Email workshop error:", error);
    return NextResponse.json({ error: "Failed to send emails" }, { status: 500 });
  }
}
