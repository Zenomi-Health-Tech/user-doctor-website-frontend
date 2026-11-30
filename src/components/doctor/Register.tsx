// Register in 3 steps beside the night panel: about you, professional details, practice and fees.
// Sends the same fields as before to POST /doctors/register, plus the government ID the backend already accepts.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Check, X, Camera, FileText, IdCard, Info } from "lucide-react";
import Night, { Moon } from "./Night";
import { errMsg } from "./lib";

const QUALIFICATIONS = ["MBBS", "MD (Psychiatry)", "DNB (Psychiatry)", "DM (Psychiatry)", "MRCPsych", "M.Phil (Clinical Psychology)", "Ph.D (Clinical Psychology)", "M.Phil (Psychiatric Social Work)", "MA (Clinical Psychology)", "MSc (Clinical Psychology)", "MSW (Psychiatric Social Work)", "PG Diploma (Psychiatry)", "PG Diploma (Clinical Psychology)", "PG Diploma (Counseling)", "PsyD (Clinical Psychology)", "Other"];
const SPECIALIZATIONS = ["General Psychiatry", "Clinical Psychology", "Counseling Psychology", "Child and Adolescent Psychiatry", "Child and adolescent mental health", "Addiction Psychiatry", "Neuropsychiatry", "Community Mental Health", "Cognitive Behavioral Therapy (CBT)", "Psychotherapy", "Psychiatric Social Work", "Behavioral Medicine", "Sleep Medicine", "Other"];
const STEPS = ["About you", "Professional details", "Practice and fees"];

