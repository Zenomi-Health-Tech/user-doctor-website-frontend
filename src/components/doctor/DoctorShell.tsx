// The signed in clinician frame: sidebar and top bar on a desktop, site header and the five item floating bar on a phone.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { House, Users, Ticket, CalendarDays, User, LogOut, CircleHelp, CheckCircle2, AlertCircle } from "lucide-react";
import api from "@/utils/api";
import { useAuth } from "@/context/AuthContext";
import zenomiLogo from "@/assets/zenomiLogo.png";
import { DoctorProfile, HomeAnalytics, colourFor, initials, plural } from "./lib";
import "./doctor.css";

interface ShellCtx {
  profile: DoctorProfile | null;
  home: HomeAnalytics | null;
  reloadProfile: () => Promise<void>;
  reloadHome: () => void;
  toast: (msg: string, bad?: boolean) => void;
  logout: () => void;
}
const Ctx = createContext<ShellCtx | null>(null);
export const useShell = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useShell outside DoctorShell");
  return c;
};

export const NAV = [
  { icon: House, label: "Home", short: "Home", path: "/dashboard" },
  { icon: Users, label: "Teens", short: "Teens", path: "/patients" },
  { icon: Ticket, label: "Referral codes", short: "Codes", path: "/referred-patients" },
  { icon: CalendarDays, label: "Appointments", short: "Appointments", path: "/appointments" },
  { icon: User, label: "Profile", short: "Profile", path: "/profile" },
];

function activePath(pathname: string) {
  if (pathname === "/" || pathname.startsWith("/dashboard")) return "/dashboard";
  if (pathname.startsWith("/support")) return "/profile";
  return NAV.find((n) => pathname === n.path || pathname.startsWith(n.path + "/"))?.path || "";
}

export function Avatar({ name, src, cls = "" }: { name?: string | null; src?: string | null; cls?: string }) {
  return src ? <img src={src} alt="" className={cls} /> : <>{initials(name)}</>;
}

export default function DoctorShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { logout: authLogout } = useAuth();
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [home, setHome] = useState<HomeAnalytics | null>(null);
  const [toastMsg, setToastMsg] = useState<{ m: string; bad: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const reloadProfile = useCallback(async () => {
    try {
      const r = await api.get("/doctors/profile");
      const p: DoctorProfile | undefined = r.data?.data;
      if (p) {
        setProfile(p);
        // Not yet approved: the pending screen, as before.
        if (p.profileStatus && p.profileStatus !== "APPROVED") navigate("/doctor/pending");
      }
    } catch { /* the pages show their own errors */ }
  }, [navigate]);
  const reloadHome = useCallback(() => {
    api.get("/doctors/analytics/home").then((r) => setHome(r.data?.data || null)).catch(() => {});
  }, []);

  useEffect(() => { reloadProfile(); reloadHome(); }, [reloadProfile, reloadHome]);
  useEffect(() => { document.querySelector(".zd-main")?.scrollTo(0, 0); window.scrollTo(0, 0); }, [pathname]);

  const toast = useCallback((m: string, bad = false) => {
    setToastMsg({ m, bad });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(null), 3200);
  }, []);
  const logout = useCallback(() => { authLogout(); navigate("/chooserole"); }, [authLogout, navigate]);

  const on = activePath(pathname);
  const pending = home?.pendingAppointmentsCount || 0;
  const go = (p: string) => navigate(p);

  return (
    <Ctx.Provider value={{ profile, home, reloadProfile, reloadHome, toast, logout }}>
      <div className="zd">
        <div className="zd-shell">
          <aside className="zd-side">
            <div className="zd-brand"><img src={zenomiLogo} alt="Zenomi Health" /><em>Clinician</em></div>
            <div className="zd-grp">Menu</div>
            {NAV.map((n) => (
              <button key={n.path} className={`zd-it${on === n.path ? " on" : ""}`} onClick={() => go(n.path)}>
                <n.icon className="lc" strokeWidth={on === n.path ? 2.4 : 2} />
                <span>{n.label}</span>
                {n.path === "/appointments" && pending > 0 && <em>{pending}</em>}
              </button>
            ))}
            <div className="zd-me">
              <span className="zd-sav"><Avatar name={profile?.name} src={profile?.profilePicture} /></span>
              <div>
                <b>{profile?.name || ""}</b>
                <small>{home ? plural(home.totalReferredPatients, "teen") : ""}</small>
              </div>
              <button onClick={logout} title="Log out" aria-label="Log out"><LogOut className="lc" /></button>
            </div>
          </aside>
          <div className="zd-main">
            <div className="zd-top">
              <button className="zd-tb" onClick={() => go("/support")} title="Help and support" aria-label="Help and support"><CircleHelp className="lc" /></button>
              <button className="zd-tav" onClick={() => go("/profile")} aria-label="Profile"><Avatar name={profile?.name} src={profile?.profilePicture} /></button>
            </div>
            <div className="zd-mh">
              <div className="lg"><span><img src="/zenomiIcon.png" alt="" /></span><b>Zenomi Health</b><em>Clinician</em></div>
              <button className="zd-tav" onClick={() => go("/profile")} aria-label="Profile"><Avatar name={profile?.name} src={profile?.profilePicture} /></button>
            </div>
            <div className="zd-c">{children}</div>
          </div>
        </div>
        <nav className="zd-mnav">
          {NAV.map((n) => (
            <button key={n.path} className={on === n.path ? "on" : ""} onClick={() => go(n.path)}>
              <n.icon strokeWidth={on === n.path ? 2.4 : 2} />
              <span>{n.short}</span>
            </button>
          ))}
        </nav>
        {toastMsg && (
          <div className={`ztoast${toastMsg.bad ? " bad" : ""}`} role="status">
            {toastMsg.bad ? <AlertCircle className="lc" /> : <CheckCircle2 className="lc" />}{toastMsg.m}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}

// ---------- small atoms ----------
export function Loading() {
  return <div className="zload"><i /></div>;
}
export function Pill({ k = "plum", children }: { k?: string; children: React.ReactNode }) {
  return <span className={`zp ${k}`}>{children}</span>;
}
export function TeenAv({ id, name, cls = "" }: { id: string; name: string; cls?: string }) {
  return <span className={`zd-av ${cls}`} style={{ ["--c" as string]: colourFor(id) } as React.CSSProperties}>{initials(name)}</span>;
}
export function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="zmod" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true">{children}</div>
    </div>
  );
}
