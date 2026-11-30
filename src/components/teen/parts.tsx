// Cards shared by the teen home, Reset Kit, My plan and Stats pages (review file classes, teen.css).
import React from "react";
import { Home, Kit, KitPart, Reset, Streak, mins, stepLook, areaOf } from "./plan";
export { stepSec } from "./plan";

export function Ms({ children, f, className = "", style }: { children: string; f?: boolean; className?: string; style?: React.CSSProperties }) {
  return <span className={`ms${f ? " f" : ""} ${className}`} style={style} aria-hidden>{children}</span>;
}

export function ResetCard({ reset, tag, onOpen }: { reset: Reset; tag: string; onOpen: () => void }) {
  const a = areaOf(reset.area);
  const next = reset.steps.find((s) => !s.done);
  const finished = reset.status === "done";
  return (
    <div className="rp sm" role="button" tabIndex={0} onClick={onOpen} onKeyDown={(e) => e.key === "Enter" && onOpen()}>
      <i className="kg-b rb1" /><i className="kg-b rb2" /><i className="kg-b rb3" />
      <div className="rps-h">
        <div style={{ flex: 1 }}>
          <div className="rp-tags"><span className="rp-tag">{finished ? "Done today" : tag}</span><span className="rp-time"><Ms>schedule</Ms>{reset.minutes} min</span></div>
          <h3>{reset.title}</h3>
          {reset.reason && <div className="rp-why"><Ms f>favorite</Ms>{reset.reason}</div>}
        </div>
        <span className="rps-moon" style={{ filter: "drop-shadow(0 0 16px rgba(167,139,250,.9))" }}>{a.emoji}</span>
      </div>
      <div className="rp-path">
        {reset.steps.map((s) => {
          const l = stepLook(s);
          return (
            <div key={s.index} className={`rp-s${next?.index === s.index && !finished ? " nx" : ""}${s.done ? " ok" : ""}`}>
              <span className="rp-n">{s.index + 1}</span>
              <span className="rp-b" style={{ ["--tint" as string]: l.tint } as React.CSSProperties}>{l.emoji}{s.done && <i className="rp-ok"><Ms f>check</Ms></i>}</span>
              <small>{l.label}</small>
            </div>
          );
        })}
      </div>
      <div className="rps-f">
        <span className="rps-up">
          {finished
            ? <><small>Next reset</small>Tomorrow{reset.upNext ? ` · ${reset.upNext.topicName}` : ""}</>
            : <><small>Up next</small>{next?.title || reset.steps[0]?.title}</>}
        </span>
        <span className="rp-go"><span className="rp-play"><Ms f>{finished ? "replay" : "play_arrow"}</Ms></span>{finished ? "Again" : reset.steps.some((s) => s.done) ? "Resume" : "Start"}</span>
      </div>
    </div>
  );
}

const PART_LOOK: Record<number, { emoji: string; tint: string; name: string }> = {
  1: { emoji: "🌙", tint: "124,92,252", name: "Sleep story" },
  2: { emoji: "🧘", tint: "255,107,107", name: "Calm move" },
  3: { emoji: "🌱", tint: "224,69,123", name: "Big feeling plan" },
};
export const partLook = (p: number) => PART_LOOK[p] || PART_LOOK[1];
export const partFilled = (p: KitPart) => (p.part === 3 ? !!p.plan && !!(p.plan.feeling || p.plan.doFirst) : !!p.item && !p.item.suggested);

export function KitFan({ kit }: { kit: Kit | null }) {
  const parts = kit?.parts?.length ? kit.parts : ([1, 2, 3].map((n) => ({ part: n, item: null, plan: null })) as unknown as KitPart[]);
  const pos = ["gl-l", "gl-m", "gl-r"];
  return (
    <div className="kg-fan">
      {parts.slice(0, 3).map((p, i) => {
        const L = partLook(p.part);
        const ok = partFilled(p);
        const sub = p.part === 3 ? (ok ? p.plan?.feeling : "Not added yet") : ok ? p.item?.title : p.item?.suggested ? `Try ${p.item.title}` : "Not added yet";
        return (
          <div key={p.part} className={`gl ${pos[i]}${ok ? "" : " empty"}`} style={{ ["--tint" as string]: L.tint } as React.CSSProperties}>
            {ok ? <span className="gl-i" style={{ background: `rgba(${L.tint},.28)` }}>{p.part === 3 ? "🌱" : L.emoji}</span> : <span className="gl-i add">＋</span>}
            {ok && <span className="gl-ok"><Ms f>check</Ms></span>}
            <small>Part {p.part}</small>
            <b>{L.name}</b>
            <em>{sub}</em>
            {ok
              ? <span className="gl-meta">{p.part === 3 ? "Ready" : mins(p.item?.durationSec) || "Ready"}</span>
              : <span className="gl-meta add">Add</span>}
          </div>
        );
      })}
    </div>
  );
}

