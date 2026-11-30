// Big feeling plan, part 3 of the kit (review section 12), in three short steps.
// Saved with PUT /users/plan/kit/3 as the four contract fields. "What happened" and "how big" have no field
// in the contract yet, so they guide the teen on screen but are not saved (see the build report).
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ms, PageTop } from "./parts";
import { FeelingPlan as FP, errText, planApi } from "./plan";
import "./teen.css";

const HAPPENED = ["Left on read by a friend", "A bad grade", "A fight at home", "Left out", "Too much at once"];
const FEELINGS = ["😔 Hurt", "😠 Angry", "😟 Worried", "😳 Embarrassed", "🥺 Lonely", "😢 Sad", "😕 Confused"];
const PLACES = ["Chest", "Stomach", "Face", "Throat", "Shoulders", "Hands"];
const DO_FIRST = ["Breathe 4, 4, 6", "Step outside", "Cold water on my face", "Put on my sleep story", "Do my calm move"];
const REACH = ["Text a friend", "Talk to a parent", "Message my cousin", "Talk to my clinician"];

const strip = (s: string) => s.replace(/^\S+\s/, "");
const split = (s?: string) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : []);

function Chips({ all, on, toggle, emoji }: { all: string[]; on: string[]; toggle: (v: string) => void; emoji?: boolean }) {
  return (
    <div className="bf-chips">
      {all.map((c) => {
        const v = emoji ? strip(c) : c;
        return <button key={c} className={on.includes(v) ? "on" : ""} onClick={() => toggle(v)}>{c}</button>;
      })}
    </div>
  );
}

export default function FeelingPlan() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [happened, setHappened] = useState("");
  const [feel, setFeel] = useState<string[]>([]);
  const [size, setSize] = useState(3);
  const [where, setWhere] = useState<string[]>([]);
  const [doFirst, setDoFirst] = useState("");
  const [reach, setReach] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    planApi.kit().then((k) => {
      const p = k.parts.find((x) => x.part === 3)?.plan;
      if (!p) return;
      setFeel(split(p.feeling).map((f) => f.charAt(0).toUpperCase() + f.slice(1)));
      setWhere(split(p.notice).map((f) => f.charAt(0).toUpperCase() + f.slice(1)));
      setDoFirst(p.doFirst || ""); setReach(p.reachOut || "");
      if (p.feeling) setStep(1);
      setHappened((h) => h || "A moment that felt big");
    }).catch(() => {});
  }, []);

  const tog = (list: string[], set: (v: string[]) => void) => (v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const can = [happened.trim().length > 0, feel.length > 0, doFirst.trim().length > 0][step];

  const save = async () => {
    setBusy(true); setErr("");
    const lower = (a: string[]) => a.map((x, i) => (i ? x.toLowerCase() : x)).join(", ");
    const plan: FP = { feeling: lower(feel), notice: lower(where), doFirst: doFirst.trim(), reachOut: reach.trim() };
    try { await planApi.setKitPlan(plan); navigate("/reset-kit"); }
    catch (e) { setErr(errText(e, "We could not save your plan. Please try again.")); }
    setBusy(false);
  };

  const labels = ["What happened", "What I felt", "What I'll do"];
  return (
    <div className="tn tf">
      <div className="tf-col">
        <PageTop title="Big feeling plan" onBack={() => (step ? setStep(step - 1) : navigate("/reset-kit"))} />
        <div className="bf-steps">
          {labels.map((l, i) => (
            <span key={l} style={{ display: "contents" }}>
              {i > 0 && <i />}
              <span className={i < step ? "d" : i === step ? "c" : ""}>{i < step ? <><Ms f>check</Ms>{l}</> : `${i + 1} ${l}`}</span>
            </span>
          ))}
        </div>

        {step === 0 && (
          <>
            <h3 className="bf-q">Pick a moment that felt big</h3>
            <div className="bf-chips">{HAPPENED.map((h) => <button key={h} className={happened === h ? "on" : ""} onClick={() => setHappened(h)}>{h}</button>)}</div>
            <h3 className="bf-q">Or say it in your own words</h3>
            <input className="tf-in" value={happened} maxLength={120} placeholder="What happened?" onChange={(e) => setHappened(e.target.value)} />
          </>
        )}
        {step === 1 && (
          <>
            <div className="bf-ctx"><small>What happened</small><b>{happened}</b></div>
            <h3 className="bf-q">What did you feel?</h3>
            <Chips all={FEELINGS} on={feel} toggle={tog(feel, setFeel)} emoji />
            <h3 className="bf-q">How big was it?</h3>
            <div className="bf-size">{[1, 2, 3, 4, 5].map((n) => <button key={n} className={size === n ? "on" : ""} onClick={() => setSize(n)}>{n}</button>)}</div>
            <div className="bf-sl"><small>Small</small><small>Huge</small></div>
            <h3 className="bf-q">Where did you notice it?</h3>
            <Chips all={PLACES} on={where} toggle={tog(where, setWhere)} />
          </>
        )}
        {step === 2 && (
          <>
            <div className="bf-ctx"><small>I felt</small><b>{feel.join(", ")}</b></div>
            <h3 className="bf-q">What will you do first?</h3>
            <div className="bf-chips">{DO_FIRST.map((h) => <button key={h} className={doFirst === h ? "on" : ""} onClick={() => setDoFirst(h)}>{h}</button>)}</div>
            <input className="tf-in" value={doFirst} maxLength={120} placeholder="Or write your own" onChange={(e) => setDoFirst(e.target.value)} />
            <h3 className="bf-q">Who could you reach out to?</h3>
            <div className="bf-chips">{REACH.map((h) => <button key={h} className={reach === h ? "on" : ""} onClick={() => setReach(h)}>{h}</button>)}</div>
            <input className="tf-in" value={reach} maxLength={120} placeholder="Or write your own" onChange={(e) => setReach(e.target.value)} />
          </>
        )}
        {err && <p className="tk-err">{err}</p>}
        <button className="bf-next" disabled={!can || busy} onClick={() => (step < 2 ? setStep(step + 1) : save())}>
          {step < 2 ? <>Next <Ms>arrow_forward</Ms></> : <>{busy ? "Saving" : "Save my plan"} <Ms>check</Ms></>}
        </button>
      </div>
    </div>
  );
}
