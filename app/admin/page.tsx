"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Download, RefreshCw, Lock, Users, Ticket, DollarSign, ArrowRight, Trash2, Plus, ChevronDown } from "lucide-react";

// A serverless timeout/crash returns the host's own plain-text error page
// instead of JSON (e.g. Vercel's "An error occurred with your deployment") —
// res.json() throws a confusing "Unexpected token" on that. Fall back to a
// readable message instead of letting that raw parse error surface.
async function parseJsonSafe(res: Response): Promise<{ error?: string; [key: string]: unknown }> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { error: res.ok ? "Unexpected response from the server." : `Request failed (${res.status}). The request may have timed out — try a smaller audience or try again.` };
  }
}

type Transfer = {
  id: string;
  name: string;
  fromWorkshop: string;
  fromSlot: string;
  toWorkshop: string;
  toSlot: string;
  note: string;
  addedAt: string;
};

const WORKSHOPS = [
  "Workshop 16 · Dec 13, 2026",
  "Workshop 15 · Nov 29, 2026",
  "Workshop 14 · Nov 22, 2026",
  "Workshop 13 · Nov 18, 2026",
  "Workshop 12 · Nov 8, 2026",
  "Workshop 11 · Oct 25, 2026",
  "Workshop 10 · Oct 21, 2026",
  "Workshop 9 · Oct 18, 2026",
  "Workshop 8 · Oct 14, 2026",
  "Workshop 7 · Oct 11, 2026",
  "Workshop 6 · Oct 4, 2026",
  "Workshop 5 · Sep 27, 2026",
  "Workshop 4 · Sep 13, 2026",
  "Workshop 3 · Sep 6, 2026",
  "Workshop 2 · Aug 30, 2026",
  "Workshop 1 · Aug 9, 2026",
];

const SLOTS_BY_WORKSHOP: Record<string, string[]> = {
  "Workshop 16 · Dec 13, 2026": ["10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM"],
  "Workshop 15 · Nov 29, 2026": ["9:00 AM", "10:00 AM", "11:00 AM", "11:00 AM (Advanced)"],
  "Workshop 14 · Nov 22, 2026": ["12:30 PM", "1:30 PM", "2:30 PM", "3:30 PM"],
  "Workshop 13 · Nov 18, 2026": ["6:30 PM", "7:30 PM"],
  "Workshop 12 · Nov 8, 2026": ["9:00 AM", "10:00 AM", "11:00 AM", "11:00 AM (Advanced)"],
  "Workshop 11 · Oct 25, 2026": ["10:30 AM", "11:30 AM", "12:30 PM", "1:30 PM"],
  "Workshop 10 · Oct 21, 2026": ["7:00 PM", "8:00 PM"],
  "Workshop 9 · Oct 18, 2026": ["11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM"],
  "Workshop 8 · Oct 14, 2026": ["6:30 PM", "7:30 PM"],
  "Workshop 7 · Oct 11, 2026": ["10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM"],
  "Workshop 6 · Oct 4, 2026": ["10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM", "1:00 PM (Beginner)"],
  "Workshop 5 · Sep 27, 2026": ["11:00 AM", "12:00 PM", "1:00 PM", "2:00 PM"],
  "Workshop 4 · Sep 13, 2026": ["10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM"],
  "Workshop 3 · Sep 6, 2026": ["1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"],
  "Workshop 2 · Aug 30, 2026": ["9:30 AM", "10:30 AM", "11:30 AM", "12:30 PM"],
  "Workshop 1 · Aug 9, 2026": ["1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"],
};

const WORKSHOP_TO_FILTER: Record<string, string> = {
  "Workshop 16 · Dec 13, 2026": "current",
  "Workshop 15 · Nov 29, 2026": "workshop15",
  "Workshop 14 · Nov 22, 2026": "workshop14",
  "Workshop 13 · Nov 18, 2026": "workshop13",
  "Workshop 12 · Nov 8, 2026": "workshop12",
  "Workshop 11 · Oct 25, 2026": "workshop11",
  "Workshop 10 · Oct 21, 2026": "workshop10",
  "Workshop 9 · Oct 18, 2026": "workshop9",
  "Workshop 8 · Oct 14, 2026": "workshop8",
  "Workshop 7 · Oct 11, 2026": "workshop7",
  "Workshop 6 · Oct 4, 2026": "workshop6",
  "Workshop 5 · Sep 27, 2026": "workshop5",
  "Workshop 4 · Sep 13, 2026": "workshop4",
  "Workshop 3 · Sep 6, 2026": "workshop3",
  "Workshop 2 · Aug 30, 2026": "workshop2",
  "Workshop 1 · Aug 9, 2026": "previous",
};

const FILTER_TO_WORKSHOP: Record<string, string> = {
  current: "Workshop 16 · Dec 13, 2026",
  workshop15: "Workshop 15 · Nov 29, 2026",
  workshop14: "Workshop 14 · Nov 22, 2026",
  workshop13: "Workshop 13 · Nov 18, 2026",
  workshop12: "Workshop 12 · Nov 8, 2026",
  workshop11: "Workshop 11 · Oct 25, 2026",
  workshop10: "Workshop 10 · Oct 21, 2026",
  workshop9: "Workshop 9 · Oct 18, 2026",
  workshop8: "Workshop 8 · Oct 14, 2026",
  workshop7: "Workshop 7 · Oct 11, 2026",
  workshop6: "Workshop 6 · Oct 4, 2026",
  workshop5: "Workshop 5 · Sep 27, 2026",
  workshop4: "Workshop 4 · Sep 13, 2026",
  workshop3: "Workshop 3 · Sep 6, 2026",
  workshop2: "Workshop 2 · Aug 30, 2026",
  previous: "Workshop 1 · Aug 9, 2026",
};

type Attendee = {
  date: string;
  name: string;
  email: string;
  phone: string;
  timeSlot: string;
  tickets: number;
  amountPaid: string;
  sessionId: string;
  attendance?: string;
  attendance2?: string;
  note?: string;
  note2?: string;
};

type Stats = {
  totalAttendees: number;
  totalTickets: number;
  totalRevenue: number;
};

