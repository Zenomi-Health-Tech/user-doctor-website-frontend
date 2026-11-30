// Shared helpers for the clinician website: API types, dates, names and score levels.
import { jwtDecode } from "jwt-decode";
import { getAuthCookies } from "@/utils/cookies";

/** Read the role straight from the cookie, so a clinician never mounts the teen screens while AuthContext loads. */
export function isDoctorToken(): boolean {
  try {
    const t = getAuthCookies()?.token;
    if (!t) return false;
    const d = jwtDecode<{ doctorId?: string; type?: string }>(t);
    return d.type === "DOCTOR" || !!d.doctorId;
  } catch {
    return false;
  }
}

// ---------- API shapes (only fields the backend returns) ----------
export interface DoctorProfile {
  id: string; name: string; email: string; countryCode: string | null; phoneNumber: string; gender: string;
  qualification: string; additionalQualifications: string[]; workLocation: string | null; specialization: string;
  medicalLicenseNumber: string; consultationFee: number | null; profilePicture: string | null; experience: number;
  photoUrl: string; licenseUrl: string; govtIdUrl: string; profileStatus: string; freeReferralsGenerated: number; createdAt: string;
}
export interface HomeAnalytics { totalReferredPatients: number; reportsGeneratedCount: number; appointmentsTodayCount: number; pendingAppointmentsCount: number }
export interface Appt {
  id: string; userId: string; preferredDate: string; preferredTime: string; status: string;
  user?: { id: string; name: string; profilePicture: string | null } | null;
}
export interface RefCode {
  id: string; referralCode: string; expiresAt: string | null; createdAt: string; isUsed: boolean;
  user: { id?: string; name?: string; email?: string; phone?: string; claimedAt?: string };
}
export interface Cycle {
  id: string; cycle: string; updatedAt: string; createdAt: string; testsCompleted: number;
  rawScores: Record<string, number>; normalizedScores: Record<string, number>;
  reportView: string | null; detailedReportView: string | null; shortReportReleased?: boolean;
}
export interface ReferredTeen {
  id: string; name: string; email: string; phone: string; dob: string | null; gender: string;
  claimedAt: string; referralCode: string; tests: Cycle[];
}
export interface TeenUser {
  id: string; name: string; email: string; phoneNumber: string; countryCode: string; gender: string; dob: string | null;
  createdAt: string; profilePicture: string | null; isCourseAssigned: boolean; tests: Cycle[];
}
export type Measure = "PHQ 9" | "GAD 7" | "Sleep" | "Nutrition" | "Emotional";
export const MEASURES: Measure[] = ["Sleep", "Nutrition", "PHQ 9", "GAD 7", "Emotional"];
export type Status = "needs_you" | "quiet" | "on_track";
export interface SummaryTeen {
  userId: string; name: string; joinedAt: string | null; rounds: number;
  phq9: { first: number | null; latest: number | null }; phq9Trend: (number | null)[];
  learn: { weeksDone: number; currentWeek: number | null; currentPct: number };
  mindfulnessMinutes: number; sleepAvgHours: number | null; lastActive: string | null; status: Status;
}
export interface Summary {
  teens: number;
  kpis: { activeThisWeek: number; activePct: number; roundsDone: number; inLearn: number; avgLearnWeek: number | null; mindfulnessMinutes: number; mindfulnessChange: number; avgSleepHours: number | null; sleepChange: number | null };
  rounds: { round: number; teens: number; averages: Partial<Record<Measure, number | null>> }[];
  needsYou: { reportsToRelease: number; phqHighThisWeek: number; quiet14Days: number; roundDueThisWeek: number; assessmentReady?: number };
  journey: { step: string; teens: number }[];
  teensList: SummaryTeen[];
}
export interface TeenRound { round: number; cycle: string; startedAt: string; completedAt: string; testsCompleted: number; released: boolean; raw: Partial<Record<Measure, number>>; wellbeing: Partial<Record<Measure, number>> }
export interface TeenDetailData {
  teen: { id: string; name: string; age: number | null; gender: string; joinedAt: string; lastActive: string | null; status: Status };
  rounds: TeenRound[];
  learn: { weeksDone: number; currentWeek: number | null; currentPct: number; lessonsDone: number; timeSec: number; avgScore: number | null };
  mindfulness: { sessions: number; minutes: number; perWeek: { week: string; minutes: number }[]; favourite: string | null };
  sleep: { logs: number; avgHours: number | null; avgEnergy: number | null; screensNights: number; caffeineNights: number; nights: { date: string; hours: number }[] };
  timeline: { kind: string; title: string; detail: string; at: string }[];
}
export type Stage = "Starting" | "Mid" | "Ending";
export interface StageRow { stage: Stage; status: "done" | "in_progress" | "ready" | "upcoming"; finishedAt?: string; availableFrom?: string; testsLeft?: number }
/** GET /doctors/user/next-round: the three assessments of the 8 week course (Starting, Mid at 4 weeks, Ending at 8 weeks). */
export type NextRound =
  | { state: "in_progress"; stage: Stage; testsLeft: number; stages: StageRow[] }
  | { state: "waiting"; stage: Stage; availableFrom: string; daysLeft: number; stages: StageRow[] }
  | { state: "ready"; stage: Stage; availableFrom: string; stages: StageRow[] }
  | { state: "done"; stages: StageRow[] };