interface F { name: string; email: string; cc: string; phone: string; gender: string; qualification: string; quals: string[]; specialization: string; license: string; experience: string; fee: string }

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [f, setF] = useState<F>({ name: "", email: "", cc: "+1", phone: "", gender: "", qualification: "", quals: [], specialization: "", license: "", experience: "", fee: "" });
  const [tag, setTag] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [licDoc, setLicDoc] = useState<File | null>(null);
  const [govt, setGovt] = useState<File | null>(null);
  const [bad, setBad] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [fromGoogle, setFromGoogle] = useState(false);

  useEffect(() => {
    try {
      const g = JSON.parse(sessionStorage.getItem("googleUserData") || "null");
      if (g) { setF((x) => ({ ...x, email: g.email || "", name: g.name || "" })); setFromGoogle(!!g.email); sessionStorage.removeItem("googleUserData"); }
    } catch { /* nothing saved */ }
  }, []);

  const set = (k: keyof F, v: string | string[]) => { setF({ ...f, [k]: v }); setBad(bad.filter((b) => b !== k)); };
  const addTag = () => { const t = tag.trim(); if (t && !f.quals.includes(t)) set("quals", [...f.quals, t]); setTag(""); };
  const check = (): string[] => {
    const b: string[] = [];
    if (step === 0) {
      if (f.name.trim().length < 2) b.push("name");
      if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) b.push("email");
      if (!/^\d{10}$/.test(f.phone)) b.push("phone");
      if (!f.gender) b.push("gender");
    } else if (step === 1) {
      if (!f.qualification) b.push("qualification");
      if (!f.specialization) b.push("specialization");
      if (!f.license.trim()) b.push("license");
      if (f.experience === "") b.push("experience");
    } else if (f.fee === "") b.push("fee");
    return b;
  };
  const next = async () => {
    const b = check(); setBad(b);
    if (b.length) { setErr("Please fill in the fields marked in red."); return; }
    setErr("");
    if (step < 2) { setStep(step + 1); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("name", f.name.trim()); fd.append("email", f.email.trim()); fd.append("phoneNumber", f.phone); fd.append("countryCode", f.cc);
      fd.append("gender", f.gender); fd.append("qualification", f.qualification); fd.append("additionalQualifications", JSON.stringify(f.quals));
      fd.append("specialization", f.specialization); fd.append("medicalLicenseNumber", f.license.trim());
      fd.append("experience", String(parseInt(f.experience, 10))); fd.append("consultationFee", String(parseInt(f.fee, 10)));
      if (photo) fd.append("doctorPhoto", photo);
      if (licDoc) fd.append("medicalLicense", licDoc);
      if (govt) fd.append("govtId", govt);
      const r = await axios.post("https://zenomi.elitceler.com/api/v1/doctors/register", fd, { headers: { "Content-Type": "multipart/form-data" } });
      if (r.status === 201) navigate("/doctor/pending");
    } catch (e) {
      setErr(errMsg(e, "Registration did not go through. Please check your details and try again."));
    } finally { setBusy(false); }
  };

  const cls = (k: string, extra = "") => `zf ${extra}${bad.includes(k) ? " bad" : ""}`;
  const file = (icon: React.ReactNode, title: string, hint: string, v: File | null, on: (x: File | null) => void, accept: string) => (
    <div className="zfile s2">
      {icon}<div><b>{title}</b><small>{v ? `${v.name} · ${Math.round(v.size / 1024)} KB` : hint}</small></div>
      <label>{v ? "Change" : "Upload"}<input type="file" accept={accept} onChange={(e) => on(e.target.files?.[0] || null)} /></label>
    </div>
  );

  const left = (
    <>
      <div className="zn-lt"><span className="zn-sl"><img src="/zenomiIcon.png" alt="" /></span><b>Zenomi Health</b></div>
      <div className="hide-d"><Moon arc={false} /></div>
      <h2 style={{ marginTop: 40 }}>Join Zenomi as a clinician</h2>
      <p>Three short steps. Nothing is lost when you go back.</p>
      <div className="zn-steps">
        {STEPS.map((s, i) => <div key={s} className={i < step ? "d" : i === step ? "c" : ""}><i>{i < step ? <Check size={16} /> : i + 1}</i>{s}</div>)}
      </div>
    </>
  );

  return (
    <Night left={left} reg>
      <div className="zn-kstep">{STEPS.map((s, i) => <span key={s} className={i < step ? "d" : i === step ? "c" : ""} />)}</div>
      <div className="zn-kstl">Step {step + 1} of 3</div>
      <h3>{step === 0 ? "About you" : step === 1 ? "Your professional details" : "Practice and fees"}</h3>
      <p className="zn-p">{step === 0 ? "Teens see your name and photo." : step === 1 ? "We check these before you can see teens." : "What one session costs."}</p>
      <div className="zform">
        {step === 0 && <>
          <label className={cls("name")}><small>Full name</small><input value={f.name} onChange={(e) => set("name", e.target.value)} /></label>
          <label className={cls("email", fromGoogle ? "lk" : "")}><small>Email{fromGoogle ? " · from your sign in" : ""}</small><input type="email" value={f.email} readOnly={fromGoogle} onChange={(e) => set("email", e.target.value)} /></label>
          <div className="zform" style={{ gridTemplateColumns: "110px 1fr", gap: 8 }}>
            <label className="zf"><small>Code</small><select value={f.cc} onChange={(e) => set("cc", e.target.value)}><option value="+1">US +1</option><option value="+91">IN +91</option></select></label>
            <label className={cls("phone")}><small>Phone number</small><input inputMode="numeric" maxLength={10} value={f.phone} onChange={(e) => set("phone", e.target.value.replace(/\D/g, ""))} /></label>
          </div>
          <div className={cls("gender")}><small>Gender</small>
            <div className="zseg">{[["MALE", "Male"], ["FEMALE", "Female"], ["OTHER", "Other"]].map(([v, l]) => <button key={v} type="button" className={f.gender === v ? "on" : ""} onClick={() => set("gender", v)}>{l}</button>)}</div>
          </div>
          {file(<Camera className="lc" />, "Profile photo", "A clear photo of you", photo, setPhoto, "image/*")}
        </>}
        {step === 1 && <>
          <label className={cls("qualification")}><small>Qualification</small><select value={f.qualification} onChange={(e) => set("qualification", e.target.value)}><option value="">Choose</option>{QUALIFICATIONS.map((q) => <option key={q}>{q}</option>)}</select></label>
          <label className={cls("specialization")}><small>Specialisation</small><select value={f.specialization} onChange={(e) => set("specialization", e.target.value)}><option value="">Choose</option>{SPECIALIZATIONS.map((q) => <option key={q}>{q}</option>)}</select></label>
          <div className="zf s2"><small>Additional qualifications</small>
            <div className="ztag">
              {f.quals.map((q) => <span key={q}>{q}<button type="button" aria-label={`Remove ${q}`} onClick={() => set("quals", f.quals.filter((x) => x !== q))}><X size={12} /></button></span>)}
              <input value={tag} placeholder="+ Add, then press Enter" onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }} onBlur={addTag} />
            </div>
          </div>
          <label className={cls("license")}><small>Medical license number</small><input value={f.license} onChange={(e) => set("license", e.target.value)} /></label>
          <label className={cls("experience")}><small>Years of experience</small><input inputMode="numeric" maxLength={2} value={f.experience} onChange={(e) => set("experience", e.target.value.replace(/\D/g, ""))} /></label>
          {file(<FileText className="lc" />, "License document", "PDF or photo", licDoc, setLicDoc, ".pdf,.jpg,.jpeg,.png")}
          {file(<IdCard className="lc" />, "Government ID", "PDF or photo", govt, setGovt, ".pdf,.jpg,.jpeg,.png")}
        </>}
        {step === 2 && <>
          <label className={cls("fee", "s2")}><small>Consultation fee, one session</small><input inputMode="numeric" value={f.fee} onChange={(e) => set("fee", e.target.value.replace(/\D/g, ""))} /></label>
          <div className="zn-note s2"><Info size={16} style={{ flex: "none", marginTop: 2 }} /><span>Next, our team checks your license and ID. This usually takes 1 to 2 working days.</span></div>
        </>}
      </div>
      {err && <div className="zn-err">{err}</div>}
      <div className="zn-btns">
        {step > 0 ? <button className="zn-b g" onClick={() => { setErr(""); setStep(step - 1); }}>Back</button> : <button className="zn-b g" onClick={() => navigate("/doctor/login")}>Back to sign in</button>}
        <button className="zn-b p" disabled={busy} onClick={next}>{step < 2 ? "Next" : busy ? "Sending" : "Send for review"}</button>
      </div>
    </Night>
  );
}
