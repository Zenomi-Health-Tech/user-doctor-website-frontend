// Daily reset player and the Reset done screen (review sections 9 and 10, web version).
// Full screen night look; breathing and sound steps use the Mindfulness player layout (navy, orb).
// Steps, progress, finish, feedback and saves all go through /users/plan.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Ms } from "./parts";
import { Rating, Reset, Step, Streak, areaOf, errText, mins, planApi, stepLook, stepSec } from "./plan";
import "./teen.css";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const WAVE = [14, 22, 18, 30, 20, 26, 16, 34, 24, 28, 18, 32, 22, 26, 14, 30, 20, 24, 18, 28, 16, 22, 26, 20];

function useMedia(ref: React.RefObject<HTMLMediaElement>, src: string | null) {
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    const m = ref.current; if (!m) return;
    setT(0); setDur(0); setPlaying(false); setEnded(false);
    const on = () => { setT(m.currentTime); setDur(isFinite(m.duration) ? m.duration : 0); };
    const p = () => setPlaying(!m.paused);
    const e = () => { setEnded(true); setPlaying(false); };
    m.addEventListener("timeupdate", on); m.addEventListener("loadedmetadata", on);
    m.addEventListener("play", p); m.addEventListener("pause", p); m.addEventListener("ended", e);
    return () => { m.removeEventListener("timeupdate", on); m.removeEventListener("loadedmetadata", on); m.removeEventListener("play", p); m.removeEventListener("pause", p); m.removeEventListener("ended", e); };
  }, [ref, src]);
  const toggle = () => { const m = ref.current; if (!m) return; if (m.paused) m.play().catch(() => {}); else m.pause(); };
  const seek = (d: number) => { const m = ref.current; if (m) m.currentTime = Math.max(0, Math.min((m.duration || 0), m.currentTime + d)); };
  const seekTo = (pct: number) => { const m = ref.current; if (m && m.duration) m.currentTime = m.duration * pct; };
  return { t, dur, playing, ended, toggle, seek, seekTo };
}

function Bar({ pct, onSeek, cls }: { pct: number; onSeek: (p: number) => void; cls: string }) {
  return (
    <div className={cls} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onSeek((e.clientX - r.left) / r.width); }}>
      <i style={{ width: `${pct}%` }} /><em style={{ left: `${pct}%` }} />
    </div>
  );
}

