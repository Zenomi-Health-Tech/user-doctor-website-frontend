// Clinician sign in, in the night glass of the teen sign in. Google only: the backend has no email code sign in for clinicians.
// The Google, terms and security check steps are the same as before.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin, useGoogleLogin } from "@react-oauth/google";
import axios from "axios";
import Cookies from "js-cookie";
import { useAuth } from "@/context/AuthContext";
import { setAuthCookies } from "@/utils/cookies";
import TermsDialog from "@/components/internal/Auth/TermsDialog";
import MFAVerify from "@/components/internal/Auth/MFAVerify";
import Night, { Moon } from "./Night";
import { DISC, errMsg } from "./lib";

const GOOGLE = (
  <svg width="18" height="18" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

export const NIGHT_LEFT = (
  <>
    <Moon />
    <div className="zn-name">Zenomi Health</div>
    <h2>Feel more like you, one small reset at a time</h2>
    <p>Quick check ins and short daily resets for sleep, mood and focus.</p>
  </>
);

export default function SignIn() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [terms, setTerms] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pending, setPending] = useState<{ token: string; doctorId: string; email: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (terms) { timer.current = setTimeout(() => setFallback(true), 3000); return () => clearTimeout(timer.current); }
  }, [terms]);

  const finish = (token: string, doctorId: string) => {
    setAuthCookies({ token });
    if (doctorId) Cookies.set("userId", doctorId, { expires: 7 });
    login(token);
    window.location.href = "/dashboard";
  };

  const signIn = async (idToken: string, userData?: unknown) => {
    setBusy(true); setErr("");
    try {
      const res = await axios.post("https://zenomi.elitceler.com/api/v1/doctors/google-signin", { idToken });
      const token = res.data?.data?.token || res.data?.token;
      const doctorId = res.data?.data?.doctor?.id || res.data?.data?.id || "";
      const email = res.data?.data?.doctor?.email || (userData as { email?: string })?.email || "";
      if (token && email) setPending({ token, doctorId, email });
      else if (token) finish(token, doctorId);
    } catch (e) {
      if ((e as { response?: { status?: number } })?.response?.status === 404) {
        if (userData) sessionStorage.setItem("googleUserData", JSON.stringify(userData));
        navigate("/doctor/register");
      } else setErr(errMsg(e, "Sign in did not work. Please try again."));
    } finally { setBusy(false); }
  };

  const popup = useGoogleLogin({
    flow: "implicit",
    onSuccess: async (t) => {
      let userData = {};
      try {
        const r = await fetch("https://www.googleapis.com/oauth2/v1/userinfo", { headers: { Authorization: `Bearer ${t.access_token}` } });
        userData = await r.json();
      } catch { /* the backend still checks the token */ }
      await signIn(t.access_token, userData);
    },
    onError: () => setErr("Google sign in did not work. Please try again."),
  });

  if (pending) return <MFAVerify email={pending.email} role="DOCTOR" accentColor="#704180" onVerified={() => finish(pending.token, pending.doctorId)} />;

  return (
    <Night left={NIGHT_LEFT}>
      <div className="zn-tabs">
        <button onClick={() => navigate("/login")}>I'm a teen</button>
        <button className="on">I'm a clinician</button>
      </div>
      <h3>Clinician sign in</h3>
      <p className="zn-p">Use the account you registered with, or make one in a minute.</p>
      {!terms ? (
        <button className="zn-b g" onClick={() => setShowTerms(true)}>{GOOGLE}Continue with Google</button>
      ) : (
        <>
          <div className="zn-gbtn" onMouseEnter={() => clearTimeout(timer.current)}>
            <GoogleLogin
              onSuccess={(resp) => {
                clearTimeout(timer.current);
                if (!resp.credential) return;
                let userData = {};
                try {
                  const b = resp.credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
                  userData = JSON.parse(decodeURIComponent(atob(b).split("").map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")));
                } catch { /* optional */ }
                signIn(resp.credential, userData);
              }}
              onError={() => setFallback(true)}
              size="large" width="320" text="continue_with" shape="pill"
            />
          </div>
          {fallback && <button className="zn-b g" disabled={busy} onClick={() => popup()}>{GOOGLE}{busy ? "Signing in" : "Sign in with Google in a pop up"}</button>}
        </>
      )}
      {err && <div className="zn-err">{err}</div>}
      <p className="zn-fine">By continuing you agree to our <button onClick={() => setShowTerms(true)}>Terms</button> and Privacy Policy</p>
      <p className="zn-disc">{DISC}</p>
      <TermsDialog open={showTerms} type="doctor" onAccept={() => { setShowTerms(false); setTerms(true); }} onDecline={() => setShowTerms(false)} />
    </Night>
  );
}
