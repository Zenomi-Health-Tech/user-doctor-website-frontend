// One teen: Assessments (Starting, Mid, Ending with their Enable step), rounds and scores, both reports,
// Assign course, the Analytics tab and the Details tab.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, GraduationCap, Hourglass, CalendarClock, PlayCircle, Bed, CalendarX, Zap, Smartphone } from "lucide-react";
import api from "@/utils/api";
import { useShell, Loading, Modal, Pill } from "./DoctorShell";
import { GroupBars, VBars, WeekDots } from "./charts";
import { ReportLinks } from "./Teens";
import {
  CHECKS, Cycle, MEASURES, Measure, NextRound, RefCode, Stage, StageRow, STATUS, TeenDetailData, TeenUser,
  ageFrom, ago, band, errMsg, fmtDay, fmtShort, initials, measureOf, plural,
} from "./lib";

interface Round { n: number; cycle: Cycle; raw: Partial<Record<Measure, number>>; well: Partial<Record<Measure, number>> }

/** Wellbeing out of 100, higher is better: the same rule as the analytics service (Emotional is already higher is better). */
function toRounds(tests: Cycle[]): Round[] {
  return [...tests].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)).map((c, i) => {
    const raw: Partial<Record<Measure, number>> = {};
    const well: Partial<Record<Measure, number>> = {};
    Object.entries(c.rawScores || {}).forEach(([k, v]) => {
      const m = measureOf(k);
      if (!m || v == null) return;
      raw[m] = v;
      const pct = Math.max(0, Math.min(100, (v / CHECKS[m].max) * 100));
      well[m] = Math.round(m === "Emotional" ? pct : 100 - pct);
    });
    return { n: i + 1, cycle: c, raw, well };
  });
}

const STAGE_NAME: Record<Stage, string> = { Starting: "Starting assessment", Mid: "Mid assessment", Ending: "Ending assessment" };

