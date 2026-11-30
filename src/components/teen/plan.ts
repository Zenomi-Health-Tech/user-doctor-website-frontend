// Teen plan API (TEEN_PLAN_API.md, base /api/v1/users/plan). The website only shows what these return;
// it never picks content itself.
import api from "@/utils/api";

export type Stage = "Starting" | "Mid" | "Ending";
export type Area = "Sleep" | "Food" | "Mood" | "Worry" | "Feelings";
export type StepKind = "video" | "lesson" | "mindfulness" | "sleep_meditation" | "sleep_story";

export interface RoundStage { stage: Stage; status: "done" | "in_progress" | "waiting" | "ready" | "locked"; completedAt: string | null }
export interface Round {
  stage: Stage; status: "in_progress" | "waiting" | "ready" | "done";
  testsDone: number; testsTotal: number; availableFrom: string | null; daysLeft: number; stages: RoundStage[];
}
export interface Topic { key: string; name: string }
export interface FocusArea {
  area: Area; level: number; concernPct: number; topics: Topic[];
  change: { since: Stage; direction: "better" | "same" | "worse"; points: number } | null;
  why?: string[] | string;
}
export interface Plan { basedOn: Stage; roundCompletedAt: string; keepGoing: boolean; focusAreas: FocusArea[]; updated: boolean }
export interface Step {
  index: number; kind: StepKind; itemKey: string; title: string; subtitle: string; durationSec: number | null;
  mediaUrl: string | null; openUrl: string | null; done: boolean;
}
export interface Reset {
  id: string; area: Area; topic: Topic; title: string; reason: string; minutes: number;
  status: "not_started" | "in_progress" | "done"; availableAgainAt: string | null; steps: Step[];
  upNext: { area: Area; topicName: string } | null;
}
export interface Streak { days: number; doneToday: boolean; week: { date: string; done: boolean }[] }
export interface Home {
  round: Round; plan: Plan | null; today: Reset | null; streak: Streak;
  kit: { filled: number; total: number; complete: boolean }; saved: { count: number };
}
export interface KitItem { itemKey: string; title: string; durationSec: number | null; mediaUrl: string | null; suggested?: boolean }
export interface FeelingPlan { feeling: string; notice: string; doFirst: string; reachOut: string }
export interface KitPart { part: 1 | 2 | 3; kind: "sleep_story" | "mindfulness_move" | "big_feeling_plan"; label: string; item: KitItem | null; plan?: FeelingPlan | null }
export interface Kit { complete: boolean; parts: KitPart[] }
export interface SavedItem { itemKey: string; kind: string; title: string; subtitle?: string; durationSec?: number | null; mediaUrl?: string | null; openUrl?: string | null; savedAt: string }
export interface RoundScores { stage: Stage; completedAt: string; areas: { area: string; wellbeing: number; band: string }[] }
export interface MyPlan { plan: Plan | null; rounds: RoundScores[] }
export interface Stats { rounds: RoundScores[]; thisWeek: { resets: number; mindfulnessMinutes: number; sleepLogs: number } }
export type Rating = "not_really" | "a_little" | "a_lot";

const B = "/users/plan";
// Days (streak, today's reset) are worked out in the teen's own time zone.
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } };
const H = () => ({ headers: { "X-Timezone": tz() } });
const d = <T,>(p: Promise<{ data: unknown }>) => p.then((r) => {
  const x = r.data as { data?: T } & T;
  return (x && typeof x === "object" && "data" in x && x.data !== undefined ? x.data : x) as T;
});

export const planApi = {
  home: () => d<Home>(api.get(`${B}/home`, H())),
  step: (id: string, index: number, durationSec: number) => d<Reset>(api.post(`${B}/reset/${encodeURIComponent(id)}/step`, { index, durationSec }, H())),
  finish: (id: string) => d<{ today: Reset; streak: Streak }>(api.post(`${B}/reset/${encodeURIComponent(id)}/finish`, {}, H())),
  feedback: (itemKey: string, rating: Rating, resetId?: string) => d<{ ok: boolean }>(api.post(`${B}/feedback`, { itemKey, rating, resetId }, H())),
  kit: () => d<Kit>(api.get(`${B}/kit`, H())),
  setKitItem: (part: 1 | 2, itemKey: string) => d<Kit>(api.put(`${B}/kit/${part}`, { itemKey }, H())),
  setKitPlan: (plan: FeelingPlan) => d<Kit>(api.put(`${B}/kit/3`, { plan }, H())),
  clearKit: (part: number) => d<Kit>(api.delete(`${B}/kit/${part}`, H())),
  saved: () => d<{ items: SavedItem[] }>(api.get(`${B}/saved`, H())),
  save: (itemKey: string, kind: string, title: string) => d<{ count: number }>(api.post(`${B}/saved`, { itemKey, kind, title }, H())),
  unsave: (itemKey: string) => d<{ count: number }>(api.delete(`${B}/saved/${encodeURIComponent(itemKey)}`, H())),
  myPlan: () => d<MyPlan>(api.get(`${B}/my-plan`, H())),
  stats: () => d<Stats>(api.get(`${B}/stats`, H())),
};

