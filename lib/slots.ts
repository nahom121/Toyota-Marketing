export type WorkshopDate = "October 18, 2026" | "October 21, 2026" | "October 25, 2026" | "November 8, 2026" | "November 18, 2026" | "November 22, 2026" | "November 29, 2026" | "December 13, 2026";

// Some slot keys carry a parenthetical suffix (e.g. "11:00 AM (Advanced)")
// so two different classes meeting at the same clock time can each have
// their own capacity. This strips that suffix for anything shown to a
// customer — the slot key itself (with the suffix) stays the source of
// truth for capacity/metadata.
export function displayTime(slot: string): string {
  return slot.replace(/\s*\([^)]*\)\s*$/, "");
}

type WorkshopDateConfig = {
  value: WorkshopDate;
  dayLabel: string;
  shortLabel: string;
  // The ZIP code for this workshop's venue, shown next to the date so
  // customers can gauge distance before registering. Every workshop needs
  // one — set it when adding a new date, even if the exact address only
  // gets emailed after registration.
  zip: string;
  // When set, this workshop only appears on the site / accepts new
  // bookings within this window. Both are checked against the current
  // time on every request, so nothing needs to be manually toggled at
  // the exact moment a workshop should open or close.
  visibleFrom?: number;
  visibleUntil?: number;
};

const ALL_WORKSHOP_DATES: WorkshopDateConfig[] = [
  {
    value: "October 18, 2026",
    dayLabel: "Sunday, October 18th",
    shortLabel: "Oct 18",
    zip: "77090",
    // Taken off the site once the last (2pm) session has started — all
    // four sessions run their course by 3:00 PM CDT.
    visibleUntil: new Date("2026-10-18T20:00:00Z").getTime(),
  },
  {
    value: "October 21, 2026",
    dayLabel: "Wednesday, October 21st",
    shortLabel: "Oct 21",
    zip: "77090",
    // Opened at 10:00 AM CDT on Oct 18; taken off the site once its last
    // (8pm) session has started — that class runs its course by 9:00 PM CDT.
    visibleFrom: new Date("2026-10-18T15:00:00Z").getTime(),
    visibleUntil: new Date("2026-10-22T02:00:00Z").getTime(),
  },
  {
    value: "October 25, 2026",
    dayLabel: "Sunday, October 25th",
    shortLabel: "Oct 25",
    zip: "77090",
    // Opened at 10:00 AM CDT on Oct 18; taken off the site once its last
    // (1:30pm) session has started — that class runs its course by 2:30 PM CDT.
    visibleFrom: new Date("2026-10-18T15:00:00Z").getTime(),
    visibleUntil: new Date("2026-10-25T19:30:00Z").getTime(),
  },
  {
    value: "November 8, 2026",
    dayLabel: "Sunday, November 8th",
    shortLabel: "Nov 8",
    zip: "77047",
    // Taken off the site once the last (11am) session has started — that
    // class runs its course by noon CST.
    visibleUntil: new Date("2026-11-08T18:00:00Z").getTime(),
  },
  {
    value: "November 18, 2026",
    dayLabel: "Wednesday, November 18th",
    shortLabel: "Nov 18",
    zip: "77090",
    // Taken off the site once the last (7:30pm) session has started — that
    // class runs its course by 8:30 PM CST.
    visibleUntil: new Date("2026-11-19T01:30:00Z").getTime(),
  },
  {
    value: "November 22, 2026",
    dayLabel: "Sunday, November 22nd",
    shortLabel: "Nov 22",
    zip: "77090",
    // Taken off the site once the last (3:30pm) session has started — that
    // class runs its course by 4:30 PM CST.
    visibleUntil: new Date("2026-11-22T21:30:00Z").getTime(),
  },
  {
    value: "November 29, 2026",
    dayLabel: "Sunday, November 29th",
    shortLabel: "Nov 29",
    zip: "77099",
    // Closed early, ahead of the workshop itself — all sessions are full.
    visibleUntil: new Date("2026-11-26T00:00:00Z").getTime(),
  },
  {
    value: "December 13, 2026",
    dayLabel: "Sunday, December 13th",
    shortLabel: "Dec 13",
    zip: "77090",
  },
];

export function getVisibleWorkshopDates(now: number = Date.now()): { value: WorkshopDate; dayLabel: string; shortLabel: string; zip: string }[] {
  return ALL_WORKSHOP_DATES.filter(
    (w) => (w.visibleFrom === undefined || now >= w.visibleFrom) && (w.visibleUntil === undefined || now < w.visibleUntil)
  );
}

export const SLOTS_BY_DATE: Record<WorkshopDate, string[]> = {
  "October 18, 2026": ["11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM"],
  "October 21, 2026": ["7:00 PM", "8:00 PM"],
  "October 25, 2026": ["10:30 AM", "11:30 AM", "12:30 PM", "1:30 PM"],
  // Intermediate and Advanced are two separate classes that both meet at
  // 11:00 AM — "11:00 AM (Advanced)" is an internal-only key so they can
  // have their own capacity; displayTime() strips the suffix for customers.
  "November 8, 2026": ["9:00 AM", "10:00 AM", "11:00 AM", "11:00 AM (Advanced)"],
  "November 18, 2026": ["6:30 PM", "7:30 PM"],
  "November 22, 2026": ["12:30 PM", "1:30 PM", "2:30 PM", "3:30 PM"],
  "November 29, 2026": ["9:00 AM", "10:00 AM", "11:00 AM", "11:00 AM (Advanced)"],
  "December 13, 2026": ["10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM"],
};

