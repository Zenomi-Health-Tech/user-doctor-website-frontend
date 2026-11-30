import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "@/utils/api";
import "@/components/teen/teen.css";

// Teen phone header (under 1024px): Zenomi logo on the left, the teen's initial on the right.
export default function PhoneHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [initial, setInitial] = useState("");
  useEffect(() => {
    api.get("/users/profile").then((r) => setInitial((r.data?.data?.name || "").trim().charAt(0).toUpperCase())).catch(() => {});
  }, []);
  const dark = pathname.startsWith("/sleep-tracker") || pathname.startsWith("/mindfulness");
  return (
    <div className={`tn thead${dark ? " dk" : ""}`}>
      <span className="mb-lg"><span className="au-logo"><img src="/zenomiIcon.png" alt="" /></span><b>Zenomi Health</b></span>
      <button className="mb-av" onClick={() => navigate("/profile")} aria-label="Profile">{initial || "Z"}</button>
    </div>
  );
}
