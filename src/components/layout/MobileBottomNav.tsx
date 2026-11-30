import { useLocation, useNavigate } from "react-router-dom";
import "@/components/teen/teen.css";

// Teen phone bar (review M sections): Home, Stats, Mind, Calendar, Profile in the plum pill.
// Clinicians never see this one: they get their own bar in DoctorShell.
const tabs = [
  { icon: "home", label: "Home", path: "/dashboard", also: ["/", "/reset-kit", "/saved", "/my-plan"] },
  { icon: "pie_chart", label: "Stats", path: "/results" },
  { icon: "self_improvement", label: "Mind", path: "/mindfulness", mind: true },
  { icon: "calendar_month", label: "Calendar", path: "/appointments" },
  { icon: "person", label: "Profile", path: "/profile" },
];

export default function MobileBottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dark = pathname.startsWith("/sleep-tracker") || pathname.startsWith("/mindfulness");
  return (
    <nav className="tn tbar">
      <div className={`mnav${dark ? " mdark" : ""}`}>
        {tabs.map((t) => {
          const on = pathname === t.path || pathname.startsWith(t.path + "/") || (t.also || []).some((p) => pathname === p || pathname.startsWith(p + "/"));
          return (
            <a key={t.path} className={on ? "on" : t.mind ? "mind" : ""} onClick={() => navigate(t.path)} role="button" tabIndex={0}>
              <span className={`ms${on ? " f" : ""}`}>{t.icon}</span>
              <span>{t.label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
