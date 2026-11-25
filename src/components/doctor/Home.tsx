// Home: your day, number cards, today's sessions with Accept and Reschedule, Needs you, then analytics.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck, Plus, Users, FileText, ClipboardList, Ticket, Flag, Moon, CalendarClock, ChevronRight, Check, ArrowRight } from "lucide-react";
import api from "@/utils/api";
import { useShell, Pill, TeenAv } from "./DoctorShell";
import { useApptActions, ApptButtons } from "./apptActions";
import { GroupBars, LineDots } from "./charts";
import { Appt, Summary, SummaryTeen, APPT_STATUS, STATUS, ago, firstName, fmtTime, greeting, sameDay, shortName, untilText, plural, MEASURES } from "./lib";

export const FREE_CODES = 5;

export function PhqChange({ t }: { t: Pick<SummaryTeen, "phq9" | "rounds"> }) {
  const { first, latest } = t.phq9;
  if (t.rounds < 2 || first == null || latest == null) return <Pill k="grey">First round</Pill>;
  const d = latest - first;
  // Lower PHQ 9 is better.
  if (d < 0) return <Pill k="ok">Better by {-d}</Pill>;
  if (d === 0) return <Pill k="plum">No change</Pill>;
  return <Pill k="no">Up by {d}</Pill>;
}
export const learnText = (l: SummaryTeen["learn"]) => (l.currentWeek ? `Week ${l.currentWeek}` : "Not started");

const RANGES = [7, 30, 90];

