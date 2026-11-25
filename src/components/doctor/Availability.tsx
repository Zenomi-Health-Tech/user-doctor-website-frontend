// Set availability: pick a day, tap 30 minute times to open them, grouped into morning, afternoon and evening.
// The backend can add times but not remove them, so times already open stay open; booked times are struck through.
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Sun, CloudSun, Moon } from "lucide-react";
import api from "@/utils/api";
import { useShell } from "./DoctorShell";
import { errMsg, fmtDate, plural } from "./lib";

const GROUPS = [
  { name: "Morning", icon: Sun, times: ["06:00", "06:30", "07:00", "07:30", "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30"] },
  { name: "Afternoon", icon: CloudSun, times: ["12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"] },
  { name: "Evening", icon: Moon, times: ["17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"] },
];
const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const label = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "am" : "pm"}`; };
/** Local wall clock without a zone, the format the existing site has always sent. */
const localIso = (key: string, t: string, add = 0) => {
  const [y, mo, d] = key.split("-").map(Number); const [h, m] = t.split(":").map(Number);
  const x = new Date(y, mo - 1, d, h, m + add, 0);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}:00`;
};

interface SlotDay { availability: string; doctorAvailabilityTimeSlot?: { id: string; isBooked: boolean; startTime: string }[] }

export default function Availability() {
  const navigate = useNavigate();
  const { toast } = useShell();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [day, setDay] = useState(dayKey(today));
  const [slots, setSlots] = useState<SlotDay[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const load = () => api.get("/doctors/availability/all-slots").then((r) => setSlots(r.data?.data || [])).catch(() => setSlots([]));
  useEffect(() => { load(); }, []);

  // date key -> { "09:00": booked? }
  const byDay = useMemo(() => {
    const m: Record<string, Record<string, boolean>> = {};
    slots.forEach((d) => (d.doctorAvailabilityTimeSlot || []).forEach((s) => {
      const t = new Date(s.startTime);
      const k = dayKey(t);
      (m[k] = m[k] || {})[`${pad(t.getHours())}:${pad(t.getMinutes())}`] = s.isBooked;
    }));
    return m;
  }, [slots]);

  const sel = byDay[day] || {};
  const now = new Date();
  const isPast = (t: string) => new Date(localIso(day, t)) <= now;
  const toggle = (t: string) => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));
  const pickDay = (k: string) => { setDay(k); setPicked([]); };

  const save = async () => {
    if (!picked.length) return;
    setSaving(true);
    try {
      await api.post("/doctors/availability", { date: day, timeSlots: [...picked].sort().map((t) => ({ startTime: localIso(day, t), endTime: localIso(day, t, 30) })) });
      toast("Saved. Teens can book these times now.");
      setPicked([]);
      load();
    } catch (e) {
      toast(errMsg(e, "Could not save the times. Please try again."), true);
    } finally { setSaving(false); }
  };

  // month grid, Monday first
  const first = new Date(month);
  const lead = (first.getDay() + 6) % 7;
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const canPrev = month > new Date(today.getFullYear(), today.getMonth(), 1);
  const selDate = new Date(`${day}T00:00:00`);
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(today); d.setDate(today.getDate() + i); return d; })
    .map((d) => ({ d, k: dayKey(d), s: byDay[dayKey(d)] || {} })).filter((x) => Object.keys(x.s).length > 0);

  return (
    <div>
      <button className="zd-back" onClick={() => navigate("/appointments")}><ArrowLeft className="lc" />Appointments</button>
      <div className="zd-h">
        <div><h1>Set availability</h1><p>Teens can only book the times you open</p></div>
        <div className="r hide-m"><button className="zb p" disabled={!picked.length || saving} onClick={save}><Check />Save times</button></div>
      </div>
      <div className="zg zgav">
        <div className="zc">
          <div className="zcal-h">
            <b>{month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</b>
            <button disabled={!canPrev} style={{ opacity: canPrev ? 1 : 0.4 }} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month"><ChevronLeft size={16} /></button>
            <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month"><ChevronRight size={16} /></button>
          </div>
          <div className="zcal">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="h">{d}</span>)}
            {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: daysIn }, (_, i) => {
              const d = new Date(month.getFullYear(), month.getMonth(), i + 1);
              const k = dayKey(d);
              const has = Object.values(byDay[k] || {}).some((b) => !b);
              return (
                <button key={k} disabled={d < today} onClick={() => pickDay(k)}
                  className={[k === day ? "on" : "", has ? "a" : "", k === dayKey(today) ? "t" : ""].join(" ")}>{i + 1}</button>
              );
            })}
          </div>
          <div className="zlg" style={{ marginTop: 12 }}><span><i style={{ background: "#0E8F5C", width: 6 }} />Has open times</span></div>
        </div>
        <div className="zc">
          <h4>{fmtDate(selDate)}<small>30 minutes each · tap a time to open it</small></h4>
          {GROUPS.map((g) => {
            const open = g.times.filter((t) => sel[t] === false).length;
            const booked = g.times.filter((t) => sel[t] === true).length;
            return (
              <div key={g.name}>
                <div className="zslh"><g.icon />{g.name}<small>{[open ? `${open} open` : "", booked ? `${booked} booked` : ""].filter(Boolean).join(" · ") || "None open"}</small></div>
                <div className="zslg">
                  {g.times.map((t) => {
                    const st = sel[t] === true ? "bk" : sel[t] === false ? "open" : picked.includes(t) ? "new" : isPast(t) ? "past" : "";
                    return <button key={t} className={st} disabled={st === "bk" || st === "open" || st === "past"} onClick={() => toggle(t)}>{label(t)}</button>;
                  })}
                </div>
              </div>
            );
          })}
          <div className="zslegend">
            <span><i style={{ background: "#EAF7F0", border: "1.5px solid #0E8F5C" }} />Open</span>
            <span><i style={{ background: "#F8F3FA", border: "1.5px solid #8B2D6C" }} />To open, not saved yet</span>
            <span><i style={{ background: "#fff", border: "1px solid #E6DCEB" }} />Closed</span>
            <span><i style={{ background: "#F0EEF2" }} />Booked</span>
          </div>
          <button className="zb p big" style={{ marginTop: 14 }} disabled={!picked.length || saving} onClick={save}><Check />{picked.length ? `Save ${plural(picked.length, "time")}` : "Save times"}</button>
        </div>
      </div>
      <div className="zc mt">
        <h4>This week at a glance</h4>
        {week.length === 0 ? <div className="zempty">No times open in the next 7 days.</div> : (
          <div className="ztw">
            <table className="zt">
              <thead><tr><th>Day</th><th>Open times</th><th>Booked</th><th /></tr></thead>
              <tbody>
                {week.map(({ d, k, s }) => {
                  const open = Object.keys(s).filter((t) => !s[t]).sort();
                  return (
                    <tr key={k}>
                      <td>{k === day ? <b>{fmtDate(d)}</b> : fmtDate(d)}</td>
                      <td style={{ whiteSpace: "normal" }}>{open.length > 3 ? `${plural(open.length, "time")}, ${label(open[0])} to ${label(open[open.length - 1])}` : open.map(label).join(", ") || "None"}</td>
                      <td>{Object.values(s).filter(Boolean).length}</td>
                      <td className="r"><button className={`zb sm ${k === day ? "p" : "g"}`} onClick={() => pickDay(k)}>{k === day ? "Editing" : "Edit"}</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
