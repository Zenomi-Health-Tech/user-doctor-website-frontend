import { lazy } from "react"
import Profile from "@/components/internal/Profile/Profile"
import { isDoctorToken } from "@/components/doctor/lib"

const DoctorProfile = lazy(() => import("@/components/doctor/Profile"))

const ProfilePage = () => {
  return isDoctorToken() ? <DoctorProfile /> : <Profile/>
}

export default ProfilePage