export default function Home() {
  const navigate = useNavigate();
  const { profile, home } = useShell();
  const [appts, setAppts] = useState<{ upcoming: Appt[]; previous: Appt[] } | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [days, setDays] = useState(30);

  const loadAppts = useCallback(() => {
    api.get("/doctors/appointments")
      .then((r) => setAppts({ upcoming: r.data?.data?.upcoming_appointments || [], previous: r.data?.data?.previous_appointments || [] }))
      .catch(() => setAppts({ upcoming: [], previous: [] }));
  }, []);
  useEffect(() => { loadAppts(); }, [loadAppts]);
  useEffect(() => {
    api.get(`/doctors/analytics/summary?days=${days}`).then((r) => setSummary(r.data?.data || null)).catch(() => setSummary(null));
  }, [days]);
  const act = useApptActions(loadAppts);

  const now = new Date();
  const live = (a: Appt) => a.status === "PENDING" || a.status === "CONFIRMED";
  const requests = (appts?.upcoming || []).filter((a) => a.status === "PENDING");
  const today = useMemo(() => [...(appts?.previous || []), ...(appts?.upcoming || [])]
    .filter((a) => live(a) && sameDay(new Date(a.preferredTime), now))
    .sort((a, b) => +new Date(a.preferredTime) - +new Date(b.preferredTime)), [appts]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = (appts?.upcoming || []).filter(live).sort((a, b) => +new Date(a.preferredTime) - +new Date(b.preferredTime))[0];
  const toSend = summary?.needsYou.reportsToRelease ?? 0;
  const made = profile?.freeReferralsGenerated ?? 0;
  const left = Math.max(0, FREE_CODES - made);

  const parts: string[] = [];
  if (requests.length) parts.push(plural(requests.length, "request") + " to answer");
  if (today.length) parts.push(plural(today.length, "session"));
  if (toSend) parts.push(plural(toSend, "report") + " to send");
  const line = parts.length ? parts.slice(0, -1).join(", ") + (parts.length > 1 ? " and " : "") + parts[parts.length - 1] + "." : "Nothing is waiting for you right now.";
  const dateK = `${now.toLocaleDateString("en-GB", { weekday: "short" })} ${now.getDate()} ${now.toLocaleDateString("en-GB", { month: "short" })} ${now.getFullYear()}`;

  const needs = summary ? [
    { icon: FileText, t: "Reports to send", s: "All 5 check ins done, short report not sent yet", n: summary.needsYou.reportsToRelease, k: "warn", to: "/patients?tab=reports&show=notsent" },
    { icon: Flag, t: "PHQ 9 high this week", s: "A score of 15 or more", n: summary.needsYou.phqHighThisWeek, k: "no", to: "/patients?show=needs_you" },
    { icon: Moon, t: "Quiet for 14 days", s: "No activity of any kind", n: summary.needsYou.quiet14Days, k: "plum", to: "/patients?show=quiet" },
    { icon: CalendarClock, t: "Assessment ready to enable", s: "Mid at 4 weeks, Ending at 8 weeks", n: summary.needsYou.assessmentReady ?? 0, k: "plum", to: "/patients" },
  ] : [];

  const roundSets = (summary?.rounds || []).filter((r) => r.teens > 0);
  const cols = roundSets.length >= 3 ? ["#E7DDF0", "#C9A3DA", "#704180"] : ["#C9A3DA", "#704180"];
  const phqByRound = [0, 1, 2].map((i) => {
    const v = (summary?.teensList || []).map((t) => t.phq9Trend[i]).filter((x): x is number => x != null);
    return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
  }).filter((x): x is number => x != null);

  return (
    <div>
      {/* Your day */}
      <div className="zx">
        <i className="gl g1" /><i className="gl g2" /><i className="gl g3" />
        <div className="zx-in">
          <div>
            <span className="zx-k">{dateK} · {greeting()}</span>
            <h2>{firstName(profile?.name) || "Welcome"}, {today.length === 0 && requests.length === 0 ? "you have a calm day" : "here is your day"}</h2>
            <p>{line}</p>
            <div className="zx-b">
              <button className="zb w" onClick={() => navigate("/appointments/set-availability")}><CalendarCheck />Set availability</button>
              <button className="zb wg" onClick={() => navigate("/referred-patients")}><Plus />Generate a code</button>
            </div>
          </div>
          <div className="zx-next">
            {next ? (
              <>
                <small>Next session · {untilText(next.preferredTime)}</small>
                <div className="zx-p">
                  <span className="zx-av">{shortName(next.user?.name).split(" ").map((s) => s[0]).join("")}</span>
                  <div><b>{shortName(next.user?.name)}</b><em>{sameDay(new Date(next.preferredTime), now) ? "" : `${new Date(next.preferredTime).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} · `}{fmtTime(next.preferredTime)} · 30 min</em></div>
                </div>
                <p>{next.status === "PENDING" ? "Pending, waiting for you" : "Confirmed"}</p>
                <div className="zx-nb">
                  {next.status === "PENDING" ? (
                    <>
                      <button className="w" disabled={act.busy === next.id} onClick={() => act.accept(next)}><Check />Accept</button>
                      <button disabled={act.busy === next.id} onClick={() => act.askReschedule(next)}><CalendarClock />Reschedule</button>
                    </>
                  ) : (
                    <button className="w" onClick={() => navigate(`/patients/${next.userId}`)}><ArrowRight />Open teen</button>
                  )}
                </div>
              </>
            ) : (
              <>
                <small>Next session</small>
                <p style={{ marginTop: 6 }}>No sessions booked yet. Teens can book the times you open.</p>
              </>
            )}
          </div>
          <div className="zx-t3">
            <div><b>{appts ? requests.length : ""}</b><small>Requests</small></div>
            <div><b>{appts ? today.length : ""}</b><small>Sessions today</small></div>
            <div><b>{summary ? toSend : ""}</b><small>Reports to send</small></div>
          </div>
        </div>
      </div>

      {/* Number cards */}
      <div className="zg zg4">
        <button className="zc zst" onClick={() => navigate("/patients")}>
          <span className="ic"><Users /></span>
          <div><small>Teens</small><b>{home?.totalReferredPatients ?? summary?.teens ?? ""}</b><em>Linked through your codes</em></div>
        </button>
        <button className="zc zst" onClick={() => navigate("/patients?tab=reports")}>
          <span className="ic bl"><FileText /></span>
          <div><small>Reports ready</small><b>{home?.reportsGeneratedCount ?? ""}</b><em>{summary ? `${toSend} not sent yet` : ""}</em></div>
        </button>
        <button className="zc zst" onClick={() => navigate("/appointments")}>
          <span className="ic am"><ClipboardList /></span>
          <div><small>Pending appointments</small><b>{home?.pendingAppointmentsCount ?? ""}</b><em>Waiting for you</em></div>
        </button>
        <button className="zc zst" onClick={() => navigate("/referred-patients")}>
          <span className="ic gr"><Ticket /></span>
          <div><small>Free codes made</small><b>{profile ? `${Math.min(made, FREE_CODES)} of ${FREE_CODES}` : ""}</b><em>{profile ? (left ? `${plural(left, "free code")} left` : "All free codes made") : ""}</em></div>
        </button>
      </div>

      {/* Today's sessions and Needs you */}
      <div className="zg zg21 mt">
        <div className="zc">
          <h4>Today's sessions<button className="lnk" onClick={() => navigate("/appointments")}>All appointments</button></h4>
          {!appts ? <div className="zempty">Loading</div> : today.length === 0 ? <div className="zempty">No sessions today.</div> : (
            <>
              <div className="ztable ztw">
                <table className="zt">
                  <thead><tr><th>Teen</th><th>Time</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {today.map((a) => (
                      <tr key={a.id} className="click" onClick={() => navigate(`/patients/${a.userId}`)}>
                        <td><div className="zrow"><TeenAv id={a.userId} name={a.user?.name || ""} /><b>{shortName(a.user?.name)}</b></div></td>
                        <td>{fmtTime(a.preferredTime)}</td>
                        <td><Pill k={APPT_STATUS[a.status]?.[1]}>{APPT_STATUS[a.status]?.[0] || a.status}</Pill></td>
                        <td className="r"><span className="act">{a.status === "PENDING" ? <ApptButtons a={a} act={act} /> : <button className="zb g sm">Open teen</button>}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="zlist">
                {today.map((a) => (
                  <div key={a.id} className="zli wrap" onClick={() => navigate(`/patients/${a.userId}`)}>
                    <TeenAv id={a.userId} name={a.user?.name || ""} />
                    <div><b>{shortName(a.user?.name)}</b><small>Today · {fmtTime(a.preferredTime)} · 30 min</small></div>
                    <Pill k={APPT_STATUS[a.status]?.[1]}>{APPT_STATUS[a.status]?.[0] || a.status}</Pill>
                    {a.status === "PENDING" && <div className="acts"><ApptButtons a={a} act={act} size="" /></div>}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="zc">
          <h4>Needs you</h4>
          {!summary ? <div className="zempty">Loading</div> : needs.map((n) => (
            <button key={n.t} className="zneed" onClick={() => navigate(n.to)}>
              <span className="i"><n.icon /></span>
              <span>{n.t}<small>{n.s}</small></span>
              <Pill k={n.n ? n.k : "grey"}>{n.n}</Pill>
              <ChevronRight className="ch" />
            </button>
          ))}
        </div>
      </div>

      {/* Analytics */}
      <div className="zd-h" style={{ margin: "26px 0 12px" }}>
        <div><h1 style={{ fontSize: 18 }}>Analytics</h1><p>{summary ? `Your ${plural(summary.teens, "teen")} · last ${days} days` : "Your teens"}</p></div>
        <div className="r"><div className="zchips">{RANGES.map((d) => <button key={d} className={d === days ? "on" : ""} onClick={() => setDays(d)}>{d} days</button>)}</div></div>
      </div>
      {!summary ? <div className="zc zempty">Analytics are not available right now.</div> : (
        <>
          <div className="zg zg5">
            <Kpi l="Active this week" v={`${summary.kpis.activeThisWeek}`} d={`${Math.round(summary.kpis.activePct)}% of teens`} />
            <Kpi l="Assessment rounds" v={`${summary.kpis.roundsDone}`} d={`finished in ${days} days`} />
            <Kpi l="In ZenomiLearn" v={`${summary.kpis.inLearn}`} d={summary.kpis.avgLearnWeek != null ? `avg week ${summary.kpis.avgLearnWeek}` : "no weeks yet"} />
            <Kpi l="Mindfulness" v={`${summary.kpis.mindfulnessMinutes.toLocaleString("en-US")} min`} d={`${summary.kpis.mindfulnessChange >= 0 ? "+" : ""}${summary.kpis.mindfulnessChange} vs before`} />
            <Kpi l="Avg sleep" v={summary.kpis.avgSleepHours != null ? `${summary.kpis.avgSleepHours} h` : "No logs"} d={summary.kpis.sleepChange != null ? `${summary.kpis.sleepChange >= 0 ? "+" : ""}${summary.kpis.sleepChange} h` : "no change data"} />
          </div>
          <div className="zg zg2 mt">
            <div className="zc">
              <h4>Average wellbeing score across your teens<small>out of 100, higher is better</small></h4>
              {roundSets.length === 0 ? <div className="zempty">No finished rounds yet.</div> : (
                <>
                  <GroupBars labels={MEASURES.map((m) => (m === "Emotional" ? "Emotional" : m))} sets={roundSets.map((r) => MEASURES.map((m) => r.averages[m] ?? null))} cols={cols.slice(-roundSets.length)} />
                  <div className="zlg">{roundSets.map((r, i) => <span key={r.round}><i style={{ background: cols.slice(-roundSets.length)[i] }} />Round {r.round}</span>)}</div>
                  <div className="zlg">PHQ 9 and GAD 7 are turned into the same 0 to 100 scale as the reports, so a higher bar means fewer symptoms.</div>
                </>
              )}
            </div>
            <div className="zc">
              <h4>Journey of your teens</h4>
              <div className="zfun">
                {summary.journey.map((j) => {
                  const p = summary.teens ? Math.round((j.teens / summary.teens) * 100) : 0;
                  return (
                    <div key={j.step} className="st">
                      <span>{j.step === "All 5 assessments" ? "5 check ins" : j.step}</span>
                      <div className="bar"><div className="fb" style={{ width: `${Math.max(p, 8)}%` }}>{j.teens}</div></div>
                      <b>{p}%</b>
                    </div>
                  );
                })}
              </div>
              {phqByRound.length >= 2 && (
                <div className="hide-d" style={{ marginTop: 12 }}>
                  <h4>PHQ 9 across your teens<small>lower is better</small></h4>
                  <LineDots data={phqByRound} labels={phqByRound.map((_, i) => `Round ${i + 1}`)} mx={Math.max(13, ...phqByRound) * 1.15} />
                </div>
              )}
            </div>
          </div>
          <div className="zc mt">
            <h4>Your teens<button className="lnk" onClick={() => navigate("/patients")}>All teens</button></h4>
            <TeenTable teens={summary.teensList.slice(0, 5)} />
          </div>
        </>
      )}
      {act.modal}
    </div>
  );
}

function Kpi({ l, v, d }: { l: string; v: string; d: string }) {
  return <div className="zc zkpi"><div className="l">{l}</div><div className="v">{v}</div><div className="d n">{d}</div></div>;
}

export function TeenTable({ teens, ages }: { teens: SummaryTeen[]; ages?: Record<string, number | null> }) {
  const navigate = useNavigate();
  if (!teens.length) return <div className="zempty">No teens yet. Share a referral code to invite your first teen.</div>;
  return (
    <>
      <div className="ztable ztw">
        <table className="zt">
          <thead><tr><th>Teen</th><th>Rounds</th><th>PHQ 9 now</th><th>Since Round 1</th><th>ZenomiLearn</th><th>Last active</th><th>Status</th><th /></tr></thead>
          <tbody>
            {teens.map((t) => (
              <tr key={t.userId} className="click" onClick={() => navigate(`/patients/${t.userId}`)}>
                <td><div className="zrow"><TeenAv id={t.userId} name={t.name} /><div><b>{shortName(t.name)}</b>{ages?.[t.userId] != null && <div style={{ fontSize: 11.5, color: "#6B6076" }}>{ages[t.userId]} years</div>}</div></div></td>
                <td>{Math.min(t.rounds, 3)} of 3</td>
                <td><b>{t.phq9.latest ?? ""}</b></td>
                <td><PhqChange t={t} /></td>
                <td>{learnText(t.learn)}</td>
                <td>{ago(t.lastActive)}</td>
                <td><Pill k={STATUS[t.status][1]}>{STATUS[t.status][0]}</Pill></td>
                <td style={{ color: "#B9AFC0" }}><ChevronRight className="lc" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="zlist">
        {teens.map((t) => (
          <div key={t.userId} className="zli" onClick={() => navigate(`/patients/${t.userId}`)}>
            <TeenAv id={t.userId} name={t.name} />
            <div><b>{shortName(t.name)}</b><small>{learnText(t.learn)}{t.phq9.latest != null ? ` · PHQ 9 now ${t.phq9.latest}` : ""}</small></div>
            <PhqChange t={t} />
          </div>
        ))}
      </div>
    </>
  );
}