function VideoStep({ step, onPlayed }: { step: Step; onPlayed: (sec: number) => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const m = useMedia(ref, step.mediaUrl);
  const [cc, setCc] = useState(true);
  const l = stepLook(step);
  useEffect(() => { if (m.ended) onPlayed(m.dur || stepSec(step)); }, [m.ended]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = m.dur ? (m.t / m.dur) * 100 : 0;
  return (
    <div className="p2-media" style={{ backgroundImage: "linear-gradient(180deg,rgba(20,8,30,.15) 0%,rgba(20,8,30,0) 30%,rgba(20,8,30,.85) 100%)" }}>
      {step.mediaUrl
        ? <video ref={ref} className="tp-vid" src={step.mediaUrl} playsInline preload="metadata" onClick={m.toggle}>{cc && <track kind="captions" default />}</video>
        : <div className="tp-ph"><span>{l.emoji}</span><b>{step.title}</b></div>}
      <div className="p2-mt">
        <span className="p2-chip">{l.label} · {mins(stepSec(step))}</span>
        <button className="p2-chip" onClick={() => setCc(!cc)} style={{ opacity: cc ? 1 : 0.6 }}><Ms>closed_caption</Ms>CC</button>
      </div>
      <div className="p2-mb">
        <Bar cls="p2-bar" pct={pct} onSeek={m.seekTo} />
        <div className="p2-tm"><span>{fmt(m.t)}</span><span>{fmt(m.dur || stepSec(step))}</span></div>
        <div className="p2-ctl">
          <button onClick={() => m.seek(-10)} aria-label="Back 10 seconds"><Ms>replay_10</Ms></button>
          <button className="pp" onClick={m.toggle} aria-label={m.playing ? "Pause" : "Play"}><Ms f>{m.playing ? "pause" : "play_arrow"}</Ms></button>
          <button onClick={() => m.seek(10)} aria-label="Forward 10 seconds"><Ms>forward_10</Ms></button>
        </div>
      </div>
    </div>
  );
}

function AudioStep({ step, saved, onSave, onPlayed, onPrev, onNext }: { step: Step; saved: boolean; onSave: () => void; onPlayed: (sec: number) => void; onPrev: () => void; onNext: () => void }) {
  const ref = useRef<HTMLAudioElement>(null);
  const m = useMedia(ref, step.mediaUrl);
  const [muted, setMuted] = useState(false);
  const l = stepLook(step);
  const sound = step.kind === "sleep_meditation" || step.kind === "sleep_story";
  useEffect(() => { if (m.ended) onPlayed(m.dur || stepSec(step)); }, [m.ended]); // eslint-disable-line react-hooks/exhaustive-deps
  const dur = m.dur || stepSec(step);
  const pct = dur ? (m.t / dur) * 100 : 0;
  const lit = Math.round((pct / 100) * WAVE.length);
  return (
    <>
      {step.mediaUrl && <audio ref={ref} src={step.mediaUrl} preload="metadata" muted={muted} />}
      {sound ? (
        <div className="ap-art" style={{ background: "linear-gradient(170deg,#2FA394,#1C6E66)" }}>
          <i className="ast a1">·</i><i className="ast a2">·</i><i className="ast a3">·</i><i className="ast a4">·</i>
          <span className="ap-ic">≋</span><b>{step.title}</b>
        </div>
      ) : (
        <div className={`ap-orb${m.playing ? " live" : ""}`}>
          <i className="ao3" /><i className="ao2" /><i className="ao1" />
          <span>{m.playing ? "Breathe" : "Ready"}</span>
          <b className="ad1" /><b className="ad2" /><b className="ad3" /><b className="ad4" />
        </div>
      )}
      <div className="ap-k">{step.subtitle || l.label} · {mins(stepSec(step))}</div>
      <h2 className="ap-t">{step.title}</h2>
      {!sound && <p className="ap-s">Follow the orb. Breathe in, hold, and breathe out slowly.</p>}
      {sound && <p className="ap-s">Fades out by itself</p>}
      <div className="ap-w">{WAVE.map((h, i) => <i key={i} style={{ height: h }} className={i < lit ? "on" : ""} />)}</div>
      <Bar cls="ap-bar" pct={pct} onSeek={m.seekTo} />
      <div className="ap-tm"><span>{fmt(m.t)}</span><span>{fmt(dur)}</span></div>
      <div className="ap-c">
        <button onClick={onSave} aria-label="Save"><Ms f={saved}>{saved ? "favorite" : "favorite_border"}</Ms></button>
        <button className="b" onClick={onPrev} aria-label="Previous step"><Ms f>skip_previous</Ms></button>
        <button className="pp" onClick={m.toggle} aria-label={m.playing ? "Pause" : "Play"} disabled={!step.mediaUrl}><Ms f>{m.playing ? "pause" : "play_arrow"}</Ms></button>
        <button className="b" onClick={onNext} aria-label="Next step"><Ms f>skip_next</Ms></button>
        <button onClick={() => setMuted(!muted)} aria-label="Sound"><Ms>{muted ? "volume_off" : "volume_up"}</Ms></button>
      </div>
    </>
  );
}

function LessonStep({ step, onOpened }: { step: Step; onOpened: () => void }) {
  return (
    <div className="p2-ls">
      <div className="p2-lc back" />
      <div className="p2-lc">
        <span className="p2-lk">Lesson · {mins(stepSec(step))}</span>
        <div className="p2-la">💡</div>
        <b>{step.title}</b>
        {step.subtitle && <p>{step.subtitle}</p>}
        {step.openUrl && (
          <a className="p2-try tp-open" href={step.openUrl} target="_blank" rel="noopener noreferrer" onClick={onOpened}>
            <small>Open the lesson</small>Opens on Zenomi Learn in a new tab
          </a>
        )}
      </div>
    </div>
  );
}

function Done({ reset, streak, name, onHome }: { reset: Reset; streak: Streak | null; name: string; onHome: () => void }) {
  const [rating, setRating] = useState<Rating | null>(null);
  const keep = useMemo(() => reset.steps.find((s) => s.kind === "mindfulness") || reset.steps.find((s) => s.kind !== "lesson") || reset.steps[0], [reset]);
  const [kept, setKept] = useState(false);
  const rate = (r: Rating) => { setRating(r); if (keep) planApi.feedback(keep.itemKey, r, reset.id).catch(() => {}); };
  const a = areaOf(reset.area);
  const kl = keep ? stepLook(keep) : null;
  return (
    <div className="tn dark tp-page">
      <div className="tp-col body">
        <div className="dn-top"><button className="pl-x" onClick={onHome} aria-label="Close"><Ms>close</Ms></button></div>
        <div className="dn-art"><em className="dst sa">✦</em><em className="dst sb">✦</em><em className="dst sc2">✦</em><em className="dst sd2">✦</em><span className="dn-moon">{a.emoji}</span></div>
        <div className="dn-tag">Reset done</div>
        <h2 className="dn-h">Nice work, {name}</h2>
        <p className="dn-p">You finished all {reset.steps.length} steps of {reset.title}.</p>
        {streak && (
          <div className="dn-streak"><span className="fl">🔥</span><div><b>{streak.days} day streak</b><small>One more reset tomorrow keeps it going</small></div></div>
        )}
        <div className="dn-q">
          <b>Did this help?</b>
          <div className="dn-opts">
            {([["not_really", "😕", "Not really"], ["a_little", "🙂", "A little"], ["a_lot", "😌", "A lot"]] as [Rating, string, string][]).map(([k, e, t]) => (
              <button key={k} className={rating === k ? "on" : ""} onClick={() => rate(k)}>{e}<small>{t}</small></button>
            ))}
          </div>
        </div>
        {keep && kl && (
          <div className="dn-save">
            <span className="pl-b" style={{ ["--tint" as string]: kl.tint } as React.CSSProperties}>{kl.emoji}</span>
            <div><b>Keep {keep.title}?</b><small>{kept ? "Saved. Add it to your kit from Saved." : "Save it, or add it to your Reset Kit"}</small></div>
            <button className="dn-hb" aria-label="Save" onClick={() => { if (!kept) { setKept(true); planApi.save(keep.itemKey, keep.kind, keep.title).catch(() => setKept(false)); } }}>
              <Ms f>{kept ? "favorite" : "favorite_border"}</Ms>
            </button>
          </div>
        )}
        <button className="dn-home" onClick={onHome}>Back to home</button>
      </div>
    </div>
  );
}

export default function ResetPlayer() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { userName } = useAuth();
  const [reset, setReset] = useState<Reset | null>(null);
  const [err, setErr] = useState("");
  const [cur, setCur] = useState(0);
  const [played, setPlayed] = useState<Record<number, number>>({});
  const [leave, setLeave] = useState(false);
  const [busy, setBusy] = useState(false);
  const [doneStreak, setDoneStreak] = useState<Streak | null | undefined>(undefined);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const started = useRef(Date.now());

  useEffect(() => {
    planApi.home().then((h) => {
      const r = h.today;
      if (!r || r.id !== id) { setErr("This reset is not available any more. Today's reset is on your home."); return; }
      setReset(r);
      const first = r.steps.findIndex((s) => !s.done);
      setCur(first < 0 ? 0 : first);
    }).catch((e) => setErr(errText(e, "We could not load this reset. Please try again.")));
    planApi.saved().then((s) => setSavedKeys(new Set(s.items.map((i) => i.itemKey)))).catch(() => {});
  }, [id]);

  useEffect(() => { started.current = Date.now(); }, [cur]);

  const home = () => navigate("/dashboard");

  if (doneStreak !== undefined && reset) return <Done reset={reset} streak={doneStreak} name={userName || "there"} onHome={home} />;

  if (!reset) {
    return (
      <div className="tn dark tp-page">
        <div className="tp-col body tp-msg">
          {err ? <><p>{err}</p><button className="dn-home" onClick={home}>Back to home</button></> : <p>Loading your reset</p>}
        </div>
      </div>
    );
  }

  const step = reset.steps[cur];
  const look = stepLook(step);
  const last = cur === reset.steps.length - 1;
  const nextStep = reset.steps[cur + 1];
  const navy = look.player === "audio";
  const isSaved = savedKeys.has(step.itemKey);

  const toggleSave = () => {
    const next = new Set(savedKeys);
    if (isSaved) { next.delete(step.itemKey); planApi.unsave(step.itemKey).catch(() => {}); }
    else { next.add(step.itemKey); planApi.save(step.itemKey, step.kind, step.title).catch(() => {}); }
    setSavedKeys(next);
  };

  const finish = async () => {
    setBusy(true);
    try {
      const r = await planApi.finish(reset.id);
      setReset(r.today || { ...reset, status: "done" });
      setDoneStreak(r.streak || null);
    } catch (e) { setErr(errText(e, "We could not save that. Please try again.")); }
    setBusy(false);
  };

  const next = async () => {
    setBusy(true); setErr("");
    try {
      const sec = played[cur] ?? Math.round((Date.now() - started.current) / 1000);
      const r = await planApi.step(reset.id, step.index, Math.min(sec, stepSec(step) || sec));
      setReset(r && r.steps ? r : { ...reset, steps: reset.steps.map((s, i) => (i === cur ? { ...s, done: true } : s)) });
      setBusy(false);
      if (last) await finish(); else setCur(cur + 1);
    } catch (e) { setErr(errText(e, "We could not save that step. Please try again.")); setBusy(false); }
  };
  const skip = () => { if (last) finish(); else setCur(cur + 1); };

  return (
    <div className={`tn dark p2 tp-page${navy ? " navy" : ""}${step.kind === "sleep_meditation" ? " snd" : ""}`}>
      <div className="tp-col body">
        <div className="p2-top">
          <button className="pl-x" onClick={() => setLeave(true)} aria-label="Close"><Ms>close</Ms></button>
          <div className="p2-tt"><small>Today's reset</small><b>{reset.title}</b></div>
          <button className="pl-x" onClick={toggleSave} aria-label="Save this step"><Ms f={isSaved}>{isSaved ? "favorite" : "favorite_border"}</Ms></button>
        </div>
        <div className="p2-path">
          <i className="p2-line" style={{ ["--w" as string]: `${(cur / Math.max(1, reset.steps.length - 1)) * 100}%` } as React.CSSProperties} />
          {reset.steps.map((s, i) => {
            const l = stepLook(s);
            return (
              <button key={s.index} className={`p2-s ${i === cur ? "c" : s.done ? "d" : ""}`} onClick={() => setCur(i)}>
                <span className="rp-b" style={{ ["--tint" as string]: l.tint } as React.CSSProperties}>{l.emoji}</span>
                {s.done && i !== cur && <i className="p2-ok"><Ms f>check</Ms></i>}
                <small>{l.label}</small>
              </button>
            );
          })}
        </div>
        <div className="p2-of">Step {cur + 1} of {reset.steps.length} · {look.label} · {mins(stepSec(step))}</div>

        {look.player === "video" && <VideoStep key={cur} step={step} onPlayed={(sec) => setPlayed({ ...played, [cur]: Math.round(sec) })} />}
        {look.player === "audio" && <AudioStep key={cur} step={step} saved={isSaved} onSave={toggleSave} onPlayed={(sec) => setPlayed({ ...played, [cur]: Math.round(sec) })} onPrev={() => setCur(Math.max(0, cur - 1))} onNext={skip} />}
        {look.player === "lesson" && <LessonStep step={step} onOpened={() => setPlayed({ ...played, [cur]: stepSec(step) })} />}

        {look.player === "video" && <p className="p2-why"><Ms f>favorite</Ms>{reset.reason}</p>}
        {nextStep && look.player !== "audio" && (
          <div className="p2-up">
            <span className="rp-b" style={{ ["--tint" as string]: stepLook(nextStep).tint } as React.CSSProperties}>{stepLook(nextStep).emoji}</span>
            <div><small>Up next</small><b>{nextStep.title}</b></div>
            <em>{mins(stepSec(nextStep))}</em>
          </div>
        )}
        {err && <p className="tp-err">{err}</p>}
        <div className="p2-foot">
          <button className="p2-skip" onClick={skip} disabled={busy}>Skip</button>
          <button className={`p2-next${played[cur] !== undefined || look.player === "lesson" || step.done ? "" : " dim"}`} onClick={next} disabled={busy}>
            {last ? <>Finish reset<Ms>check</Ms></> : <>Next step<Ms>arrow_forward</Ms></>}
          </button>
        </div>
      </div>

      {leave && (
        <>
          <div className="p2-dimbg" onClick={() => setLeave(false)} />
          <div className="p2-sheet">
            <i className="sh-grab" />
            <span className="p2-shi">{areaOf(reset.area).emoji}</span>
            <h3>Leave this reset?</h3>
            <p>You are on step {cur + 1} of {reset.steps.length}. We keep your place, so you can pick up from here later today.</p>
            <div className="p2-sha">
              <button className="stay" onClick={() => setLeave(false)}>Keep going</button>
              <button className="go" onClick={home}>Leave for now</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
