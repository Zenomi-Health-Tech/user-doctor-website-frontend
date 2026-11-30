import { lazy } from "react";
import DashBoardTESING from "@/components/internal/dashboard/DashBoard"
import { isDoctorToken } from "@/components/doctor/lib";

const DoctorHome = lazy(() => import("@/components/doctor/Home"));

const Dashboard = () => {
  return isDoctorToken() ? <DoctorHome /> : <DashBoardTESING/>
}

export default Dashboard