const SLOT_TITLES_BY_WORKSHOP: Record<string, Record<string, string>> = {
  "Workshop 16 · Dec 13, 2026": {
    "10:00 AM": "Pre-Beginner",
    "11:00 AM": "Beginner",
    "12:00 PM": "Intermediate",
    "1:00 PM": "Advanced",
  },
  "Workshop 15 · Nov 29, 2026": {
    "9:00 AM": "Pre-Beginner",
    "10:00 AM": "Beginner",
    "11:00 AM": "Intermediate",
    "11:00 AM (Advanced)": "Advanced",
  },
  "Workshop 14 · Nov 22, 2026": {
    "12:30 PM": "Pre-Beginner",
    "1:30 PM": "Beginner",
    "2:30 PM": "Intermediate",
    "3:30 PM": "Advanced",
  },
  "Workshop 13 · Nov 18, 2026": {
    "6:30 PM": "Beginner",
    "7:30 PM": "Intermediate",
  },
  "Workshop 12 · Nov 8, 2026": {
    "9:00 AM": "Pre-Beginner",
    "10:00 AM": "Beginner",
    "11:00 AM": "Intermediate",
    "11:00 AM (Advanced)": "Advanced",
  },
  "Workshop 11 · Oct 25, 2026": {
    "10:30 AM": "Pre-Beginner",
    "11:30 AM": "Beginner",
    "12:30 PM": "Intermediate",
    "1:30 PM": "Advanced",
  },
  "Workshop 10 · Oct 21, 2026": {
    "7:00 PM": "Pre-Beginner",
    "8:00 PM": "Beginner",
  },
  "Workshop 9 · Oct 18, 2026": {
    "11:00 AM": "Pre-Beginner",
    "12:00 PM": "Beginner",
    "1:00 PM": "Intermediate",
    "2:00 PM": "Advanced",
  },
  "Workshop 8 · Oct 14, 2026": {
    "6:30 PM": "Pre-Beginner",
    "7:30 PM": "Beginner",
  },
  "Workshop 7 · Oct 11, 2026": {
    "10:00 AM": "Pre-Beginner",
    "11:00 AM": "Beginner",
    "12:00 PM": "Intermediate",
    "1:00 PM": "Advanced",
  },
  "Workshop 6 · Oct 4, 2026": {
    "10:00 AM": "Pre-Beginner",
    "11:00 AM": "Beginner",
    "12:00 PM": "Intermediate",
    "1:00 PM": "Advanced",
    "1:00 PM (Beginner)": "Beginner",
  },
  "Workshop 5 · Sep 27, 2026": {
    "11:00 AM": "Pre-Beginner",
    "12:00 PM": "Beginner",
    "1:00 PM": "Intermediate",
    "2:00 PM": "Advanced",
  },
  "Workshop 4 · Sep 13, 2026": {
    "10:00 AM": "Pre-Beginner",
    "11:00 AM": "Beginner",
    "12:00 PM": "Intermediate",
    "1:00 PM": "Advanced",
  },
  "Workshop 3 · Sep 6, 2026": {
    "1:00 PM": "Pre-Beginner",
    "2:00 PM": "Beginner",
    "3:00 PM": "Beginner",
    "4:00 PM": "Backwards Beginner",
  },
  "Workshop 1 · Aug 9, 2026": {
    "1:00 PM": "Beginner",
    "2:00 PM": "Beginner",
    "3:00 PM": "Beginner",
    "4:00 PM": "Beginner",
  },
};

const SLOT_ORDER = [
  "9:00 AM", "9:30 AM", "10:30 AM", "11:30 AM", "12:30 PM", "1:30 PM", "2:30 PM", "3:30 PM",
  "10:00 AM", "11:00 AM", "11:00 AM (Advanced)", "12:00 PM", "1:00 PM", "1:00 PM (Beginner)", "2:00 PM", "3:00 PM", "4:00 PM",
  "6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM",
];

const EVENT_FILTER_TABS = [
  { key: "current",    label: "Workshop 16 · Dec 13, 2026" },
  { key: "workshop15", label: "Workshop 15 · Nov 29, 2026" },
  { key: "workshop14", label: "Workshop 14 · Nov 22, 2026" },
  { key: "workshop13", label: "Workshop 13 · Nov 18, 2026" },
  { key: "workshop12", label: "Workshop 12 · Nov 8, 2026" },
  { key: "workshop11", label: "Workshop 11 · Oct 25, 2026" },
  { key: "workshop10", label: "Workshop 10 · Oct 21, 2026" },
  { key: "workshop9",  label: "Workshop 9 · Oct 18, 2026" },
  { key: "workshop8",  label: "Workshop 8 · Oct 14, 2026" },
  { key: "workshop7", label: "Workshop 7 · Oct 11, 2026" },
  { key: "workshop6", label: "Workshop 6 · Oct 4, 2026" },
  { key: "workshop5", label: "Workshop 5 · Sep 27, 2026" },
  { key: "workshop4", label: "Workshop 4 · Sep 13, 2026" },
  { key: "workshop3", label: "Workshop 3 · Sep 6, 2026" },
  { key: "workshop2", label: "Workshop 2 · Aug 30, 2026" },
  { key: "previous",  label: "Workshop 1 · Aug 9, 2026" },
] as const;

function getSlotTitle(workshop: string, timeSlot: string): string {
  const first = timeSlot.split("+")[0].trim();
  return SLOT_TITLES_BY_WORKSHOP[workshop]?.[first] || "—";
}

function slotSortKey(timeSlot: string): number {
  const first = timeSlot.split("+")[0].trim();
  const idx = SLOT_ORDER.indexOf(first);
  return idx === -1 ? 999 : idx;
}

function computeStats(attendees: Attendee[]): Stats {
  return {
    totalAttendees: attendees.length,
    totalTickets: attendees.reduce((s, a) => s + a.tickets, 0),
    totalRevenue: attendees.reduce((s, a) => s + parseFloat(a.amountPaid), 0),
  };
}

