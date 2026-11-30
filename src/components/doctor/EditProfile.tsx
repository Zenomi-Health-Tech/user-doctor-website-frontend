// Edit profile: every field the profile update accepts, in one form, plus Request deletion.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Camera, FileText, IdCard, Trash2, X, Lock } from "lucide-react";
import api from "@/utils/api";
import { useShell, Loading, Modal, Avatar } from "./DoctorShell";
import { errMsg, SUPPORT_EMAIL } from "./lib";

interface Form {
  name: string; countryCode: string; phoneNumber: string; gender: string; qualification: string; additionalQualifications: string[];
  specialization: string; experience: string; workLocation: string; consultationFee: string;
}

export default function EditProfile() {
  const navigate = useNavigate();
  const { profile: p, reloadProfile, toast } = useShell();
  const [f, setF] = useState<Form | null>(null);
  const [tag, setTag] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [license, setLicense] = useState<File | null>(null);
  const [govt, setGovt] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [del, setDel] = useState(false);

  useEffect(() => {
    if (p && !f) setF({
      name: p.name || "", countryCode: p.countryCode || "+1", phoneNumber: p.phoneNumber || "", gender: p.gender || "", qualification: p.qualification || "",
      additionalQualifications: p.additionalQualifications || [], specialization: p.specialization || "", experience: String(p.experience ?? ""),
      workLocation: p.workLocation || "", consultationFee: p.consultationFee != null ? String(p.consultationFee) : "",
    });
  }, [p, f]);
  if (!p || !f) return <Loading />;
  const set = (k: keyof Form, v: string | string[]) => setF({ ...f, [k]: v });
  const addTag = () => { const t = tag.trim(); if (t && !f.additionalQualifications.includes(t)) set("additionalQualifications", [...f.additionalQualifications, t]); setTag(""); };

  const save = async () => {
    setErr("");
    if (f.name.trim().length < 2) return setErr("Please enter your full name.");
    if (!/^\d{10,15}$/.test(f.phoneNumber.trim())) return setErr("Phone number should be 10 to 15 digits.");
    if (f.qualification.trim().length < 2) return setErr("Please enter your qualification.");
    if (f.experience === "" || isNaN(Number(f.experience))) return setErr("Please enter your years of experience.");
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", f.name.trim());
      fd.append("countryCode", f.countryCode.trim());
      fd.append("phoneNumber", f.phoneNumber.trim());
      if (f.gender) fd.append("gender", f.gender);
      fd.append("qualification", f.qualification.trim());
      fd.append("additionalQualifications", JSON.stringify(f.additionalQualifications));
      fd.append("specialization", f.specialization.trim());
      fd.append("experience", String(parseInt(f.experience, 10)));
      fd.append("workLocation", f.workLocation.trim());
      if (f.consultationFee !== "") fd.append("consultationFee", String(parseInt(f.consultationFee, 10)));
      if (photo) fd.append("profilePicture", photo);
      if (license) fd.append("medicalLicense", license);
      if (govt) fd.append("govtId", govt);
      await api.put("/doctors/profile", fd, { headers: { "Content-Type": "multipart/form-data" } });
      await reloadProfile();
      toast("Profile saved");
      navigate("/profile");
    } catch (e) {
      setErr(errMsg(e, "Could not save your profile. Please check the fields and try again."));
    } finally { setSaving(false); }
  };

  const fileRow = (icon: React.ReactNode, title: string, current: string, file: File | null, onPick: (x: File | null) => void, accept: string) => (
    <div className="zfile">
      {icon}
      <div><b>{title}</b><small>{file ? `${file.name} · ${Math.round(file.size / 1024)} KB, saved when you press Save` : current ? "Uploaded" : "Not uploaded"}</small></div>
      <label>{current || file ? "Replace" : "Upload"}<input type="file" accept={accept} onChange={(e) => onPick(e.target.files?.[0] || null)} /></label>
    </div>
  );

  return (
    <div>
      <button className="zd-back" onClick={() => navigate("/profile")}><ArrowLeft className="lc" />Profile</button>
      <div className="zd-h">
        <div><h1>Edit profile</h1><p>Every field from your registration, in one place</p></div>
        <div className="r hide-m"><button className="zb o" onClick={() => navigate("/profile")}>Cancel</button><button className="zb p" disabled={saving} onClick={save}><Check />Save changes</button></div>
      </div>
      <div className="zg zg21">
        <div className="zc">
          <div className="zfs">Personal<i /></div>
          <div className="zform">
            <label className="zf"><small>Full name</small><input value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
            <label className="zf lk"><small>Email · from your sign in</small><input value={p.email} readOnly /></label>
            <div className="zform" style={{ gridTemplateColumns: "110px 1fr", gap: 8 }}>
              <label className="zf"><small>Code</small><input value={f.countryCode} onChange={(e) => set("countryCode", e.target.value)} /></label>
              <label className="zf"><small>Phone</small><input inputMode="numeric" value={f.phoneNumber} onChange={(e) => set("phoneNumber", e.target.value.replace(/\D/g, ""))} /></label>
            </div>
            <div className="zf"><small>Gender</small>
              <div className="zseg">{[["MALE", "Male"], ["FEMALE", "Female"], ["OTHER", "Other"]].map(([v, l]) => <button key={v} type="button" className={f.gender === v ? "on" : ""} onClick={() => set("gender", v)}>{l}</button>)}</div>
            </div>
          </div>
          <div className="zfs">Professional<i /></div>
          <div className="zform">
            <label className="zf"><small>Qualification</small><input value={f.qualification} onChange={(e) => set("qualification", e.target.value)} /></label>
            <label className="zf"><small>Specialisation</small><input value={f.specialization} onChange={(e) => set("specialization", e.target.value)} /></label>
            <div className="zf s2"><small>Additional qualifications</small>
              <div className="ztag">
                {f.additionalQualifications.map((q) => <span key={q}>{q}<button type="button" aria-label={`Remove ${q}`} onClick={() => set("additionalQualifications", f.additionalQualifications.filter((x) => x !== q))}><X size={12} /></button></span>)}
                <input value={tag} placeholder="+ Add, then press Enter" onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }} onBlur={addTag} />
              </div>
            </div>
            <label className="zf lk"><small>Medical license number</small><input value={p.medicalLicenseNumber} readOnly /></label>
            <label className="zf"><small>Years of experience</small><input inputMode="numeric" value={f.experience} onChange={(e) => set("experience", e.target.value.replace(/\D/g, ""))} /></label>
            {fileRow(<FileText className="lc" />, "License document", p.licenseUrl, license, setLicense, ".pdf,.jpg,.jpeg,.png")}
            {fileRow(<IdCard className="lc" />, "Government ID", p.govtIdUrl, govt, setGovt, ".pdf,.jpg,.jpeg,.png")}
          </div>
          <div className="zfs">Practice and fees<i /></div>
          <div className="zform">
            <label className="zf"><small>Work location</small><input value={f.workLocation} onChange={(e) => set("workLocation", e.target.value)} /></label>
            <label className="zf"><small>Consultation fee, one session</small><input inputMode="numeric" value={f.consultationFee} onChange={(e) => set("consultationFee", e.target.value.replace(/\D/g, ""))} /></label>
          </div>
          <div className="znote" style={{ display: "flex", gap: 8 }}><Lock size={15} />To change your email or license number, write to {SUPPORT_EMAIL}.</div>
          {err && <div className="zerr">{err}</div>}
          <div className="zrow hide-d" style={{ marginTop: 14 }}>
            <button className="zb o" style={{ flex: 1 }} onClick={() => navigate("/profile")}>Cancel</button>
            <button className="zb p" style={{ flex: 1 }} disabled={saving} onClick={save}><Check />Save changes</button>
          </div>
        </div>
        <div>
          <div className="zc">
            <h4>Profile photo</h4>
            <div className="zrow">
              <span className="zd-av" style={{ width: 64, height: 64, fontSize: 20, background: "linear-gradient(135deg,#704180,#8B2D6C)", color: "#fff" }}>
                {photo ? <img src={URL.createObjectURL(photo)} alt="" /> : <Avatar name={p.name} src={p.profilePicture} />}
              </span>
              <label className="zb o" style={{ cursor: "pointer" }}><Camera />Upload new<input type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => setPhoto(e.target.files?.[0] || null)} /></label>
            </div>
          </div>
          <div className="zc mt" style={{ borderColor: "#F5C9C3" }}>
            <h4 style={{ color: "#C0392B" }}>Delete account</h4>
            <p className="zmut" style={{ margin: 0 }}>Sends a request to the Zenomi team. Your account stays open until they confirm.</p>
            <div style={{ marginTop: 12 }}><button className="zb r" onClick={() => setDel(true)}><Trash2 />Request deletion</button></div>
          </div>
        </div>
      </div>
      {del && <DeleteRequest email={p.email} onClose={() => setDel(false)} />}
    </div>
  );
}

