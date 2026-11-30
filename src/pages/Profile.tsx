import { lazy } from "react"
import TeenProfile from "@/components/teen/TeenProfile"
import { isDoctorToken } from "@/components/doctor/lib"

const DoctorProfile = lazy(() => import("@/components/doctor/Profile"))

const ProfilePage = () => {
  return isDoctorToken() ? <DoctorProfile /> : <TeenProfile />
}

export default ProfilePage
