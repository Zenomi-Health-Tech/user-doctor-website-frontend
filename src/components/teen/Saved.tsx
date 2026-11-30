// Saved (review section 13): one list, filter chips by type, In kit or + Kit on each row.
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ms, PageTop } from "./parts";
import MediaSheet, { Playable } from "./media";
import { Kit, SavedItem, errText, mins, planApi, stepLook, StepKind } from "./plan";
import "./teen.css";

const lookOf = (s: SavedItem) => {
  if (s.kind === "sleep_story") return { ...stepLook({ kind: "sleep_story", mediaUrl: null }), emoji: "🌙", label: "Sleep story" };
  if (s.kind === "sleep_meditation") return { ...stepLook({ kind: "sleep_meditation", mediaUrl: null }), label: "Soundscape" };
  return stepLook({ kind: (s.kind as StepKind) || "mindfulness", mediaUrl: s.mediaUrl || null });
};
const CHIPS = ["All", "Sleep stories", "Breathing", "Yoga", "Scenarios", "Sounds", "Lessons"];
const inChip = (chip: string, s: SavedItem) => {
  const l = lookOf(s).label;
  return chip === "All" || (chip === "Sleep stories" && l === "Sleep story") || (chip === "Breathing" && l === "Breathe") ||
    (chip === "Yoga" && l === "Yoga") || (chip === "Scenarios" && l === "Scenario") || (chip === "Sounds" && (l === "Sound" || l === "Soundscape")) || (chip === "Lessons" && l === "Lesson");
};
// Which kit part a saved item can go into (1 sleep story, 2 calm move), or none.
const partFor = (s: SavedItem): 1 | 2 | null => (s.kind === "sleep_story" || s.kind === "sleep_meditation" ? 1 : s.kind === "mindfulness" ? 2 : null);

export default function Saved() {
  const navigate = useNavigate();
  const [items, setItems] = useState<SavedItem[] | null>(null);
  const [kit, setKit] = useState<Kit | null>(null);
  const [chip, setChip] = useState("All");
  const [err, setErr] = useState("");
  const [playing, setPlaying] = useState<Playable | null>(null);

  useEffect(() => {
    planApi.saved().then((s) => setItems(s.items || [])).catch((e) => { setItems([]); setErr(errText(e, "We could not load your saved list.")); });
    planApi.kit().then(setKit).catch(() => {});
  }, []);

  const inKit = new Set((kit?.parts || []).map((p) => p.item?.itemKey).filter(Boolean) as string[]);
  const unsave = (s: SavedItem) => {
    setItems((items || []).filter((x) => x.itemKey !== s.itemKey));
    planApi.unsave(s.itemKey).catch((e) => setErr(errText(e, "We could not remove that.")));
  };
  const addToKit = async (s: SavedItem) => {
    const part = partFor(s); if (!part) return;
    try { setKit(await planApi.setKitItem(part, s.itemKey)); } catch (e) { setErr(errText(e, "We could not add that to your kit.")); }
  };
  const shown = (items || []).filter((s) => inChip(chip, s));
  const chips = CHIPS.filter((c) => c === "All" || (items || []).some((s) => inChip(c, s)));

  return (
    <div className="tn tpg">
      <div className="tpg-col">
        <PageTop title="Saved" onBack={() => navigate("/dashboard")} right={<span className="sv-c">{items?.length ?? 0}</span>} />
        <div className="sv-chips">{chips.map((c) => <button key={c} className={chip === c ? "on" : ""} onClick={() => setChip(c)}>{c}</button>)}</div>
        <div className="sv-hint"><Ms f>favorite</Ms>Tap the heart on any reset, story or sound to keep it here.</div>
        {err && <p className="tk-err">{err}</p>}
        {items && shown.length === 0 && <p className="tk-empty">Nothing saved here yet.</p>}
        {shown.map((s) => {
          const l = lookOf(s);
          const part = partFor(s);
          return (
            <div className="sv-row" key={s.itemKey}>
              <button className="sv-th em" style={{ ["--tint" as string]: l.tint } as React.CSSProperties} onClick={() => setPlaying({ title: s.title, subtitle: l.label, mediaUrl: s.mediaUrl, openUrl: s.openUrl })} aria-label={`Play ${s.title}`}>{l.emoji}</button>
              <button style={{ flex: 1 }} className="sv-t" onClick={() => setPlaying({ title: s.title, subtitle: l.label, mediaUrl: s.mediaUrl, openUrl: s.openUrl })}>
                <b>{s.title}</b><small>{[l.label, mins(s.durationSec ?? (s.kind === "lesson" ? 300 : null))].filter(Boolean).join(" · ")}</small>
              </button>
              {inKit.has(s.itemKey) ? <span className="sv-kit">In kit</span> : part ? <button className="sv-add" onClick={() => addToKit(s)}>+ Kit</button> : null}
              <button className="sv-h" onClick={() => unsave(s)} aria-label="Remove from saved"><Ms f>favorite</Ms></button>
            </div>
          );
        })}
      </div>
      <MediaSheet item={playing} onClose={() => setPlaying(null)} />
    </div>
  );
}
