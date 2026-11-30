import { lazy } from "react"
import Support from "@/components/internal/Support/Support"
import { isDoctorToken } from "@/components/doctor/lib"

const DoctorSupport = lazy(() => import("@/components/doctor/Support"))

const SupportPage = () => {
  return isDoctorToken() ? <DoctorSupport /> : <Support/>
}

export default SupportPage
