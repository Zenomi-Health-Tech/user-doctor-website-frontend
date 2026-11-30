// My Reset Kit (review W6 desktop, section 11 for the phone page and the Change picker).
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { KitFan, KitRing, Ms, PageTop, partFilled, partLook } from "./parts";
import MediaSheet, { Playable } from "./media";
import { Kit, KitPart, SavedItem, errText, mins, planApi } from "./plan";
import "./teen.css";

const ART: Record<number, string> = {
  1: "linear-gradient(160deg,#E4DBFF,#C9B8F5)",
  2: "linear-gradient(160deg,#D6F3E8,#A9E2CC)",
  3: "linear-gradient(160deg,#FFE0EC,#F7B9D0)",
};
// Which saved items can fill a part.
const fits = (part: number, s: SavedItem) =>
  part === 1 ? s.kind === "sleep_story" || s.kind === "sleep_meditation" : s.kind === "mindfulness" || s.kind === "mindfulness_move";

function PartCard({ p, onPlay, onChange, onPlan, onUse }: { p: KitPart; onPlay: () => void; onChange: () => void; onPlan: () => void; onUse: () => void }) {
  const L = partLook(p.part);
  const ok = partFilled(p);
  return (
    <div className={`k2-p${ok ? "" : " empty"}`}>
      <div className="k2-art" style={{ background: ART[p.part] }}><span>{L.emoji}</span></div>
      <div className="k2-b">
        <small>Part {p.part} · {L.name}</small>
        {p.part === 3 ? (
          ok && p.plan ? (
            <>
              <b>My big feeling plan</b>
              <div className="k2-plan">
                <span><em>I felt</em>{p.plan.feeling}</span>
                <span><em>I will</em>{[p.plan.doFirst, p.plan.reachOut].filter(Boolean).join(" and ")}</span>
              </div>
              <div className="k2-act">
                <button className="pri" onClick={onPlan}><Ms f>visibility</Ms>Open plan</button>
                <button onClick={onPlan}><Ms>edit</Ms>Edit</button>
              </div>
            </>
          ) : (
            <>
              <b>Make your plan</b>
              <p className="k2-e">Pick a moment, like being left on read. Three quick steps, about 2 minutes.</p>
              <div className="k2-act"><button className="pri" onClick={onPlan}><Ms f>add</Ms>Build my plan</button></div>
            </>
          )
        ) : ok && p.item ? (
          <>
            <b>{p.item.title}</b>
            <div className="k2-act">
              <button className="pri" onClick={onPlay}><Ms f>play_arrow</Ms>{mins(p.item.durationSec) || "Play"}</button>
              <button onClick={onChange}><Ms>swap_horiz</Ms>Change</button>
            </div>
          </>
        ) : p.item?.suggested ? (
          <>
            <b>{p.item.title}</b>
            <p className="k2-e">A suggestion to start with. Use it, or pick your own.</p>
            <div className="k2-act">
              <button className="pri" onClick={onUse}><Ms f>add</Ms>Use this</button>
              <button onClick={onPlay}><Ms f>play_arrow</Ms>{mins(p.item.durationSec) || "Play"}</button>
              <button onClick={onChange}><Ms>swap_horiz</Ms>Pick another</button>
            </div>
          </>
        ) : (
          <>
            <b>Not added yet</b>
            <p className="k2-e">{p.part === 1 ? "Pick a sleep story you like falling asleep to." : "Pick a calm move you can do anywhere."}</p>
            <div className="k2-act"><button className="pri" onClick={onChange}><Ms f>add</Ms>Pick one</button></div>
          </>
        )}
      </div>
    </div>
  );
}

function Picker({ part, kit, onClose, onUse }: { part: 1 | 2; kit: Kit; onClose: () => void; onUse: (k: string) => Promise<void> }) {
  const [items, setItems] = useState<SavedItem[] | null>(null);
  const current = kit.parts.find((p) => p.part === part)?.item?.itemKey;
  const [pick, setPick] = useState<string | undefined>(current);
  const [busy, setBusy] = useState(false);
  useEffect(() => { planApi.saved().then((s) => setItems(s.items.filter((i) => fits(part, i)))).catch(() => setItems([])); }, [part]);
  const chosen = items?.find((i) => i.itemKey === pick);
  return (
    <>
      <div className="p2-dimbg lt tk-dim" onClick={onClose} />
      <div className="k2-sheet tk-sheet">
        <i className="sh-grab" />
        <h3>{part === 1 ? "Pick your sleep story" : "Pick your calm move"}</h3>
        <p>Your saved ones are here. Tap the heart on any story, sound or move to add more.</p>
        <div className="k2-tabs"><span className="on">Saved</span></div>
        {items === null && <p className="tk-empty">Loading</p>}
        {items && items.length === 0 && <p className="tk-empty">Nothing saved for this part yet. Save one from a reset or from Mindfulness first.</p>}
        {items?.map((s) => (
          <button key={s.itemKey} className={`k2-row${pick === s.itemKey ? " on" : ""}`} onClick={() => setPick(s.itemKey)}>
            <span className="k2-re" style={{ background: ART[part] }}>{partLook(part).emoji}</span>
            <div><b>{s.title}</b><small>{[s.subtitle, mins(s.durationSec)].filter(Boolean).join(" · ")}</small></div>
            {s.itemKey === current ? <em>In kit</em> : <em className="sv">Saved</em>}
            <span className="k2-rd">{pick === s.itemKey && <Ms>check</Ms>}</span>
          </button>
        ))}
        <button className="k2-use" disabled={!chosen || busy || chosen.itemKey === current}
          onClick={async () => { if (!chosen) return; setBusy(true); await onUse(chosen.itemKey); setBusy(false); }}>
          {chosen ? `Use ${chosen.title}` : "Pick one"}
        </button>
      </div>
    </>
  );
}

