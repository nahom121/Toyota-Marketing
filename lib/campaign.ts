import Stripe from "stripe";
import { Resend } from "resend";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export interface SubscriberRecord {
  email: string; // normalized
  rawEmail: string; // as stored in Resend, for display/sending
  firstName: string;
  unsubscribed: boolean;
  createdAt: string;
}

// Resend paginates contacts 100 at a time (cursor = last contact's id) —
// walk every page so large audiences aren't silently truncated.
export async function fetchAllSubscribers(resend: Resend, audienceId: string): Promise<SubscriberRecord[]> {
  const subscribers: SubscriberRecord[] = [];
  let after: string | undefined;
  for (;;) {
    const { data, error } = await resend.contacts.list({
      audienceId,
      limit: 100,
      ...(after ? { after } : {}),
    });
    if (error) throw new Error(error.message || "Failed to list subscribers.");
    const page = data?.data || [];
    for (const c of page) {
      subscribers.push({
        email: normalizeEmail(c.email),
        rawEmail: c.email,
        firstName: c.first_name || "",
        unsubscribed: c.unsubscribed,
        createdAt: c.created_at,
      });
    }
    if (!data?.has_more || page.length === 0) break;
    after = page[page.length - 1].id;
  }
  return subscribers;
}

function isCompletedSession(s: Stripe.Checkout.Session): boolean {
  if (s.payment_status !== "paid" && s.payment_status !== "no_payment_required") return false;
  const pi = s.payment_intent as Stripe.PaymentIntent | null;
  const charge = pi?.latest_charge as Stripe.Charge | null;
  return charge?.refunded !== true;
}

// Every email address that has ever completed a (non-refunded) workshop
// checkout, across all workshops ever run — not scoped to one event window,
// since "has this person ever attended" needs the whole history.
export async function fetchAllAttendeeEmails(stripe: Stripe): Promise<Set<string>> {
  const emails = new Set<string>();
  let hasMore = true;
  let startingAfter: string | undefined;
  while (hasMore) {
    const page = await stripe.checkout.sessions.list({
      limit: 100,
      expand: ["data.payment_intent.latest_charge"],
      ...(startingAfter ? { starting_after: startingAfter } : {}),
    });
    for (const s of page.data) {
      if (!isCompletedSession(s)) continue;
      if (s.customer_email) emails.add(normalizeEmail(s.customer_email));
    }
    hasMore = page.has_more;
    if (page.data.length > 0) startingAfter = page.data[page.data.length - 1].id;
  }
  return emails;
}

export type SegmentKey = "full_list" | "never_attended" | "past_customers";

export const SEGMENT_LABELS: Record<SegmentKey, string> = {
  full_list: "Full Subscriber List",
  never_attended: "Never Attended a Workshop",
  past_customers: "Past Workshop Customers",
};

// A subscriber belongs to a segment based on their attendance history.
// Unsubscribed contacts are excluded from every segment — this is the one
// place that enforces "respect unsubscribe preferences" for campaign sends.
export function inSegment(segment: SegmentKey, sub: SubscriberRecord, attendeeEmails: Set<string>): boolean {
  if (sub.unsubscribed) return false;
  if (segment === "full_list") return true;
  const attended = attendeeEmails.has(sub.email);
  if (segment === "never_attended") return !attended;
  return attended; // past_customers
}
