// Profile: who you are, every professional field, a few rows, and Log out.
import { useNavigate } from "react-router-dom";
import { User, CalendarCheck, CircleHelp, LogOut, ChevronRight, Pencil } from "lucide-react";
import { useShell, Loading, Pill, Avatar } from "./DoctorShell";

export const cap = (s?: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "");

export default function Profile() {
  const navigate = useNavigate();
  const { profile: p, logout } = useShell();
  if (!p) return <Loading />;
  const rows = [
    { icon: User, label: "Personal information", to: "/profile/edit" },
    { icon: CalendarCheck, label: "Availability", to: "/appointments/set-availability" },
    { icon: CircleHelp, label: "Help and support", to: "/support" },
  ];
  const docs = [p.licenseUrl ? "License" : "", p.govtIdUrl ? "Government ID" : ""].filter(Boolean).join(", ");
  return (
    <div>
      <div className="zd-h"><div><h1>Profile</h1><p>Your account and settings</p></div></div>
      <div className="zg zg2e">
        <div className="zc">
          <div className="zpf">
            <span className="zd-av"><Avatar name={p.name} src={p.profilePicture} /></span>
            <div style={{ minWidth: 0 }}>
              <h2>{p.name}</h2>
              <p className="zmut" style={{ margin: 0, overflowWrap: "anywhere" }}>{p.email}</p>
              {p.profileStatus === "APPROVED" && <div style={{ marginTop: 6 }}><Pill k="ok">Verified clinician</Pill></div>}
            </div>
            <div style={{ marginLeft: "auto" }}><button className="zb p" onClick={() => navigate("/profile/edit")}><Pencil />Edit profile</button></div>
          </div>
          <div style={{ marginTop: 14 }}>
            {rows.map((r) => (
              <button key={r.label} className="zprow" onClick={() => navigate(r.to)}>
                <span className="ic"><r.icon /></span><b>{r.label}</b><ChevronRight className="ch" />
              </button>
            ))}
            <button className="zprow out" onClick={logout}><span className="ic"><LogOut /></span><b>Log out</b></button>
          </div>
        </div>
        <div className="zc">
          <h4>Your details<button className="lnk" onClick={() => navigate("/profile/edit")}>Edit</button></h4>
          <div className="zdl">
            <span>Phone</span><b>{`${p.countryCode || ""} ${p.phoneNumber || ""}`.trim() || "Not given"}</b>
            <span>Gender</span><b>{cap(p.gender) || "Not given"}</b>
            <span>Qualification</span><b>{p.qualification}</b>
            <span>More qualifications</span><b>{p.additionalQualifications?.length ? p.additionalQualifications.join(", ") : "None"}</b>
            <span>Specialisation</span><b>{p.specialization}</b>
            <span>License number</span><b>{p.medicalLicenseNumber}</b>
            <span>Experience</span><b>{p.experience} {p.experience === 1 ? "year" : "years"}</b>
            <span>Documents</span><b>{docs || "None uploaded"}</b>
            <span>Work location</span><b>{p.workLocation || "Not given"}</b>
            <span>Consultation fee</span><b>{p.consultationFee != null ? `${p.consultationFee} a session` : "Not given"}</b>
          </div>
        </div>
      </div>
    </div>
  );
}