/** A request, not an instant delete: it goes to the Zenomi team as an ACCOUNT_DELETION issue, the same as the app. */
export function DeleteRequest({ email, onClose }: { email: string; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const send = async () => {
    setBusy(true); setErr("");
    try {
      const fd = new FormData();
      fd.append("title", "Account Deletion Request");
      fd.append("description", reason.trim() || "Clinician requested account deletion");
      fd.append("type", "ACCOUNT_DELETION");
      await api.post("/doctors/report-issue", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setSent(true);
    } catch (e) {
      setErr(errMsg(e, "Could not send the request. Please try again."));
    } finally { setBusy(false); }
  };
  return (
    <Modal onClose={onClose}>
      {sent ? (
        <>
          <h3>Request sent</h3>
          <p className="s">The Zenomi team will reply to {email}. Changed your mind? Reply to that email.</p>
          <div className="ft"><button className="zb p" onClick={onClose}>Done</button></div>
        </>
      ) : (
        <>
          <h3>Delete your account?</h3>
          <p className="s">This sends a request to the Zenomi team. Your account stays open until they confirm by email.</p>
          <label className="zf mt"><small>Why are you leaving? (optional)</small><textarea value={reason} onChange={(e) => setReason(e.target.value)} style={{ minHeight: 70 }} /></label>
          <label className="zck"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />I understand my account closes once the team confirms</label>
          {err && <div className="zerr">{err}</div>}
          <div className="ft">
            <button className="zb o" onClick={onClose}>Keep my account</button>
            <button className="zb rs" disabled={!ok || busy} onClick={send}><Trash2 />Send delete request</button>
          </div>
        </>
      )}
    </Modal>
  );
}