export const SLOT_CAPACITY = 30;

export const SLOT_CAPACITIES_BY_DATE: Record<WorkshopDate, Record<string, number>> = {
  "October 18, 2026": { "11:00 AM": 30, "12:00 PM": 30, "1:00 PM": 30, "2:00 PM": 30 },
  "October 21, 2026": { "7:00 PM": 30, "8:00 PM": 30 },
  "October 25, 2026": { "10:30 AM": 30, "11:30 AM": 30, "12:30 PM": 30, "1:30 PM": 30 },
  "November 8, 2026": { "9:00 AM": 30, "10:00 AM": 31, "11:00 AM": 15, "11:00 AM (Advanced)": 15 },
  "November 18, 2026": { "6:30 PM": 30, "7:30 PM": 30 },
  "November 22, 2026": { "12:30 PM": 30, "1:30 PM": 30, "2:30 PM": 30, "3:30 PM": 30 },
  "November 29, 2026": { "9:00 AM": 30, "10:00 AM": 30, "11:00 AM": 30, "11:00 AM (Advanced)": 30 },
  "December 13, 2026": { "10:00 AM": 30, "11:00 AM": 30, "12:00 PM": 30, "1:00 PM": 30 },
};

const PRE_BEGINNER = {
  title: "Pre-Beginner",
  bullets: [
    "Have never skated before",
    "Cannot skate across the floor on your own",
    "Need to hold the wall or another person to skate or keep your balance",
  ],
};
const BEGINNER = {
  title: "Beginner",
  bullets: [
    "Can skate across the floor without holding the wall or another person",
    "Can pick up both feet while skating instead of walking/shuffling",
    "Can glide forward and keep your balance without assistance",
  ],
};
const INTERMEDIATE = {
  title: "Intermediate",
  bullets: [
    "Can comfortably make forward scissors/bubbles (circles with your feet) while moving",
    "Can glide on one foot for at least 5 seconds without putting your foot down",
    "Can comfortably complete at least one backward scissor/bubble on your own",
  ],
};
const ADVANCED = {
  title: "Advanced",
  bullets: [
    "Can comfortably skate backward across the floor using backward scissors/bubbles without falling",
    "Can squat all the way down into a cannonball while rolling and maintain your balance",
    "Can cross one foot over the other while skating forward around a circle without losing your balance",
  ],
};
export const SLOT_LEVELS_BY_DATE: Record<WorkshopDate, Record<string, { title: string; bullets: string[] }>> = {
  "October 18, 2026": {
    "11:00 AM": PRE_BEGINNER,
    "12:00 PM": BEGINNER,
    "1:00 PM": INTERMEDIATE,
    "2:00 PM": ADVANCED,
  },
  "October 21, 2026": {
    "7:00 PM": PRE_BEGINNER,
    "8:00 PM": BEGINNER,
  },
  "October 25, 2026": {
    "10:30 AM": PRE_BEGINNER,
    "11:30 AM": BEGINNER,
    "12:30 PM": INTERMEDIATE,
    "1:30 PM": ADVANCED,
  },
  "November 8, 2026": {
    "9:00 AM": PRE_BEGINNER,
    "10:00 AM": BEGINNER,
    "11:00 AM": INTERMEDIATE,
    "11:00 AM (Advanced)": ADVANCED,
  },
  "November 18, 2026": {
    "6:30 PM": BEGINNER,
    "7:30 PM": INTERMEDIATE,
  },
  "November 22, 2026": {
    "12:30 PM": PRE_BEGINNER,
    "1:30 PM": BEGINNER,
    "2:30 PM": INTERMEDIATE,
    "3:30 PM": ADVANCED,
  },
  "November 29, 2026": {
    "9:00 AM": PRE_BEGINNER,
    "10:00 AM": BEGINNER,
    "11:00 AM": INTERMEDIATE,
    "11:00 AM (Advanced)": ADVANCED,
  },
  "December 13, 2026": {
    "10:00 AM": PRE_BEGINNER,
    "11:00 AM": BEGINNER,
    "12:00 PM": INTERMEDIATE,
    "1:00 PM": ADVANCED,
  },
};

