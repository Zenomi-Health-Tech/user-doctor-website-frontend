// Appointments: requests to answer (Accept or Reschedule), what is coming up, and the past.
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck, ChevronRight } from "lucide-react";
import api from "@/utils/api";
import { Loading, Pill, TeenAv } from "./DoctorShell";
import { useApptActions, ApptButtons } from "./apptActions";
import { Appt, APPT_STATUS, fmtDate, fmtTime, sameDay, shortName, plural } from "./lib";

type Tab = "req" | "up" | "past";

export default function Appointments() {
  const navigate = useNavigate();
  const [data, setData] = useState<{ upcoming: Appt[]; previous: Appt[] } | null>(null);
  const [slots, setSlots] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("req");

  const load = useCallback(() => {
    api.get("/doctors/appointments")
      .then((r) => setData({ upcoming: r.data?.data?.upcoming_appointments || [], previous: r.data?.data?.previous_appointments || [] }))
      .catch(() => setData({ upcoming: [], previous: [] }));
  }, []);
  useEffect(() => {
    load();
    api.get("/doctors/availability/all-slots?isBooked=false").then((r) => {
      const week = Date.now() + 7 * 86400000;
      const n = (r.data?.data || []).reduce((a: number, d: { availability: string; doctorAvailabilityTimeSlot?: unknown[] }) =>
        a + (new Date(d.availability).getTime() <= week ? (d.doctorAvailabilityTimeSlot || []).length : 0), 0);
      setSlots(n);
    }).catch(() => setSlots(null));
  }, [load]);
  const act = useApptActions(load);

  const up = data?.upcoming || [];
  const req = up.filter((a) => a.status === "PENDING");
  const conf = up.filter((a) => a.status === "CONFIRMED");
  // Answered requests (asked to reschedule, declined) and everything before now.
  const past = [...up.filter((a) => a.status !== "PENDING" && a.status !== "CONFIRMED"), ...(data?.previous || [])]
    .sort((a, b) => +new Date(b.preferredTime) - +new Date(a.preferredTime));
  const list = tab === "req" ? req : tab === "up" ? conf : past;
  const when = (a: Appt) => (sameDay(new Date(a.preferredTime), new Date()) ? "Today" : fmtDate(a.preferredDate || a.preferredTime));

  return (
    <div>
      <div className="zd-h">
        <div><h1>Appointments</h1><p>Accept requests or ask for another date, see what is coming up</p></div>
        <div className="r hide-m"><button className="zb o" onClick={() => navigate("/appointments/set-availability")}><CalendarCheck />Set availability</button></div>
      </div>
      <button className="zc zrow hide-d" style={{ width: "100%", textAlign: "left", marginBottom: 12 }} onClick={() => navigate("/appointments/set-availability")}>
        <CalendarCheck className="lc" style={{ color: "#8B2D6C" }} />
        <div style={{ flex: 1 }}><b style={{ fontSize: 15 }}>Set availability</b><div className="zmut" style={{ fontSize: 12.5 }}>{slots != null ? `Next 7 days: ${plural(slots, "time")} open` : "Open the times teens can book"}</div></div>
        <ChevronRight className="lc" style={{ color: "#C6BACE" }} />
      </button>
      <div className="ztabs">
        <button className={tab === "req" ? "on" : ""} onClick={() => setTab("req")}>Requests {data ? req.length : ""}</button>
        <button className={tab === "up" ? "on" : ""} onClick={() => setTab("up")}>Upcoming {data ? conf.length : ""}</button>
        <button className={tab === "past" ? "on" : ""} onClick={() => setTab("past")}>Past</button>
      </div>
      {!data ? <Loading /> : (
        <div className="zc">
          {list.length === 0 ? (
            <div className="zempty">{tab === "req" ? "No requests waiting. New requests from teens show here." : tab === "up" ? "Nothing coming up yet." : "No past appointments yet."}</div>
          ) : (
            <>
              <div className="ztable ztw">
                <table className="zt">
                  <thead><tr><th>Teen</th><th>Date</th><th>Time</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {list.map((a) => (
                      <tr key={a.id} className="click" onClick={() => navigate(`/patients/${a.userId}`)}>
                        <td><div className="zrow"><TeenAv id={a.userId} name={a.user?.name || ""} /><b>{shortName(a.user?.name)}</b></div></td>
                        <td>{when(a)}</td>
                        <td>{fmtTime(a.preferredTime)}</td>
                        <td><Pill k={APPT_STATUS[a.status]?.[1]}>{APPT_STATUS[a.status]?.[0] || a.status}</Pill></td>
                        <td className="r"><span className="act">{a.status === "PENDING" ? <ApptButtons a={a} act={act} /> : a.status === "CONFIRMED" ? <button className="zb g sm">Open teen</button> : null}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="zlist">
                {list.map((a) => (
                  <div key={a.id} className="zli wrap" onClick={() => navigate(`/patients/${a.userId}`)}>
                    <TeenAv id={a.userId} name={a.user?.name || ""} />
                    <div><b>{shortName(a.user?.name)}</b><small>{when(a)} · {fmtTime(a.preferredTime)}</small></div>
                    <Pill k={APPT_STATUS[a.status]?.[1]}>{APPT_STATUS[a.status]?.[0] || a.status}</Pill>
                    {a.status === "PENDING" && <div className="acts"><ApptButtons a={a} act={act} size="" /></div>}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {act.modal}
    </div>
  );
}
