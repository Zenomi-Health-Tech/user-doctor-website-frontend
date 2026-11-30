// My plan (review section 14): the areas from the latest check in, this week's resets, and why.
// Nothing here quotes the teen's own answers: "why" comes from the plan API in plain words.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ms, PageTop } from "./parts";
import { Home, MyPlan as MP, areaOf, errText, planApi, shortDate, STAGE_LABEL } from "./plan";
import "./teen.css";

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MyPlan() {
  const navigate = useNavigate();
  const [data, setData] = useState<MP | null>(null);
  const [home, setHome] = useState<Home | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    planApi.myPlan().then(setData).catch((e) => setErr(errText(e, "We could not load your plan.")));
    planApi.home().then(setHome).catch(() => {});
  }, []);

  const plan = data?.plan;
  const week = home?.streak?.week || [];
  const doneN = week.filter((d) => d.done).length;
  const today = new Date().toISOString().slice(0, 10);
  const todayReset = home?.today;

  return (
    <div className="tn tpg">
      <div className="tpg-col">
        <PageTop title="My plan" onBack={() => navigate("/dashboard")} right={<button className="pg-b no-print" onClick={() => window.print()} aria-label="Save as PDF"><Ms>download</Ms></button>} />
        {err && <p className="tk-err">{err}</p>}
        {!plan && !err && data && <p className="tk-empty">Your plan appears here after your first five check ins.</p>}
        {plan && (
          <>
            <div className="mp-h">
              <i className="kg-b b1" /><i className="kg-b b3" />
              <div className="mp-in">
                <small>From your {STAGE_LABEL[plan.basedOn].toLowerCase()} check in on {shortDate(plan.roundCompletedAt)}</small>
                <h3>{plan.keepGoing && plan.focusAreas.length === 0 ? "Keep going" : `${plan.focusAreas.length} area${plan.focusAreas.length === 1 ? "" : "s"} to work on`}</h3>
                <div className="mp-areas">{plan.focusAreas.map((f) => <span key={f.area}>{areaOf(f.area).emoji} {areaOf(f.area).label}</span>)}</div>
                {week.length > 0 && (
                  <>
                    <div className="mp-bar"><i style={{ width: `${(doneN / week.length) * 100}%` }} /></div>
                    <div className="mp-bl"><span>{doneN} of {week.length} resets this week</span>{home?.streak && <span>🔥 {home.streak.days} day streak</span>}</div>
                  </>
                )}
              </div>
            </div>
            {week.length > 0 && <h4 className="mp-s">This week</h4>}
            {week.map((d) => {
              const isToday = d.date === today;
              const dt = new Date(d.date + "T12:00:00");
              const title = isToday && todayReset ? todayReset.title : d.done ? "Reset done" : d.date < today ? "No reset" : "Coming up";
              const emoji = isToday && todayReset ? areaOf(todayReset.area).emoji : d.done ? "✅" : "·";
              return (
                <div key={d.date} className={`mp-d${d.done ? " ok" : ""}`}>
                  <span className="mp-day">{DAY[dt.getDay()]}</span>
                  <span className="mp-e">{emoji}</span>
                  <b>{title}</b>
                  <span className="mp-st">{d.done ? <Ms f>check_circle</Ms> : isToday ? <em>Today</em> : null}</span>
                </div>
              );
            })}
            {plan.focusAreas.length > 0 && <h4 className="mp-s">Why these</h4>}
            {plan.focusAreas.map((f) => {
              const why = Array.isArray(f.why) ? f.why : f.why ? [f.why] : f.topics.map((t) => t.name);
              return (
                <div className="mp-why" key={f.area}>
                  <span>{areaOf(f.area).emoji}</span>
                  <div>
                    <small>{areaOf(f.area).label}</small>
                    <b>{why.join(". ")}</b>
                    {f.change && <em>{f.change.direction === "better" ? `Better by ${f.change.points} since ${STAGE_LABEL[f.change.since]}` : f.change.direction === "same" ? `About the same as ${STAGE_LABEL[f.change.since]}` : `Plan adjusted since ${STAGE_LABEL[f.change.since]}`}</em>}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