export default function ResetKit() {
  const navigate = useNavigate();
  const { userName } = useAuth();
  const [kit, setKit] = useState<Kit | null>(null);
  const [err, setErr] = useState("");
  const [picker, setPicker] = useState<1 | 2 | null>(null);
  const [playing, setPlaying] = useState<Playable | null>(null);

  useEffect(() => { planApi.kit().then(setKit).catch((e) => setErr(errText(e, "We could not load your kit."))); }, []);

  const parts = kit?.parts || [];
  const filled = parts.filter(partFilled).length;
  const total = parts.length || 3;
  const complete = !!kit && (kit.complete || filled === total);
  const owner = userName ? `Belongs to ${userName}` : "";
  const left = parts.find((p) => !partFilled(p));
  const hint = complete ? "Open it any time a moment feels big." : left?.part === 3 ? "Add your big feeling plan to finish the kit." : `Add your ${partLook(left?.part || 1).name.toLowerCase()} to finish the kit.`;
  const play = (p: KitPart) => p.item && setPlaying({ title: p.item.title, subtitle: partLook(p.part).name, mediaUrl: p.item.mediaUrl });
  const card = (p: KitPart) => (
    <PartCard key={p.part} p={p} onPlay={() => play(p)} onChange={() => p.part !== 3 && setPicker(p.part as 1 | 2)} onPlan={() => navigate("/reset-kit/feeling")} onUse={() => p.item && p.part !== 3 && planApi.setKitItem(p.part as 1 | 2, p.item.itemKey).then(setKit).catch((e) => setErr(errText(e, "We could not add that.")))} />
  );
  const use = async (itemKey: string) => {
    try { setKit(await planApi.setKitItem(picker!, itemKey)); setPicker(null); }
    catch (e) { setErr(errText(e, "We could not change that part.")); }
  };
  const print = () => window.print();

  return (
    <>
      {/* desktop */}
      <div className="tn k2w tk-d hide-m">
        <div className="k2-dh">
          <div>
            <button className="k2-bc" onClick={() => navigate("/dashboard")}><Ms>arrow_back</Ms> Home</button>
            <h2>My Reset Kit</h2>
            <p>Your go to plan for hard moments, from Dr Hima's three part kit.</p>
          </div>
          <div className="k2-tk k2hd no-print">
            <button onClick={print}><Ms>picture_as_pdf</Ms>Save as PDF</button>
            <button onClick={print}><Ms>print</Ms>Print</button>
          </div>
        </div>
        <div className="k2-sum">
          <i className="kg-b b1" /><i className="kg-b b3" />
          <KitRing filled={filled} total={total} />
          <div className="k2-sb">
            <b>{complete ? `All ${total} ready` : `${filled} of ${total} ready`}</b>
            <small>{hint}</small>
            <div className="k2-pb"><i style={{ width: `${(filled / total) * 100}%` }} /></div>
          </div>
          {complete ? <span className="k2-medal">🏅 Complete</span> : <span className="k2-own">{owner}</span>}
        </div>
        {err && <p className="tk-err">{err}</p>}
        <h4 className="k2-h">What is inside</h4>
        <div className="k2-grid">{parts.map(card)}</div>
      </div>

      {/* phone */}
      <div className="tn k2 tk-m hide-d">
        <div className="body">
          <PageTop title="My Reset Kit" onBack={() => navigate("/dashboard")} right={<button className="pg-b" onClick={print} aria-label="Save or print"><Ms>ios_share</Ms></button>} />
          <div className="kg">
            <i className="kg-b b1" /><i className="kg-b b2" /><i className="kg-b b3" />
            <div className="kg-t">
              <div><h3>My Reset Kit</h3><small>{complete ? `All ${total} ready` : `${filled} of ${total} ready · add ${total - filled === 1 ? "one more" : total - filled} to finish`}</small></div>
              {complete ? <span className="k2-medal">🏅 Complete</span> : <KitRing filled={filled} total={total} />}
            </div>
            <KitFan kit={kit} />
            <div className="kd-f"><span>Your go to plan for hard moments</span><span className="kd-go">{owner}</span></div>
          </div>
          {complete && <div className="k2-done">🎉 Your kit is ready. Open it any time a moment feels big.</div>}
          {err && <p className="tk-err">{err}</p>}
          <h4 className="k2-h">What is inside</h4>
          {parts.map(card)}
          <div className="k2-take no-print">
            <b>Take it with you</b>
            <small>Dr Hima's printable kit, filled in with your picks.</small>
            <div className="k2-tk">
              <button onClick={print}><Ms>picture_as_pdf</Ms>Save as PDF</button>
              <button onClick={print}><Ms>print</Ms>Print</button>
            </div>
          </div>
        </div>
      </div>

      {picker && kit && <div className="tn"><Picker part={picker} kit={kit} onClose={() => setPicker(null)} onUse={use} /></div>}
      <MediaSheet item={playing} onClose={() => setPlaying(null)} />
    </>
  );
}