// ---------- words and dates ----------
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const valid = (d: Date) => !isNaN(d.getTime());
/** Tue 25 Nov 2026 */
export const fmtDate = (s?: string | Date | null) => { if (!s) return ""; const d = new Date(s); return valid(d) ? `${DAY[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}` : ""; };
/** 25 Nov 2026 */
export const fmtDay = (s?: string | Date | null) => { if (!s) return ""; const d = new Date(s); return valid(d) ? `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}` : ""; };
/** 25 Nov */
export const fmtShort = (s?: string | Date | null) => { if (!s) return ""; const d = new Date(s); return valid(d) ? `${d.getDate()} ${MON[d.getMonth()]}` : ""; };
/** 10:30 am */
export const fmtTime = (s?: string | Date | null) => {
  if (!s) return ""; const d = new Date(s); if (!valid(d)) return "";
  const h = d.getHours(); const m = d.getMinutes();
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** today, yesterday, 3 days ago, 25 Nov */
export function ago(s?: string | null): string {
  if (!s) return "Not yet";
  const d = new Date(s); if (!valid(d)) return "";
  const now = new Date();
  if (sameDay(d, now)) return "Today";
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (sameDay(d, y)) return "Yesterday";
  const days = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (days < 30) return `${Math.max(days, 2)} days ago`;
  return fmtShort(d);
}
export function untilText(s: string): string {
  const mins = Math.round((new Date(s).getTime() - Date.now()) / 60000);
  if (mins <= 0) return "now";
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `in ${h} h${mins % 60 ? ` ${mins % 60} min` : ""}`;
  const days = Math.round(h / 24);
  return days === 1 ? "tomorrow" : `in ${days} days`;
}
export const ageFrom = (dob?: string | null) => { if (!dob) return null; const d = new Date(dob); if (!valid(d)) return null; return Math.floor((Date.now() - d.getTime()) / (365.25 * 86400000)); };
export const firstName = (n?: string | null) => (n || "").trim().split(/\s+/)[0] || "";
/** Maya Johnson -> Maya J */
export const shortName = (n?: string | null) => { const p = (n || "").trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}` : p[0] || "Teen"; };
export const initials = (n?: string | null) => { const p = (n || "").trim().split(/\s+/).filter(Boolean); return ((p[0]?.[0] || "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase() || "Z"; };
const COLS = ["#704180", "#E0475B", "#E8A317", "#4F7BE8", "#17A2A2", "#12A16B", "#C2416B", "#8B2D6C"];
export const colourFor = (id: string) => { let h = 0; for (const c of id || "x") h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLS[h % COLS.length]; };
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
/** Backend test names use a dash; visible copy never does. */
export const noDash = (s: string) => s.replace(/PHQ-9/gi, "PHQ 9").replace(/GAD-7/gi, "GAD 7").replace(/[–—]/g, ",");
export const plural = (n: number, one: string, many?: string) => `${n} ${n === 1 ? one : many || one + "s"}`;

export const STATUS: Record<Status, [string, string]> = { needs_you: ["Needs you", "no"], quiet: ["Quiet", "warn"], on_track: ["On track", "ok"] };

export const APPT_STATUS: Record<string, [string, string]> = {
  PENDING: ["Pending", "warn"], CONFIRMED: ["Confirmed", "ok"], RESCHEDULED: ["Asked to reschedule", "plum"],
  REJECTED: ["Declined", "grey"], COMPLETED: ["Completed", "ok"], CANCELLED: ["Cancelled", "grey"],
};

// ---------- check ins: icon, colour, max score and the report bands (AI-Q-A-Report test_config.py) ----------
type Band = [number, number, string, string];
export const CHECKS: Record<Measure, { label: string; emoji: string; tint: string; max: number; bands: Band[] }> = {
  Sleep: { label: "Sleep", emoji: "🌙", tint: "124,92,252", max: 40, bands: [[0, 8, "Minimal", "ok"], [9, 16, "Mild to moderate", "plum"], [17, 20, "High impact", "no"], [21, 40, "Significant", "no"]] },
  Nutrition: { label: "Nutrition", emoji: "🥗", tint: "45,159,131", max: 75, bands: [[0, 15, "Optimal", "ok"], [16, 30, "Fair", "plum"], [31, 45, "Mild imbalance", "warn"], [46, 60, "Moderate imbalance", "no"], [61, 75, "Severe imbalance", "no"]] },
  "PHQ 9": { label: "PHQ 9", emoji: "⛅", tint: "139,92,246", max: 27, bands: [[0, 4, "Minimal", "ok"], [5, 9, "Mild", "plum"], [10, 14, "Moderate", "warn"], [15, 19, "Moderately severe", "no"], [20, 27, "Severe", "no"]] },
  "GAD 7": { label: "GAD 7", emoji: "🧘", tint: "255,107,107", max: 21, bands: [[0, 4, "Minimal", "ok"], [5, 9, "Mild", "plum"], [10, 14, "Moderate", "warn"], [15, 21, "Severe", "no"]] },
  Emotional: { label: "Emotional fitness", emoji: "🌱", tint: "255,107,157", max: 70, bands: [[56, 70, "Good", "ok"], [41, 55, "Fair", "plum"], [21, 40, "Mild", "warn"], [11, 20, "Moderate", "no"], [0, 10, "Severe", "no"]] },
};
export function band(m: Measure, raw: number): [string, string] {
  const b = CHECKS[m].bands.find(([lo, hi]) => raw >= lo && raw <= hi);
  return b ? [b[2], b[3]] : ["", "grey"];
}
/** Map a cycle's rawScores key (Sleep, PHQ-9, Emotional Health ...) to a measure. */
export function measureOf(key: string): Measure | null {
  const s = key.toLowerCase();
  return s.includes("phq") ? "PHQ 9" : s.includes("gad") ? "GAD 7" : s.includes("sleep") ? "Sleep" : s.includes("nutrition") ? "Nutrition" : s.includes("emotion") ? "Emotional" : null;
}

export const errMsg = (e: unknown, fallback: string) => {
  const m = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
  // Backend messages can say patient or doctor; visible copy says teen and clinician.
  return m ? noDash(String(m)).replace(/\bDr\.?\s*/g, "").replace(/patient/gi, "teen").replace(/doctor/gi, "clinician").replace(/check-in/gi, "check in") : fallback;
};

export const SUPPORT_EMAIL = "support@zenomihealth.com";
// Counsel reviewed disclaimer, word for word (the one allowed use of the word patient).
export const DISC = "Zenomi Health is a technology platform. It does not provide medical advice, diagnosis or treatment, and nothing here creates a provider and patient relationship. For any clinical concern, please speak to a licensed professional.";
