// Accept and Reschedule for a pending appointment request, shared by Home and Appointments.
// Reschedule replaces Reject: POST /doctors/manage-appointment/reschedule marks the request Rescheduled and
// the teen is told to book another time. The backend carries no new date or note, so none is asked for.
import { useState } from "react";
import { CalendarClock, Check } from "lucide-react";
import api from "@/utils/api";
import { useShell, Modal } from "./DoctorShell";
import { Appt, errMsg, fmtDate, fmtTime, shortName } from "./lib";

export function useApptActions(onDone: () => void) {
  const { toast, reloadHome } = useShell();
  const [busy, setBusy] = useState<string | null>(null);
  const [ask, setAsk] = useState<Appt | null>(null);

  const accept = async (a: Appt) => {
    setBusy(a.id);
    try {
      await api.post("/doctors/manage-appointment/accept", { appointmentId: a.id });
      toast(`Accepted. ${shortName(a.user?.name)} has been told.`);
      onDone(); reloadHome();
    } catch (e) {
      toast(errMsg(e, "Could not accept. Please try again."), true);
    } finally { setBusy(null); }
  };

  const reschedule = async () => {
    if (!ask) return;
    const a = ask;
    setBusy(a.id);
    try {
      await api.post("/doctors/manage-appointment/reschedule", { appointmentId: a.id });
      toast(`${shortName(a.user?.name)} has been asked to pick another date.`);
      setAsk(null);
      onDone(); reloadHome();
    } catch (e) {
      toast(errMsg(e, "Could not reschedule. Please try again."), true);
    } finally { setBusy(null); }
  };

  const modal = ask ? (
    <Modal onClose={() => setAsk(null)}>
      <h3>Reschedule for another date?</h3>
      <p className="s">
        {shortName(ask.user?.name)} asked for {fmtDate(ask.preferredDate)} at {fmtTime(ask.preferredTime)}. We will tell them you cannot make it and ask
        them to book another time from your open times.
      </p>
      <div className="ft">
        <button className="zb o" onClick={() => setAsk(null)}>Keep the request</button>
        <button className="zb p" disabled={busy === ask.id} onClick={reschedule}><CalendarClock />Reschedule</button>
      </div>
    </Modal>
  ) : null;

  return { busy, accept, askReschedule: setAsk, modal };
}

export function ApptButtons({ a, act, size = "sm" }: { a: Appt; act: ReturnType<typeof useApptActions>; size?: string }) {
  return (
    <>
      <button className={`zb o ${size}`} disabled={act.busy === a.id} onClick={(e) => { e.stopPropagation(); act.askReschedule(a); }}><CalendarClock />Reschedule</button>
      <button className={`zb p ${size}`} disabled={act.busy === a.id} onClick={(e) => { e.stopPropagation(); act.accept(a); }}><Check />Accept</button>
    </>
  );
}
