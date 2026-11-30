// Verification pending, with Refresh status (the site had no way to check again).
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Hourglass, RefreshCw } from "lucide-react";
import api from "@/utils/api";
import { getAuthCookies } from "@/utils/cookies";
import { useAuth } from "@/context/AuthContext";
import Night, { Moon } from "./Night";
import { DoctorProfile, firstName, fmtDay, fmtTime } from "./lib";

export default function Pending() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const signedIn = !!getAuthCookies()?.token;
  const [p, setP] = useState<DoctorProfile | null>(null);
  const [checked, setChecked] = useState<Date | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async (manual: boolean) => {
    if (!signedIn) return;
    setBusy(true);
    try {
      const r = await api.get("/doctors/profile");
      const d: DoctorProfile | undefined = r.data?.data;
      if (d) {
        setP(d);
        if (d.profileStatus === "APPROVED") { navigate("/dashboard"); return; }
        if (manual) setNote(d.profileStatus === "REJECTED" ? "Your details were not approved. Please write to support@zenomihealth.com." : "Still in review. Checked just now.");
      }
      setChecked(new Date());
    } catch {
      if (manual) setNote("Could not check right now. Please try again.");
    } finally { setBusy(false); }
  }, [signedIn, navigate]);
  useEffect(() => { refresh(false); }, [refresh]);

  const files = p ? [p.licenseUrl, p.govtIdUrl].filter(Boolean).length : 0;
  const left = (
    <>
      <div className="zn-lt"><span className="zn-sl"><img src="/zenomiIcon.png" alt="" /></span><b>Zenomi Health</b></div>
      <Moon arc={false} />
      <h2>Almost there</h2>
      <p>Your details are with our team.</p>
    </>
  );
  return (
    <Night left={left}>
      <h3 style={{ marginTop: 0 }}>{p ? `Thanks, ${firstName(p.name)}. We are checking your details` : "We are checking your details"}</h3>
      <p className="zn-p">You can use Zenomi as soon as your license and ID are checked. This usually takes 1 to 2 working days.</p>
      <div className="zn-pst">
        <div><CheckCircle2 size={22} /><span className="t">Account created{p?.createdAt && <small>{fmtDay(p.createdAt)}</small>}</span></div>
        {(!p || files > 0) && <div><CheckCircle2 size={22} /><span className="t">License and ID received{p && <small>{files === 1 ? "1 file" : `${files} files`}</small>}</span></div>}
        <div className="w"><Hourglass size={22} /><span className="t">Check by the Zenomi team<small>Usually 1 to 2 working days</small></span></div>
      </div>
      {note && <div className="zn-note">{note}</div>}
      {signedIn ? (
        <>
          <div className="zn-btns"><button className="zn-b p" disabled={busy} onClick={() => refresh(true)}><RefreshCw />Refresh status</button></div>
          <p className="zn-chk">{checked && <>Last checked <b>{fmtTime(checked)}</b> · </>}<button onClick={() => { logout(); navigate("/doctor/login"); }}>Log out</button></p>
        </>
      ) : (
        <div className="zn-btns"><button className="zn-b p" onClick={() => navigate("/doctor/login")}>Sign in to check your status</button></div>
      )}
    </Night>
  );
}
