import { lazy } from "react"
import Appointments from "@/components/internal/Appointments/Appointments"
import { isDoctorToken } from "@/components/doctor/lib"

const DoctorAppointments = lazy(() => import("@/components/doctor/Appointments"))

const AppointmentsPage = () => {
  return isDoctorToken() ? <DoctorAppointments /> : <Appointments/>
}

export default AppointmentsPage
