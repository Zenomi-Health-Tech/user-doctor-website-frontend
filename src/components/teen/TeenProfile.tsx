// Teen profile (review W9 desktop, section 10 / W9 phone): name, email, code, 5 rows, Log out.
// Same calls as before: GET and PUT /users/profile (multipart), log out clears the auth cookie.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import api from "@/utils/api";
import { useToast } from "@/hooks/use-toast";
import LottieLoader from "@/components/shared/LottieLoader";
import { TERMS, PRIVACY } from "@/components/internal/Profile/Profile";
import { Ms } from "./parts";
import "./teen.css";

interface UserProfile { id: string; name: string; email: string; countryCode: string; phoneNumber: string; gender: string; dob?: string | null; profilePicture: string | null; referralCode?: string | null }

export default function TeenProfile() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [saving, setSaving] = useState(false);
  const [editOpen, setEditOpen] = useState(false); // phone: Personal information opens the form
  const [modal, setModal] = useState<"help" | "terms" | null>(null);

  useEffect(() => {
    api.get("/users/profile").then((res) => {
      const u: UserProfile = res.data.data;
      setUser(u);
      const parts = (u?.name || "").trim().split(/\s+/);
      setFirst(parts[0] || ""); setLast(parts.slice(1).join(" "));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <LottieLoader text="Loading profile..." />;
  if (!user) return <div className="flex justify-center items-center min-h-screen"><p className="text-red-500">Profile not found.</p></div>;

  const name = [first, last].filter(Boolean).join(" ") || user.name;
  const initial = (user.name || "Z").trim().charAt(0).toUpperCase();
  const dob = user.dob ? new Date(user.dob).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

  const save = async () => {
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries({ ...user, name }).forEach(([k, v]) => { if (v != null && k !== "profilePicture") fd.append(k, String(v)); });
      const res = await api.put("/users/profile", fd, { headers: { "Content-Type": "multipart/form-data" } });
      if (res.data?.success) { toast({ title: "Saved", description: "Your details are up to date.", className: "bg-green-500 text-white" }); setUser({ ...user, name }); setEditOpen(false); }
    } catch {
      toast({ title: "Not saved", description: "Please try again.", variant: "destructive" });
    }
    setSaving(false);
  };
  const logout = () => { Cookies.remove("auth"); navigate("/chooserole"); };
  const copy = async () => {
    if (!user.referralCode) return;
    try { await navigator.clipboard.writeText(user.referralCode); toast({ title: "Copied", description: "Code copied", className: "bg-green-500 text-white" }); } catch { /* no clipboard */ }
  };

  const form = (
    <div className="pf-form">
      <div className="pf-fh"><b>Personal information</b><small>Keep these up to date so your clinician can reach you.</small></div>
      <div className="pf-f2">
        <label className="pf-fl"><small>First name</small><input value={first} onChange={(e) => setFirst(e.target.value)} /></label>
        <label className="pf-fl"><small>Last name</small><input value={last} onChange={(e) => setLast(e.target.value)} /></label>
      </div>
      <div className="pf-fl lk"><small>Email · from your sign in</small><b>{user.email}<Ms>lock</Ms></b></div>
      <div className="pf-f2">
        <label className="pf-fl"><small>Phone</small>
          <span className="tpf-ph">
            <input className="cc" value={user.countryCode || ""} onChange={(e) => setUser({ ...user, countryCode: e.target.value })} aria-label="Country code" />
            <input value={user.phoneNumber || ""} onChange={(e) => setUser({ ...user, phoneNumber: e.target.value })} aria-label="Phone number" />
          </span>
        </label>
        <div className="pf-fl lk"><small>Date of birth</small><b>{dob || "Not set"}</b></div>
      </div>
      <div className="pf-fl"><small>Gender</small>
        <div className="pf-seg">
          {[["MALE", "Male"], ["FEMALE", "Female"], ["OTHER", "Other"]].map(([v, l]) => (
            <button key={v} className={user.gender === v ? "on" : ""} onClick={() => setUser({ ...user, gender: v })}>{l}</button>
          ))}
        </div>
      </div>
      <button className="pf-up" onClick={save} disabled={saving}>{saving ? "Saving" : "Save changes"}</button>
      <button className="pf-delw" onClick={() => navigate("/delete-account")}>Delete account</button>
    </div>
  );

  const head = (phone: boolean) => (
    <div className="pf-h2">
      <span className="pf-av2">{user.profilePicture ? <img src={user.profilePicture} alt="" /> : initial}</span>
      <b>{user.name}</b>
      <small>{user.email}</small>
      <div className="pf-row2">
        {user.referralCode && <button className="pf-code2" onClick={copy}>Code {user.referralCode} <Ms>content_copy</Ms></button>}
        {phone && <button className="pf-ed2" onClick={() => setEditOpen(true)}><Ms>edit</Ms>Edit profile</button>}
      </div>
    </div>
  );
  const row = (icon: string, label: string, go: () => void) => (
    <button className="pf-r" onClick={go} key={label}><span className="pf-i2"><Ms>{icon}</Ms></span><b>{label}</b><Ms className="pf-ch">chevron_right</Ms></button>
  );
  const rows = (phone: boolean) => (
    <div className="pf-g pf-one">
      {phone && row("person", "Personal information", () => setEditOpen(true))}
      {row("description", "My reports", () => navigate("/results"))}
      {row("calendar_month", "Appointments", () => navigate("/appointments"))}
      {row("help", "Help and support", () => setModal("help"))}
      {row("shield_lock", "Privacy and terms", () => setModal("terms"))}
    </div>
  );

  return (
    <>
      <div className="tn pfw hide-m">
        <h2 className="pf-t">My profile</h2>
        <div className="pf-cols">
          <div>{form}</div>
          <div className="pf-rc">{head(false)}{rows(false)}<button className="pf-out" onClick={logout}><Ms>logout</Ms>Log out</button></div>
        </div>
      </div>

      <div className="tn pfs tpf-m hide-d">
        {editOpen ? (
          <>
            <div className="pg-top"><button className="pg-b" onClick={() => setEditOpen(false)} aria-label="Back"><Ms>arrow_back</Ms></button><b>Personal information</b><span style={{ width: 40 }} /></div>
            {form}
          </>
        ) : (
          <>
            {head(true)}
            {rows(true)}
            <button className="pf-out" onClick={logout}><Ms>logout</Ms>Log out</button>
          </>
        )}
      </div>

      {modal && (
        <div className="tn tm-wrap" onClick={() => setModal(null)}>
          <div className="tm-box" onClick={(e) => e.stopPropagation()}>
            <div className="tm-h"><div><b>{modal === "help" ? "Help and support" : "Privacy and terms"}</b></div><button className="pg-b" onClick={() => setModal(null)} aria-label="Close"><Ms>close</Ms></button></div>
            {modal === "help" ? (
              <div className="tpf-help">
                <p>Something not working, or a question about Zenomi? Write to us and we will get back to you.</p>
                <a className="tm-link" href="mailto:support@zenomihealth.com"><Ms>mail</Ms>support@zenomihealth.com</a>
              </div>
            ) : (
              <pre className="tpf-pre">{TERMS}{"\n\n"}{PRIVACY}</pre>
            )}
          </div>
        </div>
      )}
    </>
  );
}
