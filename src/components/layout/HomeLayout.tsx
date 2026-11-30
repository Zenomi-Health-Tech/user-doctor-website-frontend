import React, { Suspense, lazy, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { trackPageView } from "@/utils/track";
import { SidebarProvider } from "../ui/sidebar";
import { AppSidebar } from "./sidebar";
import Header from "./header";
import MobileBottomNav from "./MobileBottomNav";
import PhoneHeader from "./PhoneHeader";
import { isDoctorToken } from "@/components/doctor/lib";

// Clinicians get their own frame (sidebar, top bar, phone bar); teens keep this one unchanged.
const DoctorShell = lazy(() => import("@/components/doctor/DoctorShell"));

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { isDoctor, user } = useAuth();
  // Teen section views for analytics; clinicians are not tracked here.
  useEffect(() => {
    if (user && !isDoctor) trackPageView(pathname);
  }, [pathname, user, isDoctor]);

  if (isDoctorToken()) {
    return <Suspense fallback={null}><DoctorShell>{children}</DoctorShell></Suspense>;
  }

  return (
    <SidebarProvider>
      <main className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col w-full">
          {/* Header only on desktop */}
          <div className="hidden lg:block">
            <Header />
          </div>
          {/* Phone header: logo and avatar (review M sections) */}
          <PhoneHeader />
          <div className="flex-1 overflow-auto pb-28 lg:pb-4 bg-transparent">
            {children}
          </div>
        </div>
      </main>
      <MobileBottomNav />
    </SidebarProvider>
  );
}