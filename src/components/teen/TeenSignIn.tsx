// Teen sign in (review W0 desktop, M0 phone): night panel, teen or clinician tab, Google or an email code.
// Google: same call, terms step and security check as before (/users/google-signin, then MFAVerify).
// Email code: the endpoints the teen app already uses (/users/email-send-otp, /users/email-verify-otp),
// then the same security check. A new email goes to the existing register page.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin, useGoogleLogin } from "@react-oauth/google";
import axios from "axios";
import Cookies from "js-cookie";
import { useAuth } from "@/context/AuthContext";
import { setAuthCookies } from "@/utils/cookies";
import TermsDialog from "@/components/internal/Auth/TermsDialog";
import MFAVerify from "@/components/internal/Auth/MFAVerify";
import Night, { Moon } from "@/components/doctor/Night";
import { DISC } from "@/components/doctor/lib";
import "./teen.css";

const API = "https://zenomi.elitceler.com/api/v1";
const GOOGLE = (
  <svg width="18" height="18" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
const LEFT = (
  <>
    <Moon />
    <div className="zn-name">Zenomi Health</div>
    <h2>Feel more like you, one small reset at a time</h2>
    <p>Quick check ins and short daily resets for sleep, mood and focus.</p>
  </>
);
const okEmail = (e: string) => /^[\w.+-]+@([\w-]+\.)+[\w-]{2,}$/.test(e.trim());
const msg = (e: unknown, f: string) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || f;

export default function TeenSignIn() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [terms, setTerms] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [afterTerms, setAfterTerms] = useState<"google" | "email" | null>(null);
  const [fallback, setFallback] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [email, setEmail] = useState("");
  const [stage, setStage] = useState<"start" | "code">("start");
  const [code, setCode] = useState(["", "", "", ""]);
  const [wrong, setWrong] = useState(false);
  const [wait, setWait] = useState(0);
  const [pending, setPending] = useState<{ token: string; userId: string; email: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const boxes = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];

  useEffect(() => {
    if (terms) { timer.current = setTimeout(() => setFallback(true), 3000); return () => clearTimeout(timer.current); }
  }, [terms]);
  useEffect(() => { if (wait > 0) { const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); } }, [wait]);

  const finish = (token: string, userId: string) => {
    setAuthCookies({ token });
    if (userId) Cookies.set("userId", userId, { expires: 7 });
    login(token);
    window.location.href = "/dashboard";
  };

  // Google, unchanged from the old teen sign in.
  const googleIn = async (idToken: string, userData?: { email?: string }) => {
    setBusy(true); setErr("");
    try {
      const res = await axios.post(`${API}/users/google-signin`, { idToken });
      const token = res.data?.data?.token || res.data?.token;
      const userId = res.data?.data?.user?.id || res.data?.data?.id || "";
      const mail = res.data?.data?.user?.email || userData?.email || "";
      if (token && mail) setPending({ token, userId, email: mail });
      else if (token) finish(token, userId);
    } catch (e) {
      if ((e as { response?: { status?: number } })?.response?.status === 404) window.location.href = "/user/register";
      else setErr(msg(e, "Sign in did not work. Please try again."));
    } finally { setBusy(false); }
  };
  const popup = useGoogleLogin({
    flow: "implicit",
    onSuccess: async (t) => {
      let userData = {};
      try { const r = await fetch("https://www.googleapis.com/oauth2/v1/userinfo", { headers: { Authorization: `Bearer ${t.access_token}` } }); userData = await r.json(); } catch { /* optional */ }
      await googleIn(t.access_token, userData);
    },
    onError: () => setErr("Google sign in did not work. Please try again."),
  });

  const sendCode = async (accepted = false) => {
    if (!okEmail(email)) { setErr("Enter a valid email."); return; }
    if (!terms && !accepted) { setAfterTerms("email"); setShowTerms(true); return; }
    setBusy(true); setErr("");
    try {
      await axios.post(`${API}/users/email-send-otp`, { email: email.trim() });
      setStage("code"); setCode(["", "", "", ""]); setWrong(false); setWait(30);
      setTimeout(() => boxes[0].current?.focus(), 80);
    } catch (e) { setErr(msg(e, "We could not send a code. Please try again.")); }
    setBusy(false);
  };

  const verify = async (digits = code) => {
    const otp = digits.join("");
    if (otp.length !== 4) return;
    setBusy(true); setErr(""); setWrong(false);
    try {
      const res = await axios.post(`${API}/users/email-verify-otp`, { email: email.trim(), otp, role: "USER" });
      const d = res.data?.data || {};
      if (d.type === "USER" && d.token) {
        setPending({ token: d.token, userId: d.user?.id || d.id || d.userId || "", email: email.trim() });
      } else if (d.type === "NEW") {
        sessionStorage.setItem("teenEmail", d.email || email.trim());
        navigate("/user/register");
      } else {
        setErr("This email is on a clinician account. Use I'm a clinician to sign in.");
      }
    } catch (e) {
      const st = (e as { response?: { status?: number } })?.response?.status || 0;
      if (st >= 400 && st < 500) setWrong(true); else setErr(msg(e, "We could not check the code. Please try again."));
    }
    setBusy(false);
  };

  const typeDigit = (i: number, v: string) => {
    const ch = v.replace(/\D/g, "").slice(-1);
    const next = [...code]; next[i] = ch; setCode(next); setWrong(false);
    if (ch && i < 3) boxes[i + 1].current?.focus();
    if (ch && i === 3) verify(next);
  };
  const paste = (e: React.ClipboardEvent) => {
    const p = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (p.length === 4) { e.preventDefault(); const next = p.split(""); setCode(next); verify(next); }
  };

  if (pending) return <MFAVerify email={pending.email} role="USER" accentColor="#8B2D6C" onVerified={() => finish(pending.token, pending.userId)} />;

  return (
    <Night left={LEFT}>
      <div className="zn-tabs">
        <button className="on">I'm a teen</button>
        <button onClick={() => navigate("/doctor/login")}>I'm a clinician</button>
      </div>

      {stage === "start" ? (
        <>
          <h3>Let's get you in</h3>
          <p className="zn-p">Sign in, or make your account in one step.</p>
          {!terms ? (
            <button className="zn-b g" onClick={() => { setAfterTerms("google"); setShowTerms(true); }}>{GOOGLE}Continue with Google</button>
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
                    googleIn(resp.credential, userData);
                  }}
                  onError={() => setFallback(true)}
                  size="large" width="320" text="continue_with" shape="pill"
                />
              </div>
              {fallback && <button className="zn-b g" disabled={busy} onClick={() => popup()}>{GOOGLE}{busy ? "Signing in" : "Sign in with Google in a pop up"}</button>}
            </>
          )}
          <div className="tsi-or"><span>or</span></div>
          <label className={`tsi-f${err && !okEmail(email) ? " bad" : ""}`}>
            <small>Email</small>
            <input type="email" value={email} autoComplete="email" placeholder="you@example.com" onChange={(e) => { setEmail(e.target.value); setErr(""); }} onKeyDown={(e) => e.key === "Enter" && sendCode()} />
          </label>
          <button className="zn-b p" disabled={busy} onClick={() => sendCode()}>{busy ? "Sending" : "Send me a code"}</button>
        </>
      ) : (
        <>
          <h3>Check your email</h3>
          <p className="zn-p">We sent a 4 digit code to <b>{email.trim()}</b>.</p>
          <div className={`tsi-code${wrong ? " bad" : ""}`} onPaste={paste}>
            {code.map((c, i) => (
              <input key={i} ref={boxes[i]} value={c} inputMode="numeric" maxLength={1} aria-label={`Digit ${i + 1}`}
                onChange={(e) => typeDigit(i, e.target.value)}
                onKeyDown={(e) => { if (e.key === "Backspace" && !code[i] && i > 0) boxes[i - 1].current?.focus(); }} />
            ))}
          </div>
          {wrong && <div className="zn-err">That code did not work. Check it and try again.</div>}
          <button className="zn-b p" disabled={busy || code.join("").length !== 4} onClick={() => verify()}>{busy ? "Checking" : "Continue"}</button>
          <p className="zn-fine">
            {wait > 0 ? <>Send a new code in {wait}s</> : <button onClick={() => sendCode()}>Send a new code</button>}
            {" · "}<button onClick={() => { setStage("start"); setErr(""); }}>Use a different email</button>
          </p>
        </>
      )}

      {err && <div className="zn-err">{err}</div>}
      <p className="zn-fine">By continuing you agree to our <button onClick={() => setShowTerms(true)}>Terms</button> and <button onClick={() => setShowTerms(true)}>Privacy Policy</button></p>
      <p className="zn-disc">{DISC}</p>
      <TermsDialog
        open={showTerms}
        type="patient"
        onAccept={() => { setShowTerms(false); setTerms(true); if (afterTerms === "email") sendCode(true); setAfterTerms(null); }}
        onDecline={() => { setShowTerms(false); setAfterTerms(null); }}
      />
    </Night>
  );
}