// Slot start times in UTC ms. Houston is CDT (UTC-5) through Nov 1, 2026,
// then CST (UTC-6) afterward. Used server-side to close registration the
// moment a class starts.
export const SLOT_START_UTC_MS_BY_DATE: Record<WorkshopDate, Record<string, number>> = {
  "October 18, 2026": {
    "11:00 AM": new Date("2026-10-18T16:00:00Z").getTime(),
    "12:00 PM": new Date("2026-10-18T17:00:00Z").getTime(),
    "1:00 PM": new Date("2026-10-18T18:00:00Z").getTime(),
    "2:00 PM": new Date("2026-10-18T19:00:00Z").getTime(),
  },
  "October 21, 2026": {
    "7:00 PM": new Date("2026-10-22T00:00:00Z").getTime(),
    "8:00 PM": new Date("2026-10-22T01:00:00Z").getTime(),
  },
  "October 25, 2026": {
    "10:30 AM": new Date("2026-10-25T15:30:00Z").getTime(),
    "11:30 AM": new Date("2026-10-25T16:30:00Z").getTime(),
    "12:30 PM": new Date("2026-10-25T17:30:00Z").getTime(),
    "1:30 PM": new Date("2026-10-25T18:30:00Z").getTime(),
  },
  "November 8, 2026": {
    "9:00 AM": new Date("2026-11-08T15:00:00Z").getTime(),
    "10:00 AM": new Date("2026-11-08T16:00:00Z").getTime(),
    "11:00 AM": new Date("2026-11-08T17:00:00Z").getTime(),
    "11:00 AM (Advanced)": new Date("2026-11-08T17:00:00Z").getTime(),
  },
  "November 18, 2026": {
    "6:30 PM": new Date("2026-11-19T00:30:00Z").getTime(),
    "7:30 PM": new Date("2026-11-19T01:30:00Z").getTime(),
  },
  "November 22, 2026": {
    "12:30 PM": new Date("2026-11-22T18:30:00Z").getTime(),
    "1:30 PM": new Date("2026-11-22T19:30:00Z").getTime(),
    "2:30 PM": new Date("2026-11-22T20:30:00Z").getTime(),
    "3:30 PM": new Date("2026-11-22T21:30:00Z").getTime(),
  },
  "November 29, 2026": {
    "9:00 AM": new Date("2026-11-29T15:00:00Z").getTime(),
    "10:00 AM": new Date("2026-11-29T16:00:00Z").getTime(),
    "11:00 AM": new Date("2026-11-29T17:00:00Z").getTime(),
    "11:00 AM (Advanced)": new Date("2026-11-29T17:00:00Z").getTime(),
  },
  "December 13, 2026": {
    "10:00 AM": new Date("2026-12-13T16:00:00Z").getTime(),
    "11:00 AM": new Date("2026-12-13T17:00:00Z").getTime(),
    "12:00 PM": new Date("2026-12-13T18:00:00Z").getTime(),
    "1:00 PM": new Date("2026-12-13T19:00:00Z").getTime(),
  },
};

// SKATEHSP: 15% off, valid for either the Oct 21 or Oct 25 workshop (any
// session), good through 11:59 PM CDT on Oct 18 — the day it was announced.
// THANKS5: $5 off a $25 ticket (20%), valid for the Nov 29 workshop, good
// through 11:59 PM CST on Nov 27, 2026.
// ROLLBACK5: $5 off a $25 ticket (20%), valid for the Dec 13 workshop, good
// through 11:59 PM CST on Friday, Dec 11, 2026.
// PREBEGFREE: 100% off, single use, valid only for the Dec 13 10:00 AM
// Pre-Beginner session — still goes through normal capacity, so it just
// claims one spot in that session rather than adding an extra one.
export const DISCOUNT_CODES: Record<string, { percentOff: number; validDates: WorkshopDate[]; validSlots?: string[]; expiresAt: number; singleUse?: boolean }> = {
  SKATEHSP: {
    percentOff: 15,
    validDates: ["October 21, 2026", "October 25, 2026"],
    expiresAt: new Date("2026-10-19T04:59:00Z").getTime(),
  },
  THANKS5: {
    percentOff: 20,
    validDates: ["November 29, 2026"],
    expiresAt: new Date("2026-11-28T05:59:00Z").getTime(),
  },
  ROLLBACK5: {
    percentOff: 20,
    validDates: ["December 13, 2026"],
    expiresAt: new Date("2026-12-12T05:59:00Z").getTime(),
  },
  PREBEGFREE: {
    percentOff: 100,
    validDates: ["December 13, 2026"],
    validSlots: ["10:00 AM"],
    expiresAt: new Date("2026-12-13T16:00:00Z").getTime(),
    singleUse: true,
  },
};

// The venue address shown in confirmation emails, keyed by workshop date —
// most workshops share the main floor, but a workshop at a different
// location overrides it here.
export const VENUE_ADDRESS_BY_DATE: Partial<Record<WorkshopDate, string>> = {
  "November 29, 2026": "Park 8 Center / P8 Sportsplex, 8800 West Sam Houston Pkwy South, Suite 107, Houston, Texas 77099",
};
export const DEFAULT_VENUE_ADDRESS = "221 Barren Springs Dr, Ste 15, Houston, TX 77090";

export const FORCE_SOLD_OUT = false;

// Coarse bound only, for limiting how much Stripe data gets pulled — exact
// classification of a sale is by matching metadata.date, not this cutoff.
export const ACTIVE_WORKSHOPS_START = new Date("2026-11-04T00:00:00Z").getTime() / 1000;
