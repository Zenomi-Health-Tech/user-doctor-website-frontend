// Teens: every teen linked through this clinician's codes, and a Reports tab with every report of those teens.
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search, FileText, BookOpen } from "lucide-react";
import api from "@/utils/api";
import { Loading, Pill, TeenAv } from "./DoctorShell";
import { TeenTable } from "./Home";
import { ReferredTeen, Summary, ageFrom, fmtDay, shortName, STATUS, Status } from "./lib";

interface UserRow { id: string; name: string; email: string; dob: string | null; createdAt: string }

export default function Teens() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "reports" ? "reports" : "teens";
  const show = params.get("show") || "all";
  const [summary, setSummary] = useState<Summary | null | undefined>(undefined);
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [referred, setReferred] = useState<ReferredTeen[] | null | undefined>(undefined);
  const [q, setQ] = useState("");

  useEffect(() => {
    api.get("/doctors/analytics/summary?days=30").then((r) => setSummary(r.data?.data || null)).catch(() => setSummary(null));
    api.get("/doctors/all-users").then((r) => setUsers(r.data?.data || [])).catch(() => setUsers([]));
  }, []);
  useEffect(() => {
    if (tab === "reports" && referred === undefined) {
      api.get("/doctors/referred-patients").then((r) => setReferred(r.data?.data || [])).catch(() => setReferred(null));
    }
  }, [tab, referred]);

  const set = (k: string, v: string | null) => {
    const p = new URLSearchParams(params);
    if (v == null) p.delete(k); else p.set(k, v);
    setParams(p, { replace: true });
  };

  const ages = useMemo(() => Object.fromEntries((users || []).map((u) => [u.id, ageFrom(u.dob)])), [users]);
  const emails = useMemo(() => Object.fromEntries((users || []).map((u) => [u.id, (u.email || "").toLowerCase()])), [users]);
  const list = summary?.teensList || [];
  const count = (s: Status) => list.filter((t) => t.status === s).length;
  const needle = q.trim().toLowerCase();
  const rows = list
    .filter((t) => show === "all" || t.status === show)
    .filter((t) => !needle || t.name.toLowerCase().includes(needle) || (emails[t.userId] || "").includes(needle));

  // Reports: one row per finished round (all five check ins), newest first.
  const reports = useMemo(() => (referred || []).flatMap((t) => {
    const done = [...t.tests].filter((c) => c.testsCompleted >= 5).sort((a, b) => +new Date(a.updatedAt) - +new Date(b.updatedAt));
    return done.map((c, i) => ({ teen: t, cycle: c, round: i + 1 }));
  }).sort((a, b) => +new Date(b.cycle.updatedAt) - +new Date(a.cycle.updatedAt)), [referred]);
  const rshow = params.get("show") === "notsent" ? "notsent" : params.get("show") === "sent" ? "sent" : "all";
  const rrows = reports
    .filter((r) => rshow === "all" || (rshow === "sent" ? r.cycle.shortReportReleased : !r.cycle.shortReportReleased))
    .filter((r) => !needle || r.teen.name.toLowerCase().includes(needle));
  const notSent = reports.filter((r) => !r.cycle.shortReportReleased).length;

  const total = summary?.teens ?? users?.length ?? 0;

  return (
    <div>
      <div className="zd-h">
        <div><h1>Teens</h1><p>{tab === "reports" ? "Reports from your own teens only" : `${total} ${total === 1 ? "teen" : "teens"} linked to you through your codes`}</p></div>
      </div>
      <div className="ztabs">
        <button className={tab === "teens" ? "on" : ""} onClick={() => { setParams({}, { replace: true }); }}>All teens {summary || users ? total : ""}</button>
        <button className={tab === "reports" ? "on" : ""} onClick={() => setParams({ tab: "reports" }, { replace: true })}>Reports{referred ? ` ${reports.length}` : ""}</button>
      </div>

      {tab === "teens" ? (
        <>
          <div className="zfilt">
            <label className="zsearch"><Search className="lc" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" /></label>
            {summary && (
              <div className="zchips">
                <button className={show === "all" ? "on" : ""} onClick={() => set("show", null)}>All {list.length}</button>
                {(["needs_you", "quiet", "on_track"] as Status[]).map((s) => (
                  <button key={s} className={show === s ? "on" : ""} onClick={() => set("show", s)}>{STATUS[s][0]} {count(s)}</button>
                ))}
              </div>
            )}
          </div>
          {summary === undefined || users === null ? <Loading /> : summary ? (
            <div className="zc"><TeenTable teens={rows} ages={ages} /></div>
          ) : (
            // Analytics not reachable: the plain list from the teens endpoint.
            <div className="zc">
              {(users || []).filter((u) => !needle || u.name.toLowerCase().includes(needle) || (u.email || "").toLowerCase().includes(needle)).map((u) => (
                <PlainRow key={u.id} u={u} />
              ))}
              {(users || []).length === 0 && <div className="zempty">No teens yet. Share a referral code to invite your first teen.</div>}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="zfilt">
            <label className="zsearch"><Search className="lc" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reports by teen" /></label>
            <div className="zchips">
              <button className={rshow === "all" ? "on" : ""} onClick={() => set("show", null)}>All</button>
              <button className={rshow === "notsent" ? "on" : ""} onClick={() => set("show", "notsent")}>Not sent {referred ? notSent : ""}</button>
              <button className={rshow === "sent" ? "on" : ""} onClick={() => set("show", "sent")}>Sent</button>
            </div>
          </div>
          {referred === undefined ? <Loading /> : referred === null ? <div className="zc zempty">Reports could not be loaded. Please try again.</div> : (
            <div className="zc">
              {rrows.length === 0 ? <div className="zempty">No reports here yet. A report is ready once a teen finishes all 5 check ins.</div> : (
                <>
                  <div className="ztable ztw">
                    <table className="zt">
                      <thead><tr><th>Teen</th><th>Round</th><th>Date</th><th>Check ins</th><th>Status</th><th /></tr></thead>
                      <tbody>
                        {rrows.map((r) => (
                          <tr key={r.cycle.id + r.cycle.cycle}>
                            <td><TeenLink id={r.teen.id} name={r.teen.name} /></td>
                            <td>Round {r.round}</td>
                            <td>{fmtDay(r.cycle.updatedAt)}</td>
                            <td>5 of 5</td>
                            <td><Pill k={r.cycle.shortReportReleased ? "grey" : "warn"}>{r.cycle.shortReportReleased ? "Sent" : "Not sent"}</Pill></td>
                            <td className="r"><span className="act"><ReportLinks c={r.cycle} sm /></span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="zlist">
                    {rrows.map((r) => (
                      <div key={r.cycle.id + r.cycle.cycle} className="zli wrap">
                        <TeenAv id={r.teen.id} name={r.teen.name} />
                        <div><b>{shortName(r.teen.name)}</b><small>Round {r.round} · {fmtDay(r.cycle.updatedAt)}</small></div>
                        <Pill k={r.cycle.shortReportReleased ? "grey" : "warn"}>{r.cycle.shortReportReleased ? "Sent" : "Not sent"}</Pill>
                        <div className="acts"><ReportLinks c={r.cycle} /></div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function TeenLink({ id, name }: { id: string; name: string }) {
  const navigate = useNavigate();
  return (
    <button className="zrow" style={{ background: "none", border: 0, padding: 0 }} onClick={() => navigate(`/patients/${id}`)}>
      <TeenAv id={id} name={name} /><b>{shortName(name)}</b>
    </button>
  );
}

function PlainRow({ u }: { u: UserRow }) {
  const navigate = useNavigate();
  return (
    <div className="zli" style={{ cursor: "pointer" }} onClick={() => navigate(`/patients/${u.id}`)}>
      <TeenAv id={u.id} name={u.name} />
      <div><b>{shortName(u.name)}</b><small>{u.email}</small></div>
    </div>
  );
}

export function ReportLinks({ c, sm }: { c: { reportView: string | null; detailedReportView: string | null }; sm?: boolean }) {
  const s = sm ? " sm" : "";
  return (
    <>
      {c.reportView ? <a className={`zb g${s}`} href={c.reportView} target="_blank" rel="noopener noreferrer"><FileText />Short report</a> : <span className={`zb g dim${s}`}>Short report</span>}
      {c.detailedReportView ? <a className={`zb o${s}`} href={c.detailedReportView} target="_blank" rel="noopener noreferrer"><BookOpen />Detailed report</a> : <span className={`zb o dim${s}`}>Detailed report</span>}
    </>
  );
}
