import { useState, useEffect } from "react";
import { OnboardingFlow } from "./components/templates/OnboardingFlow";
import { Dashboard } from "./components/pages/Dashboard";
import { OnboardingComplete } from "./components/pages/OnboardingComplete";
import { ClientPortal } from "./components/pages/ClientPortal";
import { VendorView } from "./components/pages/VendorView";
import { ClientSigningPortal } from "./components/pages/ClientSigningPortal";
import { ClientSigningPortalEnhanced } from "./components/pages/ClientSigningPortalEnhanced";
import { BookingLeadCapture } from "./components/pages/BookingLeadCapture";
import { DJPerformanceView } from "./components/pages/DJPerformanceView";
import { ViewSwitcher } from "./components/organisms/ViewSwitcher";

type ViewType = "onboarding" | "callback" | "dashboard" | "portal" | "vendor" | "signing" | "signing-enhanced" | "booking" | "dj";

export default function App() {
  const [view, setView] = useState<ViewType>("onboarding");

  useEffect(() => {
    // Check if we're in OAuth callback mode
    const path = window.location.pathname;
    if (path.includes("/dashboard/onboarding-complete")) {
      setView("callback");
    } else if (path.includes("/dj")) {
      setView("dj");
    } else if (path.includes("/vendor")) {
      setView("vendor");
    } else if (path.includes("/signing-flow")) {
      setView("signing-enhanced");
    } else if (path.includes("/signing")) {
      setView("signing");
    } else if (path.includes("/booking")) {
      setView("booking");
    } else if (path.includes("/portal")) {
      setView("portal");
    } else if (path.includes("/dashboard")) {
      setView("dashboard");
    }
  }, []);

  // Simple client-side routing
  if (view === "callback") {
    return (
      <>
        <OnboardingComplete />
        <ViewSwitcher />
      </>
    );
  }

  if (view === "dj") {
    return (
      <>
        <DJPerformanceView />
        <ViewSwitcher />
      </>
    );
  }

  if (view === "vendor") {
    return (
      <>
        <VendorView />
        <ViewSwitcher />
      </>
    );
  }

  if (view === "signing") {
    return (
      <>
        <ClientSigningPortal />
        <ViewSwitcher />
      </>
    );
  }

  if (view === "signing-enhanced") {
    return (
      <>
        <ClientSigningPortalEnhanced />
        <ViewSwitcher />
      </>
    );
  }

  if (view === "booking") {
    return (
      <>
        <BookingLeadCapture />
        <ViewSwitcher />
      </>
    );
  }

  if (view === "portal") {
    return (
      <>
        <ClientPortal />
        <ViewSwitcher />
      </>
    );
  }

  if (view === "dashboard") {
    return (
      <>
        <Dashboard />
        <ViewSwitcher />
      </>
    );
  }

  return (
    <>
      <div className="size-full flex items-center justify-center bg-gradient-to-br from-[#121212] via-[#1a1a1a] to-[#0d0d0d]">
        <OnboardingFlow />
      </div>
      <ViewSwitcher />
    </>
  );
}