// Teen website home (review W1 to W4 on desktop, M1 to M4 on a phone).
// The check ins and the whole test flow stay in DashBoard.tsx; this only draws the home around them.
// Plan, reset, streak, kit and saved come from /users/plan (plan.ts).
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ms, ResetCard, KitCard, NextSteps, TalkCard, WeekCard } from "./parts";
import { Home, Kit, STAGE_NO, areaOf, checkinFor, planApi, shortDate, tileBg } from "./plan";
import "./teen.css";

export interface HomeTest { id: string; name: string; testStatus: string; unlockDependency?: string }
export interface StepItem { label: string; done: boolean; action: () => void }

interface Props {
  tests: HomeTest[];
  userName: string | null;
  onTakeTest: (t: HomeTest) => void;
  busyTestId: string | null; // a test still being scored: hide its Take test button
  steps: StepItem[];
  extra?: React.ReactNode; // processing card and the upcoming appointment, unchanged
}

const weekOf = (startIso?: string | null) => {
  if (!startIso) return null;
  const days = Math.floor((Date.now() - new Date(startIso).getTime()) / 86400000);
  return days >= 0 ? Math.floor(days / 7) + 1 : null;
};

export default function TeenHome({ tests, userName, onTakeTest, busyTestId, steps, extra }: Props) {
  const navigate = useNavigate();
  const [home, setHome] = useState<Home | null>(null);
  const [kit, setKit] = useState<Kit | null>(null);

  useEffect(() => {
    let live = true;
    planApi.home().then((h) => {
      if (!live) return;
      setHome(h);
      if (h?.plan) planApi.kit().then((k) => live && setKit(k)).catch(() => {});
    }).catch(() => {});
    return () => { live = false; };
  }, [tests]);

  const done = tests.filter((t) => t.testStatus === "COMPLETED").length;
  const allDone = tests.length > 0 && done === tests.length;
  const round = home?.round;
  const plan = home?.plan || null;
  const today = home?.today || null;
  const streak = home?.streak;
  const later = round && round.stage !== "Starting";
  // A Mid or Ending round has started: the midpoint card starts each check in, no big cards.
  const roundOpen = !!later && !allDone && (round!.status === "ready" || round!.status === "in_progress");
  const name = userName || "there";
  const saved = home?.saved?.count ?? 0;
  const nextTest = tests.find((t) => t.testStatus === "UNLOCKED");

  const hello = (
    <>
      <div className="whrow hide-m">
        <h2 className="wh">👋 Hey <b>{name}</b>, ready to check in?</h2>
        {home && plan && <button className="wsav" onClick={() => navigate("/saved")}><Ms f>favorite</Ms>Saved <b>{saved}</b></button>}
      </div>
      <div className={`top hide-d${plan ? " sm" : ""}`}>
        <div className="hey">👋 Hey <b>{name}</b>, ready to check in with yourself today?</div>
        {home && plan && <button className="savbtn" onClick={() => navigate("/saved")}><Ms f>favorite</Ms><b>{saved}</b><small>Saved</small></button>}
      </div>
    </>
  );

  const checkins = (
    <>
      <div className="done">{done} of {tests.length} completed</div>
      <div className="bar"><i style={{ width: `${tests.length ? (done / tests.length) * 100 : 0}%` }} /></div>
      {tests.map((t) => {
        const c = checkinFor(t.name);
        const open = t.testStatus === "UNLOCKED";
        const fin = t.testStatus === "COMPLETED";
        return (
          <div className="tc" key={t.id}>
            <div className="im tb" style={{ background: tileBg(c.tint) }}>
              <i className="sp s1">✦</i><i className="sp s2">✦</i><i className="sp s3">•</i>
              <span className="em" style={{ fontSize: 40 }}>{c.emoji}</span>
            </div>
            <div>
              <h4>{t.name}</h4>
              <small>{c.line}</small>
              {open && busyTestId !== t.id && <button className="pill" onClick={() => onTakeTest(t)}>Take test</button>}
              {fin && <span className="pill">Completed ✓</span>}
            </div>
            {open && <span className="flag" style={{ background: "var(--amber)" }}>Pending</span>}
            {fin && <span className="flag" style={{ background: "#009511" }}>Completed</span>}
            {!open && !fin && <div className="lock"><Ms f>lock</Ms><span>Complete <b>{t.unlockDependency || "the previous check in"}</b> to unlock</span></div>}
          </div>
        );
      })}
    </>
  );

  let topCard: React.ReactNode = null;
  if (roundOpen && round) {
    const wk = weekOf(round.stages?.find((s) => s.stage === "Starting")?.completedAt);
    const mid = round.stage === "Mid";
    topCard = (
      <div className="gc mid">
        <div className="mtop">
          <div className="lb">Round {STAGE_NO[round.stage]} of 3{wk ? ` · Week ${wk}` : ""}</div>
          {streak && streak.days > 0 && <span className="mstreak">🔥 {streak.days} day streak</span>}
        </div>
        <h3>{mid ? "Time for your midpoint check in" : "Time for your last check in"}</h3>
        <p>Same {tests.length || 5} check ins. See how far you have come.</p>
        <div className="irow">
          {tests.map((t) => {
            const c = checkinFor(t.name);
            const isNext = nextTest?.id === t.id;
            const fin = t.testStatus === "COMPLETED";
            return (
              <div className={`ic3${!isNext && !fin ? " dim" : ""}`} key={t.id}>
                <div className="it tb" style={{ background: tileBg(c.tint) }}><span className="em" style={{ fontSize: 23 }}>{c.emoji}</span></div>
                {isNext && <span className="ib nx">Next</span>}
                {fin && <span className="ib ok"><Ms f>check</Ms></span>}
                <small>{c.short}</small>
              </div>
            );
          })}
        </div>
        <div className="pbm"><i style={{ width: `${tests.length ? (done / tests.length) * 100 : 0}%` }} /></div>
        {nextTest && busyTestId !== nextTest.id && (
          <div className="go"><button className="btnw" onClick={() => onTakeTest(nextTest)}><Ms f>play_arrow</Ms>Start · {checkinFor(nextTest.name).short}</button></div>
        )}
      </div>
    );
  } else if (plan?.updated) {
    topCard = (
      <div className="gc mid">
        <div className="mtop">
          <div className="lb">{plan.basedOn === "Ending" ? "Last check in done" : "Midpoint done"}</div>
          {streak && streak.days > 0 && <span className="mstreak">🔥 {streak.days} day streak</span>}
        </div>
        <h3>Your plan is updated</h3>
        <p>{plan.keepGoing && plan.focusAreas.length === 0 ? "Things look steady. Keep going with your daily resets." : `Here is what moved since ${plan.focusAreas.find((f) => f.change)?.change?.since === "Mid" ? "Midpoint" : "Start"}.`}</p>
        <div className="crs">
          {plan.focusAreas.map((f) => {
            const a = areaOf(f.area);
            const ch = f.change;
            const word = !ch ? "In your plan" : ch.direction === "better" ? "Better" : ch.direction === "same" ? "Keep going" : "Plan adjusted";
            return (
              <div className="cr" key={f.area}>
                <div className="it tb" style={{ background: tileBg(a.tint) }}><span className="em" style={{ fontSize: 22 }}>{a.emoji}</span></div>
                <div style={{ flex: 1 }}><b>{a.label}</b><small>{word}</small></div>
                {ch && ch.direction !== "same" && <span className={`chg ${ch.direction === "better" ? "up" : "dn"}`}>{ch.direction === "better" ? "▲" : "▼"} {ch.points}</span>}
              </div>
            );
          })}
        </div>
        <div className="go"><button className="btnw" onClick={() => navigate("/my-plan")}><Ms f>route</Ms>See my plan</button></div>
      </div>
    );
  } else if (allDone) {
    const last = round?.stage === "Ending" && round.status === "done";
    const when = round?.availableFrom ? shortDate(round.availableFrom) : "";
    topCard = (
      <div className="slim">
        <i className="kg-b sb1" /><i className="kg-b sb2" />
        <span className="sl-g">🏆</span>
        <div style={{ flex: 1 }}>
          <b>{last ? "All 3 rounds done!" : `All ${tests.length} check ins done!`}</b>
          <small>{last ? "Your plan keeps going" : when ? `Next round on ${when}` : "Next round comes later"}</small>
        </div>
        {streak && <div className="slb"><span className="slb-f">🔥</span><b>{streak.days}</b><small>day streak</small></div>}
      </div>
    );
  }

  return (
    <div className="tn th">
      <div className="wcols">
        <div className="wl">
          {hello}
          {extra}
          {roundOpen || allDone ? topCard : checkins}
          {today && plan && <ResetCard reset={today} tag={plan.updated ? "Updated plan" : "Today's reset"} onOpen={() => navigate(`/reset/${encodeURIComponent(today.id)}`)} />}
          {plan && <KitCard kit={kit} counts={home?.kit} onOpen={() => navigate("/reset-kit")} />}
          <div className="mb-x hide-d">
            <NextSteps steps={steps} />
            <TalkCard onOpen={() => navigate("/appointments")} />
          </div>
        </div>
        <div className="wr hide-m">
          <TalkCard onOpen={() => navigate("/appointments")} />
          <NextSteps steps={steps} />
          {plan && streak && <WeekCard streak={streak} />}
        </div>
      </div>
    </div>
  );
}