/* ---------- shared look data ---------- */

// The five check ins, in the app's emoji + tint. Matched on the test name from /users/test-status.
export const CHECKINS = [
  { key: "SLEEP", name: "Sleep", short: "Sleep", emoji: "🌙", tint: "124,92,252", line: "This quick test helps us understand how restful your nights are." },
  { key: "NUTRITION", name: "Nutrition", short: "Nutrition", emoji: "🥗", tint: "45,159,131", line: "This is a brief test to check your eating habits." },
  { key: "PHQ", name: "PHQ-9", short: "PHQ-9", emoji: "⛅", tint: "139,92,246", line: "A short check in on your mood lately." },
  { key: "GAD", name: "GAD-7", short: "GAD-7", emoji: "🧘", tint: "255,107,107", line: "A short check in on worry and stress." },
  { key: "EMOTIONAL", name: "Emotional Fitness", short: "Emotional", emoji: "🌱", tint: "255,107,157", line: "How you handle stress and big feelings." },
];
export const checkinFor = (testName = "") => CHECKINS.find((c) => testName.toUpperCase().includes(c.key)) || { key: "", name: testName, short: testName, emoji: "✨", tint: "124,92,252", line: "" };

export const AREA: Record<string, { emoji: string; tint: string; label: string }> = {
  Sleep: { emoji: "🌙", tint: "124,92,252", label: "Sleep" },
  Food: { emoji: "🥗", tint: "45,159,131", label: "Food" },
  Mood: { emoji: "⛅", tint: "139,92,246", label: "Mood" },
  Worry: { emoji: "🧘", tint: "255,107,107", label: "Worry" },
  Feelings: { emoji: "🌱", tint: "255,107,157", label: "Feelings" },
};
export const areaOf = (a?: string) => AREA[a || ""] || { emoji: "✨", tint: "124,92,252", label: a || "" };

const isVideoUrl = (u?: string | null) => !!u && /\.(mp4|mov|webm|m3u8)(\?|$)/i.test(u);
export function stepLook(s: Pick<Step, "kind" | "mediaUrl">) {
  switch (s.kind) {
    case "video": return { emoji: "🎭", tint: "255,107,157", label: "Scenario", player: "video" as const };
    case "lesson": return { emoji: "💡", tint: "248,174,14", label: "Lesson", player: "lesson" as const };
    case "sleep_story": return { emoji: "📖", tint: "124,92,252", label: "Story", player: "audio" as const };
    case "sleep_meditation": return { emoji: "🎧", tint: "124,92,252", label: "Sound", player: "audio" as const };
    default: return isVideoUrl(s.mediaUrl)
      ? { emoji: "🧘", tint: "255,107,107", label: "Yoga", player: "video" as const }
      : { emoji: "🌬️", tint: "47,143,179", label: "Breathe", player: "audio" as const };
  }
}

export const STAGE_LABEL: Record<Stage, string> = { Starting: "Start", Mid: "Midpoint", Ending: "Finish" };
export const STAGE_NO: Record<Stage, number> = { Starting: 1, Mid: 2, Ending: 3 };

export const mins = (sec?: number | null) => (sec ? (sec < 60 ? `${Math.round(sec)} sec` : `${Math.round(sec / 60)} min`) : "");
export const shortDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
export const tileBg = (tint: string) => `radial-gradient(circle at 50% 45%,rgba(${tint},0.75) 0,rgba(${tint},0.25) 42%,rgba(${tint},0.12) 70%)`;
export const errText = (e: unknown, f: string) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || f;

// Lessons come back with durationSec null: count them as about 5 minutes.
export const stepSec = (s: { kind: string; durationSec: number | null }) => s.durationSec ?? (s.kind === "lesson" ? 300 : 0);