export function KitRing({ filled, total }: { filled: number; total: number }) {
  return <span className="kd-r" style={{ ["--p" as string]: `${total ? (filled / total) * 100 : 0}%` } as React.CSSProperties}><b>{filled}/{total}</b></span>;
}

export function KitCard({ kit, counts, onOpen }: { kit: Kit | null; counts?: Home["kit"]; onOpen: () => void }) {
  const filled = kit ? kit.parts.filter(partFilled).length : counts?.filled ?? 0;
  const total = kit ? kit.parts.length || 3 : counts?.total ?? 3;
  const left = total - filled;
  return (
    <div className="kg" role="button" tabIndex={0} onClick={onOpen} onKeyDown={(e) => e.key === "Enter" && onOpen()}>
      <i className="kg-b b1" /><i className="kg-b b2" /><i className="kg-b b3" />
      <div className="kg-t">
        <div><h3>My Reset Kit</h3><small>{left <= 0 ? `All ${total} ready` : `${filled} of ${total} ready · add ${left === 1 ? "one more" : left} to finish`}</small></div>
        <KitRing filled={filled} total={total} />
      </div>
      <KitFan kit={kit} />
      <div className="kd-f"><span>Your go to plan for hard moments</span><span className="kd-go">Open kit <Ms>arrow_forward</Ms></span></div>
    </div>
  );
}

export function NextSteps({ steps }: { steps: { label: string; done: boolean; action: () => void }[] }) {
  const n = steps.filter((s) => s.done).length;
  const icons: [string, string][] = [["✅", "45,159,131"], ["😴", "124,92,252"], ["📅", "248,174,14"]];
  return (
    <div className="wsteps">
      <div className="wsh">
        <span className="pring" style={{ ["--p" as string]: `${(n / (steps.length || 3)) * 100}%` } as React.CSSProperties}><b>{n}/{steps.length}</b></span>
        <div><b>Your next steps</b><small>Three ways to get more from Zenomi</small></div>
      </div>
      {steps.map((s, i) => (
        <button key={s.label} className={`wsr${s.done ? " ok" : ""}`} onClick={s.done ? undefined : s.action} disabled={s.done}>
          <span className="wsr-i" style={{ ["--tint" as string]: icons[i]?.[1] } as React.CSSProperties}>{icons[i]?.[0]}</span>
          <span className="wsr-t">{s.label}</span>
          {s.done ? <span className="wsr-d">Done</span> : <Ms>chevron_right</Ms>}
        </button>
      ))}
    </div>
  );
}

export function TalkCard({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="wtalk">
      <i className="kg-b b1" /><i className="kg-b b3" />
      <div className="wt-in"><span className="wt-i">💬</span><div><b>Talk to your clinician</b><small>Pick a time that suits you</small></div></div>
      <button className="wt-go" onClick={onOpen}>Book a time <Ms>arrow_forward</Ms></button>
    </div>
  );
}

const DAY = ["S", "M", "T", "W", "T", "F", "S"];
export function WeekCard({ streak }: { streak: Streak }) {
  const today = new Date().toISOString().slice(0, 10);
  const week = streak.week || [];
  const doneN = week.filter((d) => d.done).length;
  return (
    <div className="wweek">
      <i className="kg-b b1" /><i className="kg-b b2" />
      <div className="ww-in">
        <small>This week</small>
        <div className="ww-top"><span className="ww-fl">🔥</span><div><b>{streak.days} day streak</b><em>{doneN} reset{doneN === 1 ? "" : "s"} done this week</em></div></div>
        <div className="ww-days">
          {week.map((d) => (
            <span key={d.date} className={d.done ? "d" : d.date === today ? "t" : ""}>
              <i>{d.done && <Ms>check</Ms>}</i>{DAY[new Date(d.date + "T12:00:00").getDay()]}
            </span>
          ))}
        </div>
        <p>{streak.doneToday ? "Today's reset is done. See you tomorrow." : "One reset today keeps it going."}</p>
      </div>
    </div>
  );
}

export function PageTop({ title, onBack, right }: { title: string; onBack: () => void; right?: React.ReactNode }) {
  return (
    <div className="pg-top">
      <button className="pg-b" onClick={onBack} aria-label="Back"><Ms>arrow_back</Ms></button>
      <b>{title}</b>
      {right || <span style={{ width: 40 }} />}
    </div>
  );
}
