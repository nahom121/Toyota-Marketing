import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import { DISCOUNT_CODES } from "@/lib/slots";

const PROMO_CODES: Record<string, { slot: string }> = {
  ABATAD: { slot: "9:30 AM" },
  CACDCT: { slot: "9:30 AM" },
  CKJFVO: { slot: "12:30 PM" },
};

function isRefunded(s: Stripe.Checkout.Session): boolean {
  const pi = s.payment_intent as Stripe.PaymentIntent | null;
  const charge = pi?.latest_charge as Stripe.Charge | null;
  return charge?.refunded === true;
}

// A 100%-off order has nothing to charge, so Stripe marks it
// "no_payment_required" instead of "paid" — treat both as a completed order.
function isCompleted(s: Stripe.Checkout.Session): boolean {
  return s.payment_status === "paid" || s.payment_status === "no_payment_required";
}

export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json();
    const upper = String(code || "").toUpperCase().trim();

    const discount = DISCOUNT_CODES[upper];
    const promo = !discount ? PROMO_CODES[upper] : null;

    if (!discount && !promo) {
      return NextResponse.json({ valid: false, error: "Invalid code." }, { status: 400 });
    }

    if (discount && Date.now() >= discount.expiresAt) {
      return NextResponse.json({ valid: false, error: "This code has expired." }, { status: 400 });
    }

    // Plain reservation codes are always single-use; a discount code only
    // needs this check if it's marked singleUse (most, like SKATEHSP, are
    // public/reusable and skip straight to the valid response below).
    if (promo || discount?.singleUse) {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
      const sessions: Stripe.Checkout.Session[] = [];
      let hasMore = true;
      let startingAfter: string | undefined;
      const WORKSHOP2_START = new Date("2026-08-18T00:00:00Z").getTime() / 1000;

      while (hasMore) {
        const page = await stripe.checkout.sessions.list({
          limit: 100,
          created: { gte: WORKSHOP2_START },
          expand: ["data.payment_intent.latest_charge"],
          ...(startingAfter ? { starting_after: startingAfter } : {}),
        });
        sessions.push(...page.data);
        hasMore = page.has_more;
        if (page.data.length > 0) startingAfter = page.data[page.data.length - 1].id;
      }

      const used = sessions.some(
        (s) =>
          isCompleted(s) &&
          !isRefunded(s) &&
          s.created >= WORKSHOP2_START &&
          s.metadata?.promo_code === upper
      );

      if (used) {
        return NextResponse.json({ valid: false, error: "This code has already been used." }, { status: 409 });
      }
    }

    if (discount) {
      return NextResponse.json({
        valid: true,
        type: "discount",
        percentOff: discount.percentOff,
        validDates: discount.validDates,
        ...(discount.validSlots ? { validSlots: discount.validSlots } : {}),
      });
    }

    return NextResponse.json({ valid: true, type: "reserved_slot", slot: promo!.slot });
  } catch (error) {
    console.error("Validate code error:", error);
    return NextResponse.json({ valid: false, error: "Could not validate code. Try again." }, { status: 500 });
  }
}