export default function TeenDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { toast } = useShell();
  const [teen, setTeen] = useState<TeenUser | null | undefined>(undefined);
  const [an, setAn] = useState<TeenDetailData | null>(null);
  const [next, setNext] = useState<NextRound | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [tab, setTab] = useState<"Rounds" | "Analytics" | "Details">("Rounds");
  const [sel, setSel] = useState<number | null>(null);
  const [ask, setAsk] = useState<"enable" | "course" | null>(null);
  const [busy, setBusy] = useState(false);

  const loadTeen = useCallback(() => {
    api.get(`/doctors/user?userId=${encodeURIComponent(id)}`).then((r) => setTeen(r.data?.data || null)).catch(() => setTeen(null));
  }, [id]);
  const loadNext = useCallback(() => {
    // If this fails the Assessments block stays hidden.
    api.get(`/doctors/user/next-round?userId=${encodeURIComponent(id)}`).then((r) => setNext(r.data?.data || null)).catch(() => setNext(null));
  }, [id]);
  useEffect(() => {
    loadTeen(); loadNext();
    api.get(`/doctors/analytics/teen/${encodeURIComponent(id)}?days=30`).then((r) => setAn(r.data?.data || null)).catch(() => setAn(null));
    api.get("/doctors/referral-code").then((r) => {
      const c = (r.data?.data || []).find((x: RefCode) => x.user?.id === id);
      setCode(c?.referralCode || null);
    }).catch(() => {});
  }, [id, loadTeen, loadNext]);

  const rounds = useMemo(() => toRounds(teen?.tests || []), [teen]);
  const cur = rounds.find((r) => r.n === sel) || rounds[rounds.length - 1];
  const prev = cur ? rounds.find((r) => r.n === cur.n - 1) : undefined;
  const first = rounds[0];

  if (teen === undefined) return <Loading />;
  if (teen === null) {
    return (
      <div>
        <button className="zd-back" onClick={() => navigate("/patients")}><ArrowLeft className="lc" />Teens</button>
        <div className="zc zempty">This teen could not be found, or is not linked to you.</div>
      </div>
    );
  }

  const name = teen.name;
  const fname = name.split(" ")[0];
  const age = an?.teen.age ?? ageFrom(teen.dob);
  const status = an?.teen.status;
  const latest = rounds[rounds.length - 1];
  const sub = [age != null ? `${age}` : "", `joined ${fmtShort(teen.createdAt)}`, an ? `last active ${ago(an.teen.lastActive).toLowerCase()}` : ""].filter(Boolean).join(" · ");

  const enable = async () => {
    setBusy(true);
    try {
      const r = await api.post(`/doctors/user/enable-assessment?userId=${encodeURIComponent(id)}`);
      if (r.data?.data) setNext(r.data.data); else loadNext();
      toast(`${next && next.state === "ready" ? STAGE_NAME[next.stage] : "Assessment"} enabled. ${fname} can take the five check ins now.`);
      setAsk(null);
      loadTeen();
    } catch (e) {
      const d = (e as { response?: { status?: number; data?: { data?: NextRound } } })?.response;
      if (d?.status === 409 && d.data?.data) setNext(d.data.data);
      toast(errMsg(e, "Could not enable the assessment. Please try again."), true);
      setAsk(null);
    } finally { setBusy(false); }
  };
  const assignCourse = async () => {
    setBusy(true);
    try {
      const r = await api.post(`/doctors/assign-course?userId=${encodeURIComponent(id)}`);
      toast(r.data?.message && /already/i.test(r.data.message) ? `${fname} already has every course.` : `Course assigned. ${fname} sees it in ZenomiLearn.`);
      setTeen({ ...teen, isCourseAssigned: true });
      setAsk(null);
    } catch (e) {
      toast(errMsg(e, "Could not assign the course. Please try again."), true);
    } finally { setBusy(false); }
  };

  const details = (
    <div className="zdl">
      <span>Email</span><b>{teen.email || "Not given"}</b>
      <span>Phone</span><b>{teen.phoneNumber ? `${teen.countryCode || ""} ${teen.phoneNumber}`.trim() : "Not given"}</b>
      <span>Date of birth</span><b>{teen.dob ? `${fmtDay(teen.dob)}${age != null ? ` (${age})` : ""}` : "Not given"}</b>
      <span>Gender</span><b>{teen.gender ? teen.gender.charAt(0) + teen.gender.slice(1).toLowerCase() : "Not given"}</b>
      {code && <><span>Joined with code</span><b className="zcode">{code}</b></>}
      <span>Joined</span><b>{fmtDay(teen.createdAt)}</b>
      {latest && <><span>Check ins this round</span><b>{latest.cycle.testsCompleted} of 5 done</b></>}
      <span>ZenomiLearn course</span><b>{teen.isCourseAssigned ? "Assigned" : "Not assigned yet"}</b>
    </div>
  );

  return (
    <div>
      <button className="zd-back" onClick={() => navigate("/patients")}><ArrowLeft className="lc" />Teens</button>
      <div className="zth">
        <div className="zth-top">
          <span className="zd-av xl">{initials(name)}</span>
          <div style={{ minWidth: 0 }}>
            <h2>{name}</h2>
            <p>{sub}</p>
            <div className="zrow" style={{ gap: 6, marginTop: 6, flexWrap: "wrap" }}>
              {status && <Pill k={STATUS[status][1]}>{STATUS[status][0]}</Pill>}
              {latest && latest.cycle.testsCompleted >= 5 && <Pill k={latest.cycle.shortReportReleased ? "grey" : "warn"}>Round {latest.n} report {latest.cycle.shortReportReleased ? "sent" : "not sent"}</Pill>}
            </div>
          </div>
          <div className="zth-r">
            {teen.isCourseAssigned ? <Pill k="ok">Course assigned</Pill> : <button className="zb p" onClick={() => setAsk("course")}><GraduationCap />Assign course</button>}
          </div>
        </div>
        <div className="ztabs">
          {(["Rounds", "Analytics", "Details"] as const).map((t) => <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}
        </div>
      </div>

      {next && <Assessments next={next} onEnable={() => setAsk("enable")} />}

      {tab === "Rounds" && (
        rounds.length === 0 ? <div className="zc zempty mt">{fname} has not finished any check ins yet.</div> : (
          <>
            <div className="zg zg2 mt">
              <div className="zc">
                <h4>Wellness by check in<small>out of 100, higher is better</small></h4>
                <div className="zchips" style={{ marginBottom: 8 }}>
                  {rounds.map((r) => <button key={r.n} className={cur?.n === r.n ? "on" : ""} onClick={() => setSel(r.n)}>Round {r.n} · {fmtShort(r.cycle.createdAt)}</button>)}
                </div>
                <GroupBars
                  labels={MEASURES.map((m) => (m === "Emotional" ? "Emotional" : CHECKS[m].label))}
                  sets={[...(prev ? [MEASURES.map((m) => prev.well[m] ?? null)] : []), MEASURES.map((m) => cur.well[m] ?? null)]}
                  cols={prev ? ["#C9A3DA", "#704180"] : ["#704180"]}
                />
                <div className="zlg">{prev && <span><i style={{ background: "#C9A3DA" }} />Round {prev.n}</span>}<span><i style={{ background: "#704180" }} />Round {cur.n}</span></div>
              </div>
              <div className="zc hide-m"><h4>Contact and details</h4>{details}</div>
            </div>
            <div className="zc mt">
              <h4>Scores, Round {cur.n}<small>{cur.cycle.testsCompleted} of 5 check ins done</small></h4>
              <div className="ztable ztw">
                <table className="zt">
                  <thead><tr><th>Check in</th><th>Raw score</th><th>Out of 100</th><th>Level</th><th>Since Round 1</th></tr></thead>
                  <tbody>
                    {MEASURES.filter((m) => cur.raw[m] != null).map((m) => {
                      const [lv, k] = band(m, cur.raw[m]!);
                      return (
                        <tr key={m}>
                          <td><div className="zrow"><span className="sct" style={{ ["--t" as string]: CHECKS[m].tint } as React.CSSProperties}>{CHECKS[m].emoji}</span><b>{CHECKS[m].label}</b></div></td>
                          <td>{cur.raw[m]} of {CHECKS[m].max}</td>
                          <td><b>{cur.well[m]}</b></td>
                          <td><Pill k={k}>{lv}</Pill></td>
                          <td><Since m={m} cur={cur} first={first} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="zlist">
                {MEASURES.filter((m) => cur.raw[m] != null).map((m) => {
                  const [lv, k] = band(m, cur.raw[m]!);
                  return (
                    <div key={m} className="zli">
                      <span className="sct" style={{ ["--t" as string]: CHECKS[m].tint } as React.CSSProperties}>{CHECKS[m].emoji}</span>
                      <div><b>{CHECKS[m].label}</b><small>Score {cur.raw[m]} of {CHECKS[m].max} · {cur.well[m]} out of 100</small></div>
                      <Pill k={k}>{lv}</Pill>
                    </div>
                  );
                })}
              </div>
              {Object.keys(cur.raw).length === 0 && <div className="zempty">No scores in this round yet.</div>}
              <div className="zrow" style={{ marginTop: 12, flexWrap: "wrap" }}>
                <ReportLinks c={cur.cycle} />
                <span className="zmut hide-m" style={{ marginLeft: "auto", fontSize: 12 }}>Reports open as PDF in a new tab</span>
              </div>
            </div>
          </>
        )
      )}

      {tab === "Analytics" && <TeenAnalytics an={an} rounds={rounds} />}
      {tab === "Details" && <div className="zc mt"><h4>Contact and details</h4>{details}</div>}

      {ask === "enable" && next?.state === "ready" && (
        <Modal onClose={() => setAsk(null)}>
          <h3>Enable the {next.stage.toLowerCase()} assessment?</h3>
          <p className="s">{fname} can then take the five check ins for the {next.stage.toLowerCase()} assessment, and gets a notification. Earlier scores and reports stay as they are.</p>
          <div className="ft">
            <button className="zb o" onClick={() => setAsk(null)}>Not now</button>
            <button className="zb p" disabled={busy} onClick={enable}><PlayCircle />Enable {next.stage.toLowerCase()} assessment</button>
          </div>
        </Modal>
      )}
      {ask === "course" && (
        <Modal onClose={() => setAsk(null)}>
          <h3>Assign the ZenomiLearn course?</h3>
          <p className="s">{fname} sees the course in ZenomiLearn in the app.</p>
          <div className="ft">
            <button className="zb o" onClick={() => setAsk(null)}>Cancel</button>
            <button className="zb p" disabled={busy} onClick={assignCourse}><GraduationCap />Assign course</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Since({ m, cur, first }: { m: Measure; cur: Round; first: Round }) {
  if (cur.n === 1) return <Pill k="grey">First round</Pill>;
  const a = first.well[m], b = cur.well[m];
  if (a == null || b == null) return <Pill k="grey">No score</Pill>;
  const d = b - a;
  if (d > 0) return <Pill k="ok">Better by {d}</Pill>;
  if (d < 0) return <Pill k="no">Lower by {-d}</Pill>;
  return <Pill k="plum">No change</Pill>;
}

function Assessments({ next, onEnable }: { next: NextRound; onEnable: () => void }) {
  const line = (s: StageRow) => {
    if (s.status === "done") return `Done ${fmtShort(s.finishedAt)}`;
    if (s.status === "in_progress") return s.testsLeft ? `In progress, ${plural(s.testsLeft, "test")} left` : "In progress";
    if (s.status === "ready") return "Ready to enable";
    return s.availableFrom ? `Opens ${fmtShort(s.availableFrom)}` : s.stage === "Mid" ? "Opens 4 weeks after the start" : "Opens 8 weeks after the start";
  };
  const ready = next.state === "ready" ? next.stage : null;
  return (
    <div className="zc mt">
      <h4>Assessments<small>{next.state === "done" ? "All three done" : "Starting, then Mid at 4 weeks and Ending at 8 weeks"}</small></h4>
      <div className="zstages">
        {next.stages.map((s, i) => (
          <div key={s.stage} className={`zstage ${s.status}`}>
            <span className="dot">{s.status === "done" ? <Check /> : s.status === "in_progress" ? <Hourglass /> : s.status === "ready" ? <PlayCircle /> : <CalendarClock />}</span>
            <div><b>{STAGE_NAME[s.stage]}</b><small>{line(s)}</small></div>
            {i < 2 && <i className="bar" />}
          </div>
        ))}
      </div>
      {ready && (
        <div className="zrow" style={{ marginTop: 12, flexWrap: "wrap" }}>
          <button className="zb p" onClick={onEnable}><PlayCircle />Enable {ready === "Mid" ? "mid" : "ending"} assessment</button>
          <span className="zmut" style={{ fontSize: 12 }}>Opens the five check ins for the teen.</span>
        </div>
      )}
    </div>
  );
}

function TeenAnalytics({ an, rounds }: { an: TeenDetailData | null; rounds: Round[] }) {
  if (!an) return <div className="zc zempty mt">Analytics for this teen are not available right now.</div>;
  const r1 = rounds[0], rl = rounds[rounds.length - 1];
  const delta = (m: Measure) => {
    if (!r1 || !rl || r1 === rl || r1.raw[m] == null || rl.raw[m] == null) return "First round";
    const d = rl.raw[m]! - r1.raw[m]!;
    return d < 0 ? `down ${-d} since Round 1` : d > 0 ? `up ${d} since Round 1` : "same as Round 1";
  };
  const short = an.sleep.nights.filter((n) => n.hours < 6.5).length;
  const mins = (s: number) => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min`; };
  const perWeek = an.mindfulness.perWeek.slice(-6);
  return (
    <>
      <div className="zg zg5 mt">
        <Kpi l="PHQ 9" v={rl?.raw["PHQ 9"] != null ? `${rl.raw["PHQ 9"]}` : "No score"} d={delta("PHQ 9")} />
        <Kpi l="GAD 7" v={rl?.raw["GAD 7"] != null ? `${rl.raw["GAD 7"]}` : "No score"} d={delta("GAD 7")} />
        <Kpi l="ZenomiLearn" v={an.learn.currentWeek ? `Week ${an.learn.currentWeek}` : "Not started"} d="of 8" />
        <Kpi l="Mindfulness" v={`${an.mindfulness.minutes} min`} d={plural(an.mindfulness.sessions, "session")} />
        <Kpi l="Sleep" v={an.sleep.avgHours != null ? `${an.sleep.avgHours} h` : "No logs"} d={`avg of ${plural(an.sleep.logs, "night")}`} />
      </div>
      <div className="zg zg2 mt">
        <div className="zc">
          <h4>Round 1 and Round {rl?.n ?? 1}<small>out of 100, higher is better</small></h4>
          {r1 && rl && r1 !== rl ? (
            <>
              <GroupBars labels={MEASURES.map((m) => (m === "Emotional" ? "Emotional" : CHECKS[m].label))} sets={[MEASURES.map((m) => r1.well[m] ?? null), MEASURES.map((m) => rl.well[m] ?? null)]} />
              <div className="zlg"><span><i style={{ background: "#C9A3DA" }} />Round 1</span><span><i style={{ background: "#704180" }} />Round {rl.n}</span></div>
            </>
          ) : <div className="zempty">A comparison shows once a second round is finished.</div>}
        </div>
        <div className="zc">
          <h4>ZenomiLearn<small>8 week programme</small></h4>
          <WeekDots done={an.learn.weeksDone} current={an.learn.currentWeek} pct={an.learn.currentPct} />
          <div className="zvx">
            <div><span>Lessons finished</span><b>{an.learn.lessonsDone}</b></div>
            <div><span>Avg module score</span><b>{an.learn.avgScore != null ? `${Math.round(an.learn.avgScore)}%` : "None yet"}</b></div>
            <div><span>Time in ZenomiLearn</span><b>{mins(an.learn.timeSec)}</b></div>
          </div>
        </div>
      </div>
      <div className="zg zg3 mt">
        <div className="zc">
          <h4>Sleep<small>last 30 days</small></h4>
          {an.sleep.logs === 0 ? <div className="zempty">No sleep logged in the last 30 days.</div> : (
            <>
              <div className="sslog">{plural(an.sleep.logs, "night")} logged</div>
              <SleepFact icon={<Bed className="lc" />} b={an.sleep.avgHours != null ? `${an.sleep.avgHours} h a night` : "No hours"} t="Average over the nights logged" />
              <SleepFact icon={<CalendarX className="lc" />} b={plural(short, "short night")} t="Under 6.5 hours" />
              {an.sleep.avgEnergy != null && <SleepFact icon={<Zap className="lc" />} b={`Energy ${an.sleep.avgEnergy} of 5`} t="Average energy logged" />}
              <SleepFact icon={<Smartphone className="lc" />} b={`Screens in bed ${plural(an.sleep.screensNights, "night")}`} t={`Caffeine ${plural(an.sleep.caffeineNights, "night")}`} />
            </>
          )}
        </div>
        <div className="zc">
          <h4>Mindfulness<small>minutes per week</small></h4>
          {perWeek.length === 0 ? <div className="zempty">No sessions in the last 30 days.</div> : <VBars data={perWeek.map((w) => w.minutes)} labels={perWeek.map((w) => fmtShort(w.week))} />}
          {an.mindfulness.favourite && <div className="zlg">Favourite: {an.mindfulness.favourite}</div>}
        </div>
        <div className="zc">
          <h4>Recent activity</h4>
          {an.timeline.length === 0 ? <div className="zempty">Nothing yet.</div> : (
            <div className="ztl">
              {an.timeline.slice(0, 6).map((e, i) => <div key={i} className={e.kind}><b>{e.title}</b> <small>{ago(e.at).toLowerCase()} · {e.detail}</small></div>)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function SleepFact({ icon, b, t }: { icon: React.ReactNode; b: string; t: string }) {
  return <div className="ss"><span className="ss-i">{icon}</span><div><b>{b}</b><small>{t}</small></div></div>;
}
function Kpi({ l, v, d }: { l: string; v: string; d: string }) {
  return <div className="zc zkpi"><div className="l">{l}</div><div className="v">{v}</div><div className="d n">{d}</div></div>;
}
