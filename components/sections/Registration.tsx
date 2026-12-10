"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { Check, Minus, Plus, ShoppingCart, User, Phone, Mail, Bell, MapPin } from "lucide-react";
import { FORCE_SOLD_OUT, getVisibleWorkshopDates, SLOTS_BY_DATE, SLOT_CAPACITIES_BY_DATE, SLOT_LEVELS_BY_DATE, SLOT_START_UTC_MS_BY_DATE, SLOT_CAPACITY, displayTime } from "@/lib/slots";
import type { WorkshopDate } from "@/lib/slots";

const TICKET_PRICE = 25;
type Slot = string;
type SlotData = { sold: number; remaining: number; isFull: boolean };
type CapacityResponse = { dates: Record<WorkshopDate, { slots: Record<string, SlotData>; slotCapacity: Record<string, number> }> };

type TicketInfo = {
  name: string;
  email: string;
  phone: string;
};

function defaultTicket(isPrimary = false): TicketInfo {
  return { name: "", email: isPrimary ? "" : "N/A", phone: isPrimary ? "" : "N/A" };
}

function StepIndicator({ current }: { current: number }) {
  const steps = ["Tickets", "Attendees", "Waiver", "Review"];
  return (
    <div className="flex items-center justify-center gap-2 mb-10">
      {steps.map((label, i) => {
        const n = i + 1;
        const done = current > n;
        const active = current === n;
        return (
          <div key={label} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
              done ? "bg-crimson text-white" : active ? "bg-charcoal text-white" : "bg-charcoal/10 text-ink-muted"
            }`}>
              {done ? <Check className="w-4 h-4" /> : n}
            </div>
            <span className={`text-xs font-medium hidden sm:block ${active ? "text-charcoal" : "text-ink-muted"}`}>
              {label}
            </span>
            {i < steps.length - 1 && <div className={`w-6 h-px mx-1 ${done ? "bg-crimson" : "bg-charcoal/15"}`} />}
          </div>
        );
      })}
    </div>
  );
}

function TicketCard({
  ticket, index, isPrimary, onChange,
}: {
  ticket: TicketInfo; index: number; isPrimary: boolean; onChange: (t: TicketInfo) => void;
}) {
  const set = (field: keyof TicketInfo, val: string) =>
    onChange({ ...ticket, [field]: val });

  return (
    <div className="bg-white border border-charcoal/10 rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-7 h-7 rounded-full bg-sand/30 flex items-center justify-center">
          <User className="w-3.5 h-3.5 text-charcoal" />
        </div>
        <span className="font-semibold text-charcoal text-sm">
          {isPrimary ? "Primary Attendee" : `Attendee ${index + 1}`}
        </span>
        {isPrimary && (
          <span className="ml-auto text-[10px] font-bold uppercase tracking-wider text-crimson bg-crimson/10 px-2 py-0.5 rounded-full">
            Ticket Holder
          </span>
        )}
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-secondary mb-1.5">Full Name *</label>
        <input
          value={ticket.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="Enter name"
          required
          className="form-input"
        />
      </div>

      {isPrimary && (
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">Email *</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-4 h-4 text-ink-muted" />
              <input
                type="email"
                value={ticket.email === "N/A" ? "" : ticket.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="you@email.com"
                required
                className="form-input pl-10"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">Phone *</label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 w-4 h-4 text-ink-muted" />
              <input
                type="tel"
                value={ticket.phone === "N/A" ? "" : ticket.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="(713) 000-0000"
                required
                className="form-input pl-10"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Registration() {
  const [step, setStep] = useState(1);
  const sectionRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);
  const [ticketCount, setTicketCount] = useState(1);
  const [tickets, setTickets] = useState<TicketInfo[]>([defaultTicket(true)]);
  const [waiverAccepted, setWaiverAccepted] = useState(false);
  const [signature, setSignature] = useState("");
  const [byosAcknowledged, setByosAcknowledged] = useState(false);
  const [levelAcknowledged, setLevelAcknowledged] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const WORKSHOP_DATES = getVisibleWorkshopDates(now);
  const [selectedDate, setSelectedDate] = useState<WorkshopDate | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [capacity, setCapacity] = useState<CapacityResponse["dates"] | null>(null);
  const [promoInput, setPromoInput] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoType, setPromoType] = useState<"reserved_slot" | "discount" | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [promoSlot, setPromoSlot] = useState<Slot | null>(null);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [discountValidDates, setDiscountValidDates] = useState<WorkshopDate[]>([]);
  const [discountValidSlots, setDiscountValidSlots] = useState<string[] | null>(null);
  const [promoError, setPromoError] = useState("");
  const [promoLoading, setPromoLoading] = useState(false);
  const [showPromo, setShowPromo] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  // If the date this customer had selected drops off the site mid-session
  // (its visibility window closed while they were on the page), clear it
  // so they're not stuck trying to book a now-unavailable workshop.
  useEffect(() => {
    if (selectedDate && !WORKSHOP_DATES.some((d) => d.value === selectedDate)) {
      setSelectedDate(null);
      setSelectedSlot(null);
    }
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  // With only one workshop open, skip the date-picker step entirely and go
  // straight to session selection for it.
  useEffect(() => {
    if (!selectedDate && WORKSHOP_DATES.length === 1) {
      setSelectedDate(WORKSHOP_DATES[0].value);
    }
  }, [WORKSHOP_DATES, selectedDate]);

  const SLOTS = selectedDate ? SLOTS_BY_DATE[selectedDate] : [];
  const SLOT_LEVELS = selectedDate ? SLOT_LEVELS_BY_DATE[selectedDate] : {};
  const SLOT_CAPACITIES = selectedDate ? SLOT_CAPACITIES_BY_DATE[selectedDate] : {};
  const slotData = selectedDate ? capacity?.[selectedDate]?.slots ?? null : null;
  const timeClosedSlots = new Set(
    selectedDate ? SLOTS.filter((s) => now >= (SLOT_START_UTC_MS_BY_DATE[selectedDate][s] ?? Infinity)) : []
  );

  // Each step can be a different height than the last, so without this the
  // browser keeps the same scroll position and the user can land anywhere —
  // including past this section, in the FAQ. Snap back to the top of the
  // registration card whenever the step changes.
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  useEffect(() => {
    fetch("/api/capacity")
      .then((r) => r.json())
      .then((d: CapacityResponse) => setCapacity(d.dates))
      .catch(() => setCapacity(null));
  }, []);

  const spotsLeft = selectedSlot && slotData
    ? (slotData[selectedSlot]?.remaining ?? SLOT_CAPACITIES[selectedSlot])
    : SLOT_CAPACITY;
  const maxTickets = Math.min(10, spotsLeft);

  // Sync ticket array length to count
  useEffect(() => {
    setTickets((prev) => {
      if (ticketCount > prev.length) {
        return [...prev, ...Array(ticketCount - prev.length).fill(null).map(() => defaultTicket(false))];
      }
      return prev.slice(0, ticketCount);
    });
  }, [ticketCount]);

  const discountEligible =
    promoType === "discount" &&
    !!selectedDate &&
    discountValidDates.includes(selectedDate) &&
    (!discountValidSlots || (!!selectedSlot && discountValidSlots.includes(selectedSlot)));
  const perTicketPrice = discountEligible ? Math.round(TICKET_PRICE * (1 - discountPercent / 100) * 100) / 100 : TICKET_PRICE;
  const total = Math.round(ticketCount * perTicketPrice * 100) / 100;

  const updateTicket = (i: number, t: TicketInfo) =>
    setTickets((prev) => { const next = [...prev]; next[i] = t; return next; });

  const applyPromo = async () => {
    setPromoLoading(true);
    setPromoError("");
    try {
      const res = await fetch("/api/validate-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setPromoError(data.error || "Invalid code.");
      } else if (data.type === "discount") {
        setPromoCode(promoInput.toUpperCase().trim());
        setPromoType("discount");
        setDiscountPercent(data.percentOff);
        setDiscountValidDates(data.validDates as WorkshopDate[]);
        setDiscountValidSlots((data.validSlots as string[] | undefined) ?? null);
        setPromoApplied(true);
        setShowPromo(false);
      } else {
        setPromoCode(promoInput.toUpperCase().trim());
        setPromoType("reserved_slot");
        setPromoSlot(data.slot as Slot);
        setPromoApplied(true);
        setSelectedSlot(data.slot as Slot);
        setTicketCount(1);
        setShowPromo(false);
      }
    } catch {
      setPromoError("Could not validate code. Try again.");
    } finally {
      setPromoLoading(false);
    }
  };

  const isSoldOut = selectedSlot ? (promoApplied && promoType === "reserved_slot" && selectedSlot === promoSlot ? false : slotData?.[selectedSlot]?.isFull ?? false) : false;
  const step1Valid = !!selectedDate && !!selectedSlot && ticketCount >= 1 && ticketCount <= maxTickets && !isSoldOut && byosAcknowledged && levelAcknowledged;
  const step2Valid = tickets.every((t, i) => {
    if (!t.name.trim()) return false;
    if (i === 0 && (!t.email || t.email === "N/A" || !t.phone || t.phone === "N/A")) return false;
    return true;
  });

  const handleCheckout = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          ticketCount,
          timeSlot: selectedSlot,
          primaryEmail: tickets[0].email,
          primaryName: tickets[0].name,
          primaryPhone: tickets[0].phone,
          registrants: tickets.map((t, i) => ({
            name: t.name,
            ...(i === 0 ? { email: t.email, phone: t.phone } : {}),
          })),
          ...(promoCode ? { promoCode } : {}),
        }),
      });
      if (!res.ok) throw new Error("Checkout failed");
      const { url } = await res.json();
      window.location.href = url;
    } catch {
      setError("Something went wrong. Please try again or email info@houstonskateproject.org");
      setLoading(false);
    }
  };

  return (
    <section id="tickets" ref={sectionRef} className="section-pad bg-cream relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-sand to-transparent" />

      <div className="max-w-3xl mx-auto container-pad relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-10"
        >
          <div className="label-tag mx-auto mb-5">Register Now</div>
          <h2 className="font-display text-4xl md:text-5xl text-charcoal leading-tight">
            {WORKSHOP_DATES.length === 1 ? (
              <>
                {WORKSHOP_DATES[0].dayLabel}
                <br />
                <span className="text-crimson">Last Workshop of the Year</span>
              </>
            ) : (
              "Secure your spot."
            )}
          </h2>
          <p className="text-ink-secondary mt-3 text-base">
            General Admission: <span className="font-semibold text-charcoal">$25</span> per person
          </p>
          {!FORCE_SOLD_OUT && WORKSHOP_DATES.length !== 1 && (
            <p className="text-ink-muted text-xs mt-3">Choose a date below, then select a session to see availability</p>
          )}
        </motion.div>

        {FORCE_SOLD_OUT ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-cream-light border border-charcoal/10 rounded-3xl p-10 md:p-14 text-center"
          >
            <div className="w-16 h-16 rounded-full bg-crimson/10 border border-crimson/20 flex items-center justify-center mx-auto mb-6">
              <Bell className="w-7 h-7 text-crimson" />
            </div>
            <h3 className="font-display text-2xl md:text-3xl text-charcoal mb-3">
              New classes coming soon.
            </h3>
            <p className="text-ink-secondary text-base max-w-md mx-auto mb-2">
              We&apos;re planning our next pop-up! Join our email list below and you&apos;ll be the first to know the moment the next date and registration go live.
            </p>
          </motion.div>
        ) : (
        <>

        <StepIndicator current={step} />

        <div className="bg-cream-light border border-charcoal/10 rounded-3xl p-6 md:p-8">
          <AnimatePresence mode="wait">

            {/* STEP 1 — Date + Session */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {WORKSHOP_DATES.length === 1 ? (
                  /* Only one workshop open — show it directly instead of a picker.
                     The date + "last workshop" framing is already in the big
                     heading above, so this just needs the practical detail (ZIP). */
                  <div className="rounded-2xl p-4 border-2 border-crimson/30 bg-crimson/5 mb-6">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-crimson shrink-0" />
                      <p className="text-charcoal text-lg font-bold">North Houston, TX · {WORKSHOP_DATES[0].zip}</p>
                    </div>
                    <p className="text-ink-muted text-xs mt-2">
                      These are pop-up workshops held in different locations around Houston, TX. This week we&apos;ll be in the {WORKSHOP_DATES[0].zip} area code. Once you register, you&apos;ll receive a confirmation email with the exact address.
                    </p>
                  </div>
                ) : (
                <>
                <h3 className="font-display text-2xl text-charcoal mb-1">Pick your workshop date</h3>

                {/* Date selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                  {WORKSHOP_DATES.map(({ value, dayLabel, zip }) => {
                    const selected = selectedDate === value;
                    return (
                      <button
                        key={value}
                        onClick={() => {
                          if (selectedDate !== value) {
                            setSelectedDate(value);
                            setSelectedSlot(null);
                            setTicketCount(1);
                            setLevelAcknowledged(false);
                          }
                        }}
                        className={`rounded-2xl p-4 text-left border-2 transition-all ${
                          selected ? "border-crimson bg-crimson/5" : "border-charcoal/15 hover:border-sand bg-white"
                        }`}
                      >
                        <p className={`font-display text-lg ${selected ? "text-crimson" : "text-charcoal"}`}>{dayLabel}</p>
                        <p className="text-ink-muted text-xs mt-0.5">ZIP {zip}</p>
                      </button>
                    );
                  })}
                </div>
                </>
                )}

                {selectedDate && (
                <>
                <h3 className="font-display text-2xl text-charcoal mb-1">Pick your session</h3>
                <p className="text-ink-muted text-sm mb-4">
                  Registering for {WORKSHOP_DATES.find((d) => d.value === selectedDate)?.dayLabel}
                </p>

                {/* Slot selector */}
                <div className="grid grid-cols-2 gap-3 mb-8">
                  {SLOTS.map((slot) => {
                    const info = slotData?.[slot];
                    const timeClosed = timeClosedSlots.has(slot);
                    const promoUnlocked = promoApplied && promoType === "reserved_slot" && slot === promoSlot;
                    const full = promoUnlocked ? false : (info?.isFull ?? false) || timeClosed;
                    const left = info?.remaining;
                    const selected = selectedSlot === slot;
                    return (
                      <button
                        key={slot}
                        onClick={() => {
                          if (!full && !(promoApplied && promoType === "reserved_slot")) { setSelectedSlot(slot); setTicketCount(1); setLevelAcknowledged(false); }
                          else if (promoUnlocked) { setSelectedSlot(slot); setLevelAcknowledged(false); }
                        }}
                        disabled={(full && !promoUnlocked) || slotData === null}
                        className={`rounded-2xl p-4 text-left border-2 transition-all ${
                          full
                            ? "border-charcoal/10 bg-charcoal/5 opacity-50 cursor-not-allowed"
                            : selected
                            ? "border-crimson bg-crimson/5"
                            : "border-charcoal/15 hover:border-sand bg-white"
                        }`}
                      >
                        <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${selected ? "text-crimson" : "text-ink-muted"}`}>
                          {SLOT_LEVELS[slot].title} <span className="font-semibold normal-case tracking-normal opacity-70">(click to see what this requires)</span>
                        </p>
                        <p className={`font-display text-xl mb-1 ${selected ? "text-crimson" : "text-charcoal"}`}>{displayTime(slot)}</p>
                        {slotData === null ? (
                          <div className="h-3 w-16 bg-charcoal/10 rounded animate-pulse mt-1" />
                        ) : promoUnlocked ? (
                          <p className="text-xs font-semibold text-crimson uppercase tracking-wide">Reserved for you</p>
                        ) : timeClosed ? (
                          <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide">Closed</p>
                        ) : full ? (
                          <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide">Sold Out</p>
                        ) : (
                          <p className={`text-xs font-semibold ${(left ?? 99) <= 5 ? "text-crimson" : "text-ink-muted"}`}>
                            {(left ?? 99) <= 5 && <span className="inline-block w-1.5 h-1.5 bg-crimson rounded-full mr-1 animate-pulse align-middle" />}
                            {left} spot{left !== 1 ? "s" : ""} left
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Promo / reservation code */}
                {!promoApplied ? (
                  <div className="mb-6">
                    {!showPromo ? (
                      <button
                        onClick={() => setShowPromo(true)}
                        className="text-base font-semibold text-crimson hover:text-crimson-dark underline underline-offset-4 transition-colors"
                      >
                        Have a promo code?
                      </button>
                    ) : (
                      <div className="flex gap-2 items-start">
                        <div className="flex-1">
                          <input
                            type="text"
                            value={promoInput}
                            onChange={(e) => { setPromoInput(e.target.value.toUpperCase()); setPromoError(""); }}
                            onKeyDown={(e) => e.key === "Enter" && promoInput && applyPromo()}
                            placeholder="Enter code"
                            maxLength={10}
                            className="form-input w-full text-sm uppercase tracking-widest"
                            autoFocus
                          />
                          {promoError && <p className="text-crimson text-xs mt-1">{promoError}</p>}
                        </div>
                        <button
                          onClick={applyPromo}
                          disabled={!promoInput || promoLoading}
                          className="btn-primary px-4 py-2.5 text-sm disabled:opacity-50 shrink-0"
                        >
                          {promoLoading ? "…" : "Apply"}
                        </button>
                        <button
                          onClick={() => { setShowPromo(false); setPromoInput(""); setPromoError(""); }}
                          className="text-ink-muted hover:text-charcoal text-xs pt-3 shrink-0"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ) : promoType === "discount" ? (
                  <div className="mb-6 bg-crimson/8 border border-crimson/20 rounded-xl px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-crimson shrink-0" />
                      <p className="text-sm text-crimson font-semibold">{promoCode} applied · {discountPercent}% off</p>
                    </div>
                    {!discountEligible && selectedDate && !discountValidDates.includes(selectedDate) && (
                      <p className="text-xs text-crimson/80 mt-1 ml-6">
                        Not valid for this date. Valid for {discountValidDates.map((d) => WORKSHOP_DATES.find((w) => w.value === d)?.shortLabel || d).join(" & ")} only.
                      </p>
                    )}
                    {!discountEligible && selectedDate && discountValidDates.includes(selectedDate) && discountValidSlots && (
                      <p className="text-xs text-crimson/80 mt-1 ml-6">
                        Only valid for the {discountValidSlots.map(displayTime).join(" & ")} session.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mb-6 flex items-center gap-2 bg-crimson/8 border border-crimson/20 rounded-xl px-4 py-2.5">
                    <Check className="w-4 h-4 text-crimson shrink-0" />
                    <p className="text-sm text-crimson font-semibold">Reserved spot unlocked · {promoSlot ? displayTime(promoSlot) : ""} {promoSlot ? SLOT_LEVELS[promoSlot].title : ""}</p>
                  </div>
                )}

                {/* Level description — shown when a slot is selected */}
                {selectedSlot && !timeClosedSlots.has(selectedSlot) && (() => {
                  const level = SLOT_LEVELS[selectedSlot];
                  return (
                    <div className="bg-charcoal/4 border border-charcoal/10 rounded-2xl p-5 mb-6">
                      <p className="font-semibold text-charcoal text-sm mb-1">
                        🛼 {level.title} · {displayTime(selectedSlot)}
                      </p>
                      <p className="text-ink-muted text-xs mb-3">Choose this class if you:</p>
                      <ul className="space-y-1.5">
                        {level.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2 text-xs text-ink-secondary">
                            <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-crimson shrink-0" />
                            {b}
                          </li>
                        ))}
                      </ul>
                      {/* Level qualification checkbox */}
                      <label className="flex items-start gap-3 cursor-pointer mt-4 border-t border-charcoal/10 pt-4 group">
                        <div
                          onClick={() => setLevelAcknowledged(!levelAcknowledged)}
                          className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border-2 flex-shrink-0 transition-all ${
                            levelAcknowledged ? "bg-crimson border-crimson" : "border-charcoal/30 group-hover:border-crimson"
                          }`}
                        >
                          {levelAcknowledged && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <span className="text-xs text-ink-secondary leading-relaxed">
                          <span className="font-semibold text-charcoal">Skill Requirement Confirmation:</span> I confirm that I meet the skill requirements for this class. I understand that if I don&apos;t have these skills down yet, I will be immediately removed from this class and moved to a different class level on a future workshop date (not same day).
                        </span>
                      </label>

                      <p className="text-xs text-ink-muted mt-4 border-t border-charcoal/10 pt-3">
                        📌 <strong>Arrive at {displayTime(selectedSlot)}</strong>. That's your check-in time, not your class start time. You'll use those first 15 minutes to get your skates on and get comfortable. Class begins at 15 minutes past your arrival time.
                      </p>
                    </div>
                  );
                })()}

                {/* Ticket count — only show after slot selected; locked to 1 for a reserved-slot code */}
                {selectedSlot && !isSoldOut && promoType !== "reserved_slot" && (
                  <>
                    <p className="text-ink-secondary text-sm font-medium mb-4">
                      How many people for the {displayTime(selectedSlot)} session?
                    </p>
                    <div className="flex items-center justify-center gap-6 mb-6">
                      <button
                        onClick={() => setTicketCount(Math.max(1, ticketCount - 1))}
                        className="w-12 h-12 rounded-full border-2 border-charcoal/20 flex items-center justify-center hover:border-crimson hover:text-crimson transition-colors"
                      >
                        <Minus className="w-5 h-5" />
                      </button>
                      <div className="text-center">
                        <div className="font-display text-6xl text-charcoal">{ticketCount}</div>
                        <div className="text-ink-muted text-sm">{ticketCount === 1 ? "ticket" : "tickets"}</div>
                      </div>
                      <button
                        onClick={() => setTicketCount(Math.min(maxTickets, ticketCount + 1))}
                        disabled={ticketCount >= maxTickets}
                        className="w-12 h-12 rounded-full border-2 border-charcoal/20 flex items-center justify-center hover:border-crimson hover:text-crimson transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="flex justify-center gap-2 mb-6 flex-wrap">
                      {[1, 2, 3, 4, 5].filter((n) => n <= maxTickets).map((n) => (
                        <button
                          key={n}
                          onClick={() => setTicketCount(n)}
                          className={`w-10 h-10 rounded-xl text-sm font-semibold border-2 transition-all ${
                            ticketCount === n
                              ? "bg-crimson border-crimson text-white"
                              : "border-charcoal/20 text-ink-secondary hover:border-sand"
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {/* Price preview */}
                <div className="bg-sand/20 border border-sand/40 rounded-2xl p-4 text-center mb-6">
                  <p className="text-ink-secondary text-sm">
                    {ticketCount} ticket{ticketCount > 1 ? "s" : ""} × ${discountEligible ? perTicketPrice.toFixed(2) : "25"}
                    {discountEligible && <span className="line-through text-ink-muted ml-1">$25</span>}
                    {" = "}
                    <span className="font-display text-2xl text-charcoal">${total.toFixed(2)}</span>
                  </p>
                </div>

                {/* BYOS acknowledgment */}
                <label className="flex items-start gap-3 cursor-pointer mb-5 group">
                  <div
                    onClick={() => setByosAcknowledged(!byosAcknowledged)}
                    className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border-2 flex-shrink-0 transition-all ${
                      byosAcknowledged ? "bg-crimson border-crimson" : "border-charcoal/30 group-hover:border-crimson"
                    }`}
                  >
                    {byosAcknowledged && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <span className="text-sm text-ink-secondary leading-relaxed">
                    <span className="font-semibold text-charcoal">BYOS: Bring Your Own Skates!</span> I understand that skate rentals are not available for this pop-up and I will bring my own skates.
                  </span>
                </label>

                {!isSoldOut && (
                  <button
                    onClick={() => setStep(2)}
                    disabled={!step1Valid}
                    className="btn-primary w-full py-4 text-base disabled:opacity-50"
                  >
                    Continue to Attendee Info
                  </button>
                )}
                </>
                )}
              </motion.div>
            )}

            {/* STEP 2 — Attendee Details */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h3 className="font-display text-2xl text-charcoal mb-2">Attendee details</h3>
                <p className="text-ink-secondary text-sm mb-6">Fill in the info for each person attending.</p>

                <div className="space-y-4 mb-6">
                  {tickets.map((ticket, i) => (
                    <TicketCard
                      key={i}
                      ticket={ticket}
                      index={i}
                      isPrimary={i === 0}
                      onChange={(t) => updateTicket(i, t)}
                    />
                  ))}
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setStep(1)} className="btn-secondary px-6 py-3 text-sm">
                    Back
                  </button>
                  <button
                    onClick={() => setStep(3)}
                    disabled={!step2Valid}
                    className="btn-primary flex-1 py-3 text-sm disabled:opacity-50"
                  >
                    Continue to Waiver
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 3 — Waiver */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h3 className="font-display text-2xl text-charcoal mb-2">Safety waiver</h3>
                <p className="text-ink-secondary text-sm mb-6">Please read and agree before proceeding.</p>

                <div className="bg-white border border-charcoal/10 rounded-2xl p-5 mb-6 text-sm text-ink-secondary leading-relaxed">
                  <p className="font-semibold text-charcoal mb-3">Liability Release & Waiver</p>
                  <p className="mb-3">
                    I understand that roller skating involves an inherent risk of injury, including but not limited to
                    falls, collisions, and other accidents. I voluntarily accept and assume all risks associated with
                    participating in Houston Skate Project events.
                  </p>
                  <p className="mb-3">
                    I, on behalf of myself and all attendees registered under my order, agree to release, discharge,
                    and hold harmless Houston Skate Project, its organizers, staff, and volunteers from any and all
                    liability, claims, demands, or causes of action arising from participation in this event.
                  </p>
                  <p className="mb-3">
                    I confirm that all information provided during registration is accurate, and I agree to follow all
                    pop-up rules and safety guidelines provided on the day.
                  </p>
                  <p className="mb-3 border-t border-charcoal/10 pt-3">
                    <span className="font-semibold text-charcoal">Media & Photography Consent:</span>{" "}
                    I understand and agree that Houston Skate Project workshops may be filmed or photographed at various
                    points throughout the event for use on social media and promotional content. By registering, I consent
                    on behalf of myself and all attendees in my order to the recording, photographing, and public sharing
                    of such content by Houston Skate Project.
                  </p>
                  <p className="border-t border-charcoal/10 pt-3">
                    <span className="font-semibold text-charcoal">Video Recording Policy:</span>{" "}
                    To ensure a safe, supportive, and focused environment for all skaters, personal video recording and
                    filming are strictly prohibited during workshop sessions. Spectators and participants are welcome to
                    take quick photos, but continuous video recording is not permitted. I agree to respect the privacy
                    and learning space of all community members.
                  </p>
                </div>

                <label className="flex items-start gap-3 cursor-pointer mb-5 group">
                  <div
                    onClick={() => setWaiverAccepted(!waiverAccepted)}
                    className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border-2 flex-shrink-0 transition-all ${
                      waiverAccepted ? "bg-crimson border-crimson" : "border-charcoal/30 group-hover:border-crimson"
                    }`}
                  >
                    {waiverAccepted && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <span className="text-sm text-ink-secondary leading-relaxed">
                    I have read and agree to the waiver above, including the media consent, on behalf of myself and all
                    attendees in my order. I confirm that I am 18 years or older, or that I am a parent/guardian agreeing
                    on behalf of any minors.
                  </span>
                </label>

                {/* Signature */}
                <div className="mb-8">
                  <label className="block text-xs font-semibold uppercase tracking-widest text-ink-muted mb-2">
                    Signature <span className="text-crimson">*</span>
                  </label>
                  <input
                    type="text"
                    value={signature}
                    onChange={(e) => setSignature(e.target.value)}
                    placeholder="Type your full name to sign"
                    className="w-full border-2 border-charcoal/15 rounded-xl px-4 py-3 text-charcoal font-medium placeholder-ink-muted/50 focus:outline-none focus:border-crimson transition-colors"
                  />
                  <p className="text-[10px] text-ink-muted mt-1.5">
                    By typing your name you are signing this waiver electronically.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button onClick={() => setStep(2)} className="btn-secondary px-6 py-3 text-sm">
                    Back
                  </button>
                  <button
                    onClick={() => { if (waiverAccepted && signature.trim()) setStep(4); }}
                    disabled={!waiverAccepted || !signature.trim()}
                    className="btn-primary flex-1 py-3 text-sm disabled:opacity-50"
                  >
                    Continue to Review
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 4 — Review & Pay */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h3 className="font-display text-2xl text-charcoal mb-2">Review your order</h3>
                <p className="text-ink-secondary text-sm mb-6">Double-check everything before heading to payment.</p>

                {/* Order summary */}
                <div className="bg-white border border-charcoal/10 rounded-2xl overflow-hidden mb-5">
                  <div className="p-4 border-b border-charcoal/08 bg-charcoal/02">
                    <p className="font-semibold text-charcoal text-sm">Order Summary</p>
                  </div>
                  <div className="p-4 space-y-3">
                    {selectedSlot && selectedDate && (
                      <div className="flex justify-between text-sm">
                        <span className="text-ink-secondary">Session</span>
                        <span className="font-semibold text-charcoal">
                          {displayTime(selectedSlot)} {SLOT_LEVELS[selectedSlot] ? `(${SLOT_LEVELS[selectedSlot].title})` : ""} · {WORKSHOP_DATES.find((d) => d.value === selectedDate)?.shortLabel}
                        </span>
                      </div>
                    )}
                    {discountEligible && (
                      <div className="flex justify-between text-sm">
                        <span className="text-ink-secondary">{promoCode} discount</span>
                        <span className="font-medium text-crimson">-{discountPercent}%</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-ink-secondary">General Admission × {ticketCount}</span>
                      <span className="font-medium text-charcoal">${total.toFixed(2)}</span>
                    </div>
                    <div className="pt-3 border-t border-charcoal/10 flex justify-between">
                      <span className="font-bold text-charcoal">Total</span>
                      <span className="font-display text-2xl text-charcoal">${total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Attendee list */}
                <div className="bg-white border border-charcoal/10 rounded-2xl overflow-hidden mb-6">
                  <div className="p-4 border-b border-charcoal/08 bg-charcoal/02">
                    <p className="font-semibold text-charcoal text-sm">Attendees</p>
                  </div>
                  <div className="divide-y divide-charcoal/08">
                    {tickets.map((t, i) => (
                      <div key={i} className="p-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-charcoal">{t.name}</p>
                          {i === 0 && <p className="text-xs text-ink-muted">{t.email}</p>}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>

                {error && (
                  <p className="text-crimson text-sm text-center mb-4">{error}</p>
                )}

                <div className="flex gap-3">
                  <button onClick={() => setStep(3)} className="btn-secondary px-6 py-3 text-sm">
                    Back
                  </button>
                  <button
                    onClick={handleCheckout}
                    disabled={loading}
                    className="btn-primary flex-1 py-4 text-base gap-3 disabled:opacity-60"
                  >
                    <ShoppingCart className="w-5 h-5" />
                    {loading ? "Redirecting…" : total === 0 ? "Complete Free Registration" : `Pay $${total.toFixed(2)} Securely`}
                  </button>
                </div>

                <p className="text-center text-ink-muted text-xs mt-4">
                  🔒 Secure payment powered by Stripe. You will be redirected to complete payment.
                </p>
                <p className="text-center text-xs mt-3 text-crimson font-medium">
                  All sales are final. No refunds except if HSP cancels or reschedules.
                </p>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
        </>
        )}
      </div>
    </section>
  );
}