function exportCSV(attendees: Attendee[], workshop: string) {
  const headers = ["Date", "Name", "Email", "Phone", "Session", "Level", "Tickets", "Amount Paid", "Session ID"];
  const rows = attendees.map((a) => [
    new Date(a.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }),
    a.name,
    a.email,
    a.phone,
    a.timeSlot,
    getSlotTitle(workshop, a.timeSlot),
    a.tickets,
    `$${a.amountPaid}`,
    a.sessionId,
  ]);
  const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `hsp-registrations-${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [attendees, setAttendees] = useState<Attendee[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [authed, setAuthed] = useState(false);
  const [pickerDone, setPickerDone] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [eventFilter, setEventFilter] = useState<"current" | "workshop15" | "workshop14" | "workshop13" | "workshop12" | "workshop11" | "workshop10" | "workshop9" | "workshop8" | "workshop7" | "workshop6" | "workshop5" | "workshop4" | "workshop3" | "workshop2" | "previous">("current");
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [tf, setTf] = useState({ name: "", phone: "", fromWorkshop: WORKSHOPS[1], fromSlot: "9:00 AM", toWorkshop: WORKSHOPS[0], toSlot: "10:00 AM", note: "" });
  const [tfError, setTfError] = useState("");
  const [tfLoading, setTfLoading] = useState(false);
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [announceSubject, setAnnounceSubject] = useState("");
  const [announceMessage, setAnnounceMessage] = useState("");
  const [announceStatus, setAnnounceStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [workshopEmailSubject, setWorkshopEmailSubject] = useState("");
  const [workshopEmailMessage, setWorkshopEmailMessage] = useState("");
  const [workshopEmailStatus, setWorkshopEmailStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [workshopEmailResult, setWorkshopEmailResult] = useState("");
  const [workshopEmailErrors, setWorkshopEmailErrors] = useState<string[]>([]);
  const [workshopEmailTargets, setWorkshopEmailTargets] = useState("");
  const [workshopEmailForce, setWorkshopEmailForce] = useState(false);
  const [backfillEmails, setBackfillEmails] = useState("");
  const [backfillStatus, setBackfillStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [backfillResult, setBackfillResult] = useState("");
  const [removeEmail, setRemoveEmail] = useState("");
  const [removeStatus, setRemoveStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [removeResult, setRemoveResult] = useState("");
  const [announceError, setAnnounceError] = useState("");
  const [subscribers, setSubscribers] = useState<{ email: string; firstName: string; unsubscribed: boolean; createdAt: string; attended: boolean }[] | null>(null);
  const [subscribersStatus, setSubscribersStatus] = useState<"idle" | "loading" | "error">("idle");
  const [subscribersError, setSubscribersError] = useState("");
  const [subscriberSearch, setSubscriberSearch] = useState("");
  const [campaignSubject, setCampaignSubject] = useState("");
  const [campaignMessage, setCampaignMessage] = useState("");
  const [campaignSegments, setCampaignSegments] = useState<Record<"full_list" | "never_attended" | "past_customers" | "past_customers_excl_current", boolean>>({
    full_list: false,
    never_attended: false,
    past_customers: false,
    past_customers_excl_current: false,
  });
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [campaignPreview, setCampaignPreview] = useState<{ uniqueRecipients: number; breakdown: Record<string, number> } | null>(null);
  const [campaignPreviewStatus, setCampaignPreviewStatus] = useState<"idle" | "loading" | "error">("idle");
  const [campaignPreviewError, setCampaignPreviewError] = useState("");
  const [campaignSendStatus, setCampaignSendStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [campaignSendResult, setCampaignSendResult] = useState("");
  const attendanceRef = useRef<Record<string, string>>({});
  const notesRef = useRef<Record<string, string>>({});
  useEffect(() => { attendanceRef.current = attendance; }, [attendance]);
  useEffect(() => { notesRef.current = notes; }, [notes]);

  // Any change to the campaign's content or audience invalidates the last
  // recipient-count preview, so Send always reflects what's about to go out.
  useEffect(() => {
    setCampaignPreview(null);
  }, [campaignSubject, campaignMessage, campaignSegments]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("hsp_transfers");
      if (saved) setTransfers(JSON.parse(saved));
      // Transfer rows aren't tied to a real Stripe session, so their
      // attendance still lives in localStorage; real attendee attendance and
      // notes now come from Stripe metadata instead, via fetchData, so they
      // show the same on every device.
      const att = localStorage.getItem("hsp_attendance_transfers");
      if (att) setAttendance((prev) => ({ ...prev, ...JSON.parse(att) }));

      // Before attendance/notes moved to Stripe metadata, marks for past
      // workshops were saved under these two keys, browser-local only. Read
      // them back in so marks made on this device before the switch are
      // still visible; fetchData below migrates them into Stripe metadata
      // as each workshop's tab is viewed, so they stop being device-locked.
      const legacyAtt = localStorage.getItem("hsp_attendance");
      if (legacyAtt) setAttendance((prev) => ({ ...JSON.parse(legacyAtt), ...prev }));
      const legacyNotes = localStorage.getItem("hsp_notes");
      if (legacyNotes) setNotes((prev) => ({ ...JSON.parse(legacyNotes), ...prev }));
    } catch {}
  }, []);

  // sessionId + slotIndex persist to Stripe (shared across devices). Omit
  // them (as the Transfers table does) to fall back to a local-only save.
  const markAttendance = (key: string, value: string, sessionId?: string, slotIndex?: 1 | 2) => {
    setAttendance((prev) => ({ ...prev, [key]: value }));
    if (sessionId) {
      fetch(`/api/admin/attendance?password=${encodeURIComponent(password)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, slotIndex: slotIndex || 1, field: "attendance", value }),
      }).catch(() => {});
    } else {
      try {
        const raw = localStorage.getItem("hsp_attendance_transfers");
        const existing = raw ? JSON.parse(raw) : {};
        existing[key] = value;
        localStorage.setItem("hsp_attendance_transfers", JSON.stringify(existing));
      } catch {}
    }
  };

  // Updates local state on every keystroke; the actual save to Stripe fires
  // on blur (see commitNote) so we're not hitting the API on every letter.
  const saveNote = (key: string, value: string) => {
    setNotes((prev) => ({ ...prev, [key]: value }));
  };

  const commitNote = (sessionId: string, slotIndex: 1 | 2, value: string) => {
    fetch(`/api/admin/attendance?password=${encodeURIComponent(password)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, slotIndex, field: "note", value }),
    }).catch(() => {});
  };

  const saveTransfers = (list: Transfer[]) => {
    setTransfers(list);
    try { localStorage.setItem("hsp_transfers", JSON.stringify(list)); } catch {}
  };

  const addTransfer = async () => {
    if (!tf.name.trim() || !tf.phone.trim()) return;
    setTfError("");
    setTfLoading(true);
    try {
      // Fetch attendees from the source workshop and validate name + phone
      const sourceFilter = WORKSHOP_TO_FILTER[tf.fromWorkshop];
      const res = await fetch(`/api/admin/sessions?password=${encodeURIComponent(password)}&event=${sourceFilter}`);
      const data = await res.json();
      if (!res.ok) { setTfError("Could not verify registration. Try again."); return; }

      const nameMatch = (data.attendees as Attendee[]).find(
        (a) =>
          a.name.trim().toLowerCase() === tf.name.trim().toLowerCase() &&
          a.timeSlot.split("+").map((s) => s.trim()).includes(tf.fromSlot)
      );

      if (!nameMatch) {
        setTfError("No registration found with that name and session. Please check the spelling and try again.");
        return;
      }

      // Normalize phone: strip non-digits, strip leading 1 if 11-digit US number
      const normalizePhone = (p: string) => {
        const digits = p.replace(/\D/g, "");
        return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
      };
      const phoneEntered = normalizePhone(tf.phone);
      const phoneStored = normalizePhone(nameMatch.phone);
      if (phoneStored && phoneStored !== "NA" && phoneEntered !== phoneStored) {
        setTfError("Name and session matched but the phone number doesn't match what's on file. Please double-check the number.");
        return;
      }

      const match = nameMatch;

      const entry: Transfer = { ...tf, id: Date.now().toString(), addedAt: new Date().toISOString() };
      saveTransfers([entry, ...transfers]);
      setTf({ name: "", phone: "", fromWorkshop: WORKSHOPS[1], fromSlot: "9:00 AM", toWorkshop: WORKSHOPS[0], toSlot: "10:00 AM", note: "" });
      setShowTransferForm(false);
    } catch {
      setTfError("Something went wrong. Try again.");
    } finally {
      setTfLoading(false);
    }
  };

  const deleteTransfer = (id: string) => saveTransfers(transfers.filter((t) => t.id !== id));

  const fetchData = useCallback(async (pw: string, filter = "current") => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/sessions?password=${encodeURIComponent(pw)}&event=${filter}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load");
        setAuthed(false);
      } else {
        setAttendees(data.attendees);
        setAuthed(true);

        // Attendance/notes live on the Stripe session itself (not localStorage),
        // so every device sees the same values — pull them in from the fetch.
        const attUpdates: Record<string, string> = {};
        const noteUpdates: Record<string, string> = {};
        // Marks made before attendance/notes moved to Stripe are still sitting
        // in this browser's legacy localStorage (see the mount effect above).
        // Stripe has nothing for those keys yet, so push them up now that we
        // know each one's sessionId + slot position — a one-time migration
        // that runs per attendee the first time their workshop tab is viewed.
        const migrations: Promise<unknown>[] = [];
        const migrate = (sessionId: string, slotIndex: 1 | 2, field: "attendance" | "note", value: string) =>
          fetch(`/api/admin/attendance?password=${encodeURIComponent(pw)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId, slotIndex, field, value }),
          }).catch(() => {});

        for (const a of data.attendees as Attendee[]) {
          if (a.timeSlot.includes("+")) {
            const [s1, s2] = a.timeSlot.split("+").map((s) => s.trim());
            if (a.attendance) attUpdates[`${a.sessionId}-${s1}`] = a.attendance;
            else if (attendanceRef.current[`${a.sessionId}-${s1}`]) {
              const v = attendanceRef.current[`${a.sessionId}-${s1}`];
              attUpdates[`${a.sessionId}-${s1}`] = v;
              migrations.push(migrate(a.sessionId, 1, "attendance", v));
            }
            if (a.attendance2) attUpdates[`${a.sessionId}-${s2}`] = a.attendance2;
            else if (attendanceRef.current[`${a.sessionId}-${s2}`]) {
              const v = attendanceRef.current[`${a.sessionId}-${s2}`];
              attUpdates[`${a.sessionId}-${s2}`] = v;
              migrations.push(migrate(a.sessionId, 2, "attendance", v));
            }
            if (a.note) noteUpdates[`${a.sessionId}-${s1}`] = a.note;
            else if (notesRef.current[`${a.sessionId}-${s1}`]) {
              const v = notesRef.current[`${a.sessionId}-${s1}`];
              noteUpdates[`${a.sessionId}-${s1}`] = v;
              migrations.push(migrate(a.sessionId, 1, "note", v));
            }
            if (a.note2) noteUpdates[`${a.sessionId}-${s2}`] = a.note2;
            else if (notesRef.current[`${a.sessionId}-${s2}`]) {
              const v = notesRef.current[`${a.sessionId}-${s2}`];
              noteUpdates[`${a.sessionId}-${s2}`] = v;
              migrations.push(migrate(a.sessionId, 2, "note", v));
            }
          } else {
            const key = `${a.sessionId}-${a.timeSlot}`;
            if (a.attendance) attUpdates[key] = a.attendance;
            else if (attendanceRef.current[key]) {
              const v = attendanceRef.current[key];
              attUpdates[key] = v;
              migrations.push(migrate(a.sessionId, 1, "attendance", v));
            }
            if (a.note) noteUpdates[key] = a.note;
            else if (notesRef.current[key]) {
              const v = notesRef.current[key];
              noteUpdates[key] = v;
              migrations.push(migrate(a.sessionId, 1, "note", v));
            }
          }
        }
        setAttendance((prev) => ({ ...prev, ...attUpdates }));
        setNotes((prev) => ({ ...prev, ...noteUpdates }));
        if (migrations.length) Promise.all(migrations).catch(() => {});
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData(password, eventFilter);
  };

  const switchFilter = (filter: "current" | "workshop15" | "workshop14" | "workshop13" | "workshop12" | "workshop11" | "workshop10" | "workshop9" | "workshop8" | "workshop7" | "workshop6" | "workshop5" | "workshop4" | "workshop3" | "workshop2" | "previous") => {
    setEventFilter(filter);
    fetchData(password, filter);
  };

  const stats = attendees ? computeStats(attendees) : null;

  if (!authed) {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-full bg-charcoal flex items-center justify-center mx-auto mb-4">
              <Lock className="w-6 h-6 text-sand" />
            </div>
            <h1 className="font-display text-3xl text-charcoal">Admin</h1>
            <p className="text-ink-secondary text-sm mt-1">Houston Skate Project · Registrations</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
              className="form-input w-full"
              autoFocus
            />
            {error && <p className="text-crimson text-sm text-center">{error}</p>}
            <button
              type="submit"
              disabled={loading || !password}
              className="btn-primary w-full py-3 disabled:opacity-50"
            >
              {loading ? "Checking…" : "Sign In"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  if (!pickerDone) {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-sm">
          <div className="text-center mb-6">
            <h1 className="font-display text-3xl text-charcoal">Registrations</h1>
            <p className="text-ink-secondary text-sm mt-1">Houston Skate Project</p>
          </div>
          <button
            onClick={() => setPickerOpen((v) => !v)}
            className="btn-primary w-full py-3.5 flex items-center justify-center gap-2"
          >
            Select Workshop
            <ChevronDown className={`w-4 h-4 transition-transform ${pickerOpen ? "rotate-180" : ""}`} />
          </button>
          {pickerOpen && (
            <div className="mt-3 flex flex-col gap-2">
              {EVENT_FILTER_TABS.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => { switchFilter(key); setPickerDone(true); setPickerOpen(false); }}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 rounded-2xl border-2 border-charcoal/15 bg-white text-left hover:border-charcoal/40 transition-colors"
                >
                  <span className="font-semibold text-charcoal text-sm">{label}</span>
                  <ArrowRight className="w-4 h-4 text-ink-muted shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-cream px-4 py-10">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl text-charcoal">Registrations</h1>
            <p className="text-ink-secondary text-sm mt-0.5">Houston Skate Project</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setPickerDone(false)}
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-charcoal/20 text-charcoal text-sm hover:bg-charcoal/5 transition-colors"
            >
              Switch Workshop
            </button>
            <button
              onClick={() => fetchData(password, eventFilter)}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-charcoal/20 text-charcoal text-sm hover:bg-charcoal/5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            {attendees && attendees.length > 0 && (
              <button
                onClick={() => exportCSV(attendees, FILTER_TO_WORKSHOP[eventFilter])}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-charcoal text-white text-sm hover:bg-charcoal-soft transition-colors"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            )}
          </div>
        </div>

        {/* Event filter tabs */}
        <div className="flex gap-2 mb-8 flex-wrap">
          {EVENT_FILTER_TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => switchFilter(key)}
              className={`px-5 py-2 rounded-full text-sm font-semibold border-2 transition-all ${
                eventFilter === key
                  ? "bg-charcoal text-white border-charcoal"
                  : "bg-white text-ink-secondary border-charcoal/15 hover:border-charcoal/40"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: "Orders", value: stats.totalAttendees, icon: Users, color: "text-charcoal" },
              { label: "Tickets", value: stats.totalTickets, icon: Ticket, color: "text-charcoal" },
              { label: "Revenue", value: `$${stats.totalRevenue.toFixed(2)}`, icon: DollarSign, color: "text-crimson" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-cream-light border border-charcoal/10 rounded-2xl p-5">
                <Icon className={`w-5 h-5 ${color} mb-2 opacity-60`} />
                <p className={`font-bold text-2xl ${color}`}>{value}</p>
                <p className="text-ink-muted text-xs mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Table */}
        {attendees && attendees.length === 0 && (
          <div className="text-center py-20 text-ink-muted">No paid registrations yet.</div>
        )}

        {attendees && attendees.length > 0 && (
          <div className="bg-cream-light border border-charcoal/10 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-charcoal/10">
                    {["Name", "Email", "Phone", "Session", "Level", "Tickets", "Paid", "Attendance", "Notes"].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wider whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    // Expand bundle purchases into one row per slot
                    type Row = Attendee & { displaySlot: string; displayAmount: string; rowKey: string; slotIndex: 1 | 2 };
                    const expanded: Row[] = [];
                    for (const a of attendees) {
                      if (a.timeSlot.includes("+")) {
                        const [s1, s2] = a.timeSlot.split("+").map((s) => s.trim());
                        expanded.push({ ...a, displaySlot: s1, displayAmount: "25.00", rowKey: `${a.sessionId}-1`, slotIndex: 1 });
                        expanded.push({ ...a, displaySlot: s2, displayAmount: "25.00", rowKey: `${a.sessionId}-2`, slotIndex: 2 });
                      } else {
                        expanded.push({ ...a, displaySlot: a.timeSlot, displayAmount: a.amountPaid, rowKey: a.sessionId, slotIndex: 1 });
                      }
                    }
                    expanded.sort((a, b) => slotSortKey(a.displaySlot) - slotSortKey(b.displaySlot));

                    // Group by displaySlot
                    const groups: { slot: string; rows: Row[] }[] = [];
                    for (const r of expanded) {
                      const last = groups[groups.length - 1];
                      if (last && last.slot === r.displaySlot) { last.rows.push(r); }
                      else { groups.push({ slot: r.displaySlot, rows: [r] }); }
                    }

                    return groups.map(({ slot, rows }) => (
                      <>
                        <tr key={`group-${slot}`} className="bg-charcoal/[0.08] border-b border-t border-charcoal/15">
                          <td colSpan={9} className="px-4 py-2.5">
                            <span className="font-black text-charcoal text-sm">{slot}</span>
                            {getSlotTitle(FILTER_TO_WORKSHOP[eventFilter], slot) !== "—" && (
                              <span className="ml-2 text-sm font-bold text-charcoal/70">· {getSlotTitle(FILTER_TO_WORKSHOP[eventFilter], slot)}</span>
                            )}
                            <span className="ml-3 text-xs font-semibold text-ink-muted">({rows.reduce((s, r) => s + r.tickets, 0)} ticket{rows.reduce((s, r) => s + r.tickets, 0) !== 1 ? "s" : ""})</span>
                          </td>
                        </tr>
                        {rows.map((a) => {
                          const att = attendance[`${a.sessionId}-${a.displaySlot}`] || "";
                          return (
                            <tr key={a.rowKey} className="border-b border-charcoal/5 last:border-0">
                              <td className="px-4 py-3 font-medium text-charcoal whitespace-nowrap">{a.name}</td>
                              <td className="px-4 py-3 text-ink-secondary">{a.email}</td>
                              <td className="px-4 py-3 text-ink-secondary whitespace-nowrap">{a.phone}</td>
                              <td className="px-4 py-3 font-semibold text-charcoal whitespace-nowrap">{a.displaySlot}</td>
                              <td className="px-4 py-3 text-ink-secondary whitespace-nowrap">{getSlotTitle(FILTER_TO_WORKSHOP[eventFilter], a.displaySlot)}</td>
                              <td className="px-4 py-3 text-center font-semibold text-charcoal">{a.tickets}</td>
                              <td className="px-4 py-3 font-bold text-crimson whitespace-nowrap">${a.displayAmount}</td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <select
                                  value={att}
                                  onChange={(e) => markAttendance(`${a.sessionId}-${a.displaySlot}`, e.target.value, a.sessionId, a.slotIndex)}
                                  className={`text-xs rounded-full px-3 py-1.5 border font-semibold focus:outline-none cursor-pointer ${
                                    att === "signed-in"
                                      ? "bg-green-50 border-green-300 text-green-700"
                                      : att === "no-show"
                                      ? "bg-red-50 border-red-300 text-red-600"
                                      : att === "transfer"
                                      ? "bg-sand/20 border-sand text-sand-dark"
                                      : "bg-charcoal/5 border-charcoal/15 text-ink-muted"
                                  }`}
                                >
                                  <option value="">— Mark —</option>
                                  <option value="signed-in">Signed In</option>
                                  <option value="no-show">No Show</option>
                                  <option value="transfer">Transfer</option>
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <input
                                  type="text"
                                  value={notes[`${a.sessionId}-${a.displaySlot}`] || ""}
                                  onChange={(e) => saveNote(`${a.sessionId}-${a.displaySlot}`, e.target.value)}
                                  onBlur={(e) => commitNote(a.sessionId, a.slotIndex, e.target.value)}
                                  placeholder="Add note…"
                                  className="text-xs border border-charcoal/15 rounded-lg px-2 py-1.5 w-36 bg-white text-charcoal placeholder-ink-muted/50 focus:outline-none focus:border-crimson transition-colors"
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Transfers */}
        <div className="mt-12">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-xl text-charcoal">Transfers</h2>
              <p className="text-ink-muted text-xs mt-0.5">Manual ticket transfers, for record keeping only. Does not affect capacity</p>
            </div>
            <button
              onClick={() => setShowTransferForm(!showTransferForm)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-charcoal text-white text-sm hover:bg-charcoal-soft transition-colors"
            >
              <Plus className="w-4 h-4" />
              Log Transfer
            </button>
          </div>

          {showTransferForm && (
            <div className="bg-cream-light border border-charcoal/10 rounded-2xl p-5 mb-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                <div>
                  <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">Name</label>
                  <input className="form-input w-full" placeholder="Attendee name" value={tf.name} onChange={(e) => { setTf({ ...tf, name: e.target.value }); setTfError(""); }} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">Phone</label>
                  <input className="form-input w-full" placeholder="Attendee phone number" value={tf.phone} onChange={(e) => { setTf({ ...tf, phone: e.target.value }); setTfError(""); }} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">Note (optional)</label>
                  <input className="form-input w-full" placeholder="e.g. requested via email" value={tf.note} onChange={(e) => setTf({ ...tf, note: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">From</label>
                  <select className="form-input w-full mb-2" value={tf.fromWorkshop} onChange={(e) => { setTf({ ...tf, fromWorkshop: e.target.value, fromSlot: SLOTS_BY_WORKSHOP[e.target.value][0] }); setTfError(""); }}>
                    {WORKSHOPS.map((w) => <option key={w}>{w}</option>)}
                  </select>
                  <select className="form-input w-full" value={tf.fromSlot} onChange={(e) => setTf({ ...tf, fromSlot: e.target.value })}>
                    {(SLOTS_BY_WORKSHOP[tf.fromWorkshop] || []).map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">To</label>
                  <select className="form-input w-full mb-2" value={tf.toWorkshop} onChange={(e) => setTf({ ...tf, toWorkshop: e.target.value, toSlot: SLOTS_BY_WORKSHOP[e.target.value][0] })}>
                    {WORKSHOPS.map((w) => <option key={w}>{w}</option>)}
                  </select>
                  <select className="form-input w-full" value={tf.toSlot} onChange={(e) => setTf({ ...tf, toSlot: e.target.value })}>
                    {(SLOTS_BY_WORKSHOP[tf.toWorkshop] || []).map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              {tfError && <p className="text-crimson text-sm mb-3">{tfError}</p>}
              <div className="flex gap-2">
                <button onClick={addTransfer} disabled={!tf.name.trim() || !tf.phone.trim() || tfLoading} className="btn-primary px-6 py-2 disabled:opacity-50">
                  {tfLoading ? "Verifying…" : "Save Transfer"}
                </button>
                <button onClick={() => { setShowTransferForm(false); setTfError(""); }} className="px-6 py-2 rounded-full border border-charcoal/20 text-sm text-ink-secondary hover:bg-charcoal/5 transition-colors">Cancel</button>
              </div>
            </div>
          )}

          {(() => {
            const tabTransfers = transfers.filter((t) => t.toWorkshop === FILTER_TO_WORKSHOP[eventFilter]);
            return tabTransfers.length === 0 && !showTransferForm ? (
              <div className="text-center py-10 text-ink-muted text-sm border border-dashed border-charcoal/15 rounded-2xl">No transfers for this workshop.</div>
            ) : tabTransfers.length > 0 ? (
            <div className="bg-cream-light border border-charcoal/10 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-charcoal/10 bg-charcoal/5">
                      {["Name", "From", "", "To", "Note", "Logged", "Attendance"].map((h, i) => (
                        <th key={i} className="text-left px-4 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {transfers.filter((t) => t.toWorkshop === FILTER_TO_WORKSHOP[eventFilter]).map((t, i) => (
                      <tr key={t.id} className={`border-b border-charcoal/5 last:border-0 ${i % 2 === 0 ? "" : "bg-charcoal/[0.02]"}`}>
                        <td className="px-4 py-3 font-medium text-charcoal whitespace-nowrap">{t.name}</td>
                        <td className="px-4 py-3 text-ink-secondary whitespace-nowrap">
                          <div className="font-semibold text-charcoal">{t.fromSlot}</div>
                          <div className="text-xs text-ink-muted">{t.fromWorkshop}</div>
                        </td>
                        <td className="px-2 py-3 text-ink-muted"><ArrowRight className="w-4 h-4" /></td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-semibold text-charcoal">{t.toSlot}</div>
                          <div className="text-xs text-ink-muted">{t.toWorkshop}</div>
                        </td>
                        <td className="px-4 py-3 text-ink-muted text-xs">{t.note || "—"}</td>
                        <td className="px-4 py-3 text-ink-muted text-xs whitespace-nowrap">
                          {new Date(t.addedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {(() => {
                            const attKey = `transfer-${t.id}`;
                            const att = attendance[attKey] || "";
                            return (
                              <select
                                value={att}
                                onChange={(e) => markAttendance(attKey, e.target.value)}
                                className={`text-xs rounded-full px-3 py-1.5 border font-semibold focus:outline-none cursor-pointer ${
                                  att === "signed-in"
                                    ? "bg-green-50 border-green-300 text-green-700"
                                    : att === "no-show"
                                    ? "bg-red-50 border-red-300 text-red-600"
                                    : att === "transfer"
                                    ? "bg-sand/20 border-sand text-sand-dark"
                                    : "bg-charcoal/5 border-charcoal/15 text-ink-muted"
                                }`}
                              >
                                <option value="">— Mark —</option>
                                <option value="signed-in">Signed In</option>
                                <option value="no-show">No Show</option>
                                <option value="transfer">Transfer</option>
                              </select>
                            );
                          })()}
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => deleteTransfer(t.id)} className="text-ink-muted hover:text-crimson transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            ) : null;
          })()}
        </div>

        {/* Email this workshop's registrants */}
        <div className="mt-12">
          <div className="mb-4">
            <h2 className="font-display text-xl text-charcoal">Email This Workshop&apos;s Registrants</h2>
            <p className="text-ink-muted text-xs mt-0.5">Sends a one-time email directly to everyone who registered for the currently selected workshop tab. If you send again with the same subject line, anyone who already received it is automatically skipped. Only people who didn&apos;t get it (or failed) will be retried.</p>
          </div>
          <div className="bg-cream-light border border-charcoal/10 rounded-2xl p-5 space-y-3">
            <p className="text-sm text-ink-secondary">
              Sending to: <span className="font-semibold text-charcoal">{FILTER_TO_WORKSHOP[eventFilter]}</span> registrants
            </p>
            <div>
              <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">Subject Line</label>
              <input
                className="form-input w-full"
                placeholder="e.g. Registration is now open for September 13th!"
                value={workshopEmailSubject}
                onChange={(e) => { setWorkshopEmailSubject(e.target.value); setWorkshopEmailStatus("idle"); }}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">Message</label>
              <textarea
                rows={5}
                className="form-input w-full resize-none"
                placeholder="Write your email here. A 'Register Now' button linking to the site will be added automatically."
                value={workshopEmailMessage}
                onChange={(e) => { setWorkshopEmailMessage(e.target.value); setWorkshopEmailStatus("idle"); }}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">
                Only send to these emails (optional)
              </label>
              <textarea
                rows={2}
                className="form-input w-full resize-none"
                placeholder="Leave blank to send to everyone in this workshop. Or paste specific emails, separated by commas or new lines, to only send to those people."
                value={workshopEmailTargets}
                onChange={(e) => { setWorkshopEmailTargets(e.target.value); setWorkshopEmailStatus("idle"); }}
              />
            </div>
            {workshopEmailStatus === "success" && (
              <p className="text-green-700 text-sm font-semibold">{workshopEmailResult}</p>
            )}
            {workshopEmailStatus === "error" && (
              <p className="text-crimson text-sm">{workshopEmailResult}</p>
            )}
            {workshopEmailErrors.length > 0 && (
              <div className="bg-crimson/5 border border-crimson/20 rounded-xl p-3 max-h-40 overflow-y-auto">
                <p className="text-xs font-semibold text-crimson mb-1">Failed recipients:</p>
                {workshopEmailErrors.map((e, i) => (
                  <p key={i} className="text-xs text-ink-secondary">{e}</p>
                ))}
                <button
                  onClick={() => {
                    const failedEmails = workshopEmailErrors.map((e) => e.split(":")[0].trim());
                    setWorkshopEmailTargets(failedEmails.join(", "));
                  }}
                  className="text-xs font-semibold text-crimson underline mt-2"
                >
                  Fill "only send to" with these failed emails
                </button>
              </div>
            )}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={workshopEmailForce}
                onChange={(e) => setWorkshopEmailForce(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-xs text-ink-secondary">Resend to everyone anyway, even people who already got this exact subject line</span>
            </label>
            <div className="flex gap-2">
              <button
                disabled={!workshopEmailSubject.trim() || !workshopEmailMessage.trim() || workshopEmailStatus === "loading"}
                onClick={async () => {
                  setWorkshopEmailStatus("loading");
                  setWorkshopEmailResult("");
                  setWorkshopEmailErrors([]);
                  const targetList = workshopEmailTargets
                    .split(/[\n,]/)
                    .map((e) => e.trim())
                    .filter(Boolean);
                  try {
                    const res = await fetch(`/api/admin/email-workshop?password=${encodeURIComponent(password)}&event=${eventFilter}`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        subject: workshopEmailSubject.trim(),
                        message: workshopEmailMessage.trim(),
                        ...(targetList.length > 0 ? { emails: targetList } : {}),
                        ...(workshopEmailForce ? { force: true } : {}),
                      }),
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || "Failed");
                    const skippedText = data.skipped ? ` ${data.skipped} already received this and were skipped.` : "";
                    setWorkshopEmailResult(`Sent to ${data.sent} of ${data.total} registrants${data.failed ? ` (${data.failed} failed)` : ""}.${skippedText}`);
                    setWorkshopEmailErrors(data.errors || []);
                    setWorkshopEmailStatus("success");
                    setWorkshopEmailTargets("");
                  } catch (err: unknown) {
                    setWorkshopEmailResult(err instanceof Error ? err.message : "Something went wrong.");
                    setWorkshopEmailStatus("error");
                  }
                }}
                className="btn-primary px-6 py-2 disabled:opacity-50"
              >
                {workshopEmailStatus === "loading"
                  ? "Sending…"
                  : workshopEmailTargets.trim()
                  ? "Send to Listed Emails Only"
                  : `Send to ${FILTER_TO_WORKSHOP[eventFilter]} Registrants`}
              </button>
            </div>
          </div>
        </div>

        {/* Who's opted in to receive updates */}
        <div className="mt-12">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl text-charcoal">Email List Subscribers</h2>
              <p className="text-ink-muted text-xs mt-0.5">
                Everyone currently in your Resend audience, opted in to receive announcements and workshop emails.
              </p>
            </div>
            <button
              onClick={async () => {
                setSubscribersStatus("loading");
                setSubscribersError("");
                try {
                  const res = await fetch(`/api/admin/subscribers?password=${encodeURIComponent(password)}`);
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || "Failed");
                  setSubscribers(data.subscribers);
                  setSubscribersStatus("idle");
                } catch (err: unknown) {
                  setSubscribersError(err instanceof Error ? err.message : "Something went wrong.");
                  setSubscribersStatus("error");
                }
              }}
              disabled={subscribersStatus === "loading"}
              className="btn-secondary px-5 py-2 text-sm disabled:opacity-50 shrink-0"
            >
              {subscribersStatus === "loading" ? "Loading…" : subscribers ? "Refresh List" : "Load List"}
            </button>
          </div>
          <div className="bg-cream-light border border-charcoal/10 rounded-2xl p-5 space-y-3">
            {subscribersStatus === "error" && <p className="text-crimson text-sm">{subscribersError}</p>}
            {subscribers && (
              <>
                <div className="flex items-center justify-between gap-4">
                  <input
                    className="form-input w-full max-w-xs"
                    placeholder="Search by email…"
                    value={subscriberSearch}
                    onChange={(e) => setSubscriberSearch(e.target.value)}
                  />
                  <p className="text-ink-muted text-xs shrink-0">
                    {subscribers.filter((s) => !s.unsubscribed).length} subscribed
                    {subscribers.some((s) => s.unsubscribed) && ` · ${subscribers.filter((s) => s.unsubscribed).length} unsubscribed`}
                    {" "}· {subscribers.length} total
                  </p>
                </div>
                <div className="max-h-96 overflow-y-auto rounded-xl border border-charcoal/10">
                  <table className="w-full text-sm">
                    <thead className="bg-charcoal/5 sticky top-0">
                      <tr>
                        <th className="text-left px-4 py-2 font-semibold text-ink-muted text-xs uppercase tracking-wider">Email</th>
                        <th className="text-left px-4 py-2 font-semibold text-ink-muted text-xs uppercase tracking-wider">Name</th>
                        <th className="text-left px-4 py-2 font-semibold text-ink-muted text-xs uppercase tracking-wider">Status</th>
                        <th className="text-left px-4 py-2 font-semibold text-ink-muted text-xs uppercase tracking-wider">Attended?</th>
                        <th className="text-left px-4 py-2 font-semibold text-ink-muted text-xs uppercase tracking-wider">Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subscribers
                        .filter((s) => s.email.toLowerCase().includes(subscriberSearch.trim().toLowerCase()))
                        .map((s) => (
                          <tr key={s.email} className="border-t border-charcoal/10">
                            <td className="px-4 py-2 text-charcoal">{s.email}</td>
                            <td className="px-4 py-2 text-ink-secondary">{s.firstName || "—"}</td>
                            <td className="px-4 py-2">
                              {s.unsubscribed ? (
                                <span className="text-xs font-semibold text-crimson">Unsubscribed</span>
                              ) : (
                                <span className="text-xs font-semibold text-green-700">Subscribed</span>
                              )}
                            </td>
                            <td className="px-4 py-2 text-ink-muted text-xs">{s.attended ? "Yes" : "No"}</td>
                            <td className="px-4 py-2 text-ink-muted text-xs">
                              {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : "—"}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Send a campaign to one or more audience segments, deduped */}
        <div className="mt-12">
          <div className="mb-4">
            <h2 className="font-display text-xl text-charcoal">Send Campaign</h2>
            <p className="text-ink-muted text-xs mt-0.5">
              Pick one or more audiences below. Someone in more than one gets the email only once.
              Unsubscribed contacts are always excluded.
            </p>
          </div>
          <div className="bg-cream-light border border-charcoal/10 rounded-2xl p-5 space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              {(
                [
                  { key: "full_list" as const, label: "Full Subscriber List" },
                  { key: "never_attended" as const, label: "Never Attended a Workshop" },
                  { key: "past_customers" as const, label: "Past Workshop Customers" },
                  { key: "past_customers_excl_current" as const, label: "Past Customers (Excluding Current Workshop)" },
                ]
              ).map(({ key, label }) => (
                <label
                  key={key}
                  className={`flex items-center gap-2.5 rounded-xl border-2 px-4 py-3 cursor-pointer transition-colors ${
                    campaignSegments[key] ? "border-crimson bg-crimson/8" : "border-charcoal/10 bg-white"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={campaignSegments[key]}
                    onChange={(e) => setCampaignSegments((prev) => ({ ...prev, [key]: e.target.checked }))}
                    className="w-4 h-4 accent-crimson shrink-0"
                  />
                  <span className="text-sm font-medium text-charcoal">{label}</span>
                </label>
              ))}
            </div>

            <div>
              <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">Subject Line</label>
              <input
                className="form-input w-full"
                placeholder="e.g. New date just dropped, register now!"
                value={campaignSubject}
                onChange={(e) => setCampaignSubject(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">Message</label>
              <textarea
                rows={5}
                className="form-input w-full resize-none"
                placeholder="Write your campaign message…"
                value={campaignMessage}
                onChange={(e) => setCampaignMessage(e.target.value)}
              />
            </div>

            {campaignPreviewStatus === "error" && <p className="text-crimson text-sm">{campaignPreviewError}</p>}

            {campaignPreview && (
              <div className="bg-white border border-charcoal/10 rounded-xl px-4 py-3">
                <p className="text-charcoal text-sm font-semibold">
                  {campaignPreview.uniqueRecipients} unique recipient{campaignPreview.uniqueRecipients === 1 ? "" : "s"} will receive this email
                </p>
                <p className="text-ink-muted text-xs mt-1">
                  {Object.entries(campaignPreview.breakdown)
                    .filter(([, n]) => n > 0)
                    .map(([seg, n]) => `${n} in ${seg.replace(/_/g, " ")}`)
                    .join(" · ")}
                </p>
              </div>
            )}

            {campaignSendStatus === "success" && <p className="text-green-700 text-sm font-semibold">{campaignSendResult}</p>}
            {campaignSendStatus === "error" && <p className="text-crimson text-sm">{campaignSendResult}</p>}

            <div className="flex gap-3">
              <button
                disabled={
                  !campaignSubject.trim() ||
                  !campaignMessage.trim() ||
                  !Object.values(campaignSegments).some(Boolean) ||
                  campaignPreviewStatus === "loading"
                }
                onClick={async () => {
                  setCampaignPreviewStatus("loading");
                  setCampaignPreviewError("");
                  setCampaignSendStatus("idle");
                  try {
                    const selected = (Object.keys(campaignSegments) as (keyof typeof campaignSegments)[]).filter(
                      (k) => campaignSegments[k]
                    );
                    const res = await fetch(`/api/admin/send-campaign?password=${encodeURIComponent(password)}`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ segments: selected, dryRun: true }),
                    });
                    const data = await parseJsonSafe(res);
                    if (!res.ok) throw new Error(data.error || "Failed");
                    setCampaignPreview({ uniqueRecipients: data.uniqueRecipients as number, breakdown: data.breakdown as Record<string, number> });
                    setCampaignId(crypto.randomUUID());
                    setCampaignPreviewStatus("idle");
                  } catch (err: unknown) {
                    setCampaignPreviewError(err instanceof Error ? err.message : "Something went wrong.");
                    setCampaignPreviewStatus("error");
                  }
                }}
                className="btn-secondary px-6 py-2 disabled:opacity-50"
              >
                {campaignPreviewStatus === "loading" ? "Counting…" : "Preview Recipients"}
              </button>
              <button
                disabled={!campaignPreview || !campaignId || campaignSendStatus === "loading"}
                onClick={async () => {
                  if (!campaignId) return;
                  setCampaignSendStatus("loading");
                  setCampaignSendResult("");
                  try {
                    const selected = (Object.keys(campaignSegments) as (keyof typeof campaignSegments)[]).filter(
                      (k) => campaignSegments[k]
                    );
                    const res = await fetch(`/api/admin/send-campaign?password=${encodeURIComponent(password)}`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ segments: selected, subject: campaignSubject, message: campaignMessage, campaignId }),
                    });
                    const data = await parseJsonSafe(res);
                    if (!res.ok) throw new Error(data.error || "Failed");
                    setCampaignSendResult(
                      `Sent to ${data.sent} of ${data.total} unique recipients${data.failed ? ` (${data.failed} failed)` : ""}.`
                    );
                    setCampaignSendStatus("success");
                    setCampaignSubject("");
                    setCampaignMessage("");
                    setCampaignSegments({ full_list: false, never_attended: false, past_customers: false, past_customers_excl_current: false });
                    setCampaignPreview(null);
                    setCampaignId(null);
                  } catch (err: unknown) {
                    setCampaignSendResult(err instanceof Error ? err.message : "Something went wrong.");
                    setCampaignSendStatus("error");
                  }
                }}
                className="btn-primary px-6 py-2 disabled:opacity-50"
              >
                {campaignSendStatus === "loading"
                  ? "Sending…"
                  : campaignPreview
                  ? `Send to ${campaignPreview.uniqueRecipients}`
                  : "Preview First"}
              </button>
            </div>
          </div>
        </div>

        {/* Backfill subscribers who signed up before the bug fix */}
        <div className="mt-12">
          <div className="mb-4">
            <h2 className="font-display text-xl text-charcoal">Add People to the Email List</h2>
            <p className="text-ink-muted text-xs mt-0.5">
              Paste emails here to add them to your Resend audience. Useful for recovering people who signed up
              via "Stay in the Loop" before it was fixed — export the "You're on the list!" emails from Resend's
              Emails log and paste the addresses below.
            </p>
          </div>
          <div className="bg-cream-light border border-charcoal/10 rounded-2xl p-5 space-y-3">
            <textarea
              rows={4}
              className="form-input w-full resize-none"
              placeholder="Paste emails here, separated by commas or new lines"
              value={backfillEmails}
              onChange={(e) => { setBackfillEmails(e.target.value); setBackfillStatus("idle"); }}
            />
            {backfillStatus === "success" && (
              <p className="text-green-700 text-sm font-semibold">{backfillResult}</p>
            )}
            {backfillStatus === "error" && (
              <p className="text-crimson text-sm">{backfillResult}</p>
            )}
            <button
              disabled={!backfillEmails.trim() || backfillStatus === "loading"}
              onClick={async () => {
                setBackfillStatus("loading");
                setBackfillResult("");
                const emailList = backfillEmails
                  .split(/[\n,]/)
                  .map((e) => e.trim())
                  .filter(Boolean);
                try {
                  const res = await fetch(`/api/admin/backfill-subscribers?password=${encodeURIComponent(password)}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ emails: emailList }),
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || "Failed");
                  setBackfillResult(`Added ${data.added} of ${data.total} to the email list${data.failed ? ` (${data.failed} failed)` : ""}.`);
                  setBackfillStatus("success");
                  setBackfillEmails("");
                } catch (err: unknown) {
                  setBackfillResult(err instanceof Error ? err.message : "Something went wrong.");
                  setBackfillStatus("error");
                }
              }}
              className="btn-primary px-6 py-2 disabled:opacity-50"
            >
              {backfillStatus === "loading" ? "Adding…" : "Add to Email List"}
            </button>
          </div>
        </div>

        {/* Remove a subscriber who asked to be taken off the list */}
        <div className="mt-12">
          <div className="mb-4">
            <h2 className="font-display text-xl text-charcoal">Remove from the Email List</h2>
            <p className="text-ink-muted text-xs mt-0.5">
              Removes someone from the Resend audience so they stop receiving announcements and workshop emails.
            </p>
          </div>
          <div className="bg-cream-light border border-charcoal/10 rounded-2xl p-5 space-y-3">
            <input
              type="email"
              className="form-input w-full"
              placeholder="email@example.com"
              value={removeEmail}
              onChange={(e) => { setRemoveEmail(e.target.value); setRemoveStatus("idle"); }}
            />
            {removeStatus === "success" && (
              <p className="text-green-700 text-sm font-semibold">{removeResult}</p>
            )}
            {removeStatus === "error" && (
              <p className="text-crimson text-sm">{removeResult}</p>
            )}
            <button
              disabled={!removeEmail.trim() || removeStatus === "loading"}
              onClick={async () => {
                setRemoveStatus("loading");
                setRemoveResult("");
                try {
                  const res = await fetch(`/api/admin/remove-subscriber?password=${encodeURIComponent(password)}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: removeEmail.trim() }),
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || "Failed");
                  setRemoveResult(`Removed ${removeEmail.trim()} from the email list.`);
                  setRemoveStatus("success");
                  setRemoveEmail("");
                } catch (err: unknown) {
                  setRemoveResult(err instanceof Error ? err.message : "Something went wrong.");
                  setRemoveStatus("error");
                }
              }}
              className="btn-primary px-6 py-2 disabled:opacity-50"
            >
              {removeStatus === "loading" ? "Removing…" : "Remove from Email List"}
            </button>
          </div>
        </div>

        {/* Email Announcement */}
        <div className="mt-12">
          <div className="mb-4">
            <h2 className="font-display text-xl text-charcoal">Send Announcement</h2>
            <p className="text-ink-muted text-xs mt-0.5">Email everyone on the notify-me list when a new date drops</p>
          </div>
          <div className="bg-cream-light border border-charcoal/10 rounded-2xl p-5 space-y-3">
            <div>
              <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">Subject Line</label>
              <input
                className="form-input w-full"
                placeholder="e.g. New date just dropped, register now!"
                value={announceSubject}
                onChange={(e) => { setAnnounceSubject(e.target.value); setAnnounceStatus("idle"); }}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1 block">Message</label>
              <textarea
                rows={5}
                className="form-input w-full resize-none"
                placeholder="Write your announcement here. A 'Register Now' button linking to the site will be added automatically."
                value={announceMessage}
                onChange={(e) => { setAnnounceMessage(e.target.value); setAnnounceStatus("idle"); }}
              />
            </div>
            {announceStatus === "success" && (
              <p className="text-green-700 text-sm font-semibold">Announcement sent to all subscribers!</p>
            )}
            {announceStatus === "error" && (
              <p className="text-crimson text-sm">{announceError}</p>
            )}
            <button
              disabled={!announceSubject.trim() || !announceMessage.trim() || announceStatus === "loading"}
              onClick={async () => {
                setAnnounceStatus("loading");
                setAnnounceError("");
                try {
                  const res = await fetch(`/api/announce?password=${encodeURIComponent(password)}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ subject: announceSubject.trim(), message: announceMessage.trim() }),
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || "Failed");
                  setAnnounceStatus("success");
                  setAnnounceSubject("");
                  setAnnounceMessage("");
                } catch (err: unknown) {
                  setAnnounceError(err instanceof Error ? err.message : "Something went wrong.");
                  setAnnounceStatus("error");
                }
              }}
              className="btn-primary px-6 py-2 disabled:opacity-50"
            >
              {announceStatus === "loading" ? "Sending…" : "Send to All Subscribers"}
            </button>
          </div>
        </div>

        <p className="text-ink-muted text-xs text-center mt-8">
          Data pulled live from Stripe · {new Date().toLocaleString()}
        </p>
      </div>
    </main>
  );
}
