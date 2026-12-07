import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";

// Mirrors the EVENT_DATE_LABELS in the other admin routes — the filter key
// the admin UI uses, mapped to the exact metadata.date string Stripe
// sessions are tagged with.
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

// Moving someone between workshops/sessions only "sticks" for capacity
// purposes if the underlying Stripe session's metadata actually changes —
// capacity is always computed live from metadata.date/time_slot, never
// from the admin's local transfer log. This updates that metadata so the
// person is counted against their new slot (and no longer the old one).
export async function POST(request: NextRequest) {
  const password = request.nextUrl.searchParams.get("password");
  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { sessionId, toFilter, toSlot, slotField } = await request.json();
    if (!sessionId || !toFilter || !toSlot) {
      return NextResponse.json({ error: "Missing sessionId, toFilter, or toSlot." }, { status: 400 });
    }

    const newDate = EVENT_DATE_LABELS[toFilter];
    if (!newDate) {
      return NextResponse.json({ error: "Unknown destination workshop." }, { status: 400 });
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const meta = session.metadata || {};

    const field = slotField === "second_time_slot" ? "second_time_slot" : "time_slot";
    await stripe.checkout.sessions.update(sessionId, {
      metadata: { ...meta, date: newDate, [field]: toSlot },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Transfer session error:", error);
    return NextResponse.json({ error: "Failed to move the registration in Stripe." }, { status: 500 });
  }
}
