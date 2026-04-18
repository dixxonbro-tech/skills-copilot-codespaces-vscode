import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { ConciergeModal } from "../organisms/ConciergeModal";
import { FormGroup } from "../molecules/FormGroup";
import { BrandUploadZone } from "../molecules/BrandUploadZone";
import { WorkspaceSyncCard } from "../molecules/WorkspaceSyncCard";
import { projectId, publicAnonKey } from "../../../../utils/supabase/info";
import { createClient } from "@/lib/supabase/client";

interface OnboardingData {
  agencyName: string;
  industryType: string;
  phoneNumber: string;
  role: string;
  eventTypesCount: string;
  brandLogo: File | null;
  workspace: "google" | "microsoft" | "apple" | null;
}

export function OnboardingFlow() {
  const [currentStep, setCurrentStep] = useState(0);
  const [data, setData] = useState<OnboardingData>({
    agencyName: "",
    industryType: "",
    phoneNumber: "",
    role: "Agency Owner",
    eventTypesCount: "",
    brandLogo: null,
    workspace: null
  });

  const specialtyOptions = [
    "Event Planning",
    "Event Management",
    "Wedding Planner",
    "Day of Coordination",
    "Event Banquets",
    "DJ & Event Audio",
    "Lighting"
  ];

  const [currentSpecialtyIndex, setCurrentSpecialtyIndex] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [onboardingId, setOnboardingId] = useState<string | null>(null);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSpecialtyIndex((prev) => (prev + 1) % specialtyOptions.length);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const handleWorkspaceSelect = async (workspace: "google" | "microsoft" | "apple") => {
    setData({ ...data, workspace });
    setIsSyncing(true);
    setAuthError(null);

    try {
      // Map provider names to Supabase OAuth provider IDs
      const providerMap = {
        google: 'google',
        microsoft: 'azure', // Supabase uses 'azure' for Microsoft
        apple: 'apple'
      };

      const providerId = providerMap[workspace];
      const supabase = createClient();

      const { data: authData, error } = await supabase.auth.signInWithOAuth({
        provider: providerId as any,
        options: {
          redirectTo: `${window.location.origin}/dashboard/onboarding-complete`,
          // Request calendar access for Google Workspace
          scopes: workspace === 'google'
            ? 'https://www.googleapis.com/auth/calendar.readonly'
            : undefined
        }
      });

      if (error) throw error;

      // Note: The page will redirect to the provider's OAuth login screen
      // User will be redirected back after successful authentication

    } catch (error: any) {
      console.error('OAuth authentication error:', error.message);
      setAuthError('Failed to connect. Please try again.');
      setIsSyncing(false);
      setData({ ...data, workspace: null });
    }
  };

  const handleNext = async () => {
    if (currentStep < 2) {
      setCurrentStep(currentStep + 1);
    } else {
      // Complete onboarding - save to Supabase
      try {
        const response = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-f4dd0d41/onboarding`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${publicAnonKey}`,
            },
            body: JSON.stringify({
              agencyName: data.agencyName,
              industryType: data.industryType,
              phoneNumber: data.phoneNumber,
              role: data.role,
              eventTypesCount: data.eventTypesCount,
              workspace: data.workspace,
            }),
          }
        );

        const result = await response.json();

        if (result.success) {
          console.log("Onboarding saved successfully:", result);

          // Upload logo if present
          if (logoDataUrl && result.onboardingId) {
            await uploadLogo(result.onboardingId, logoDataUrl);
          }

          setOnboardingId(result.onboardingId);

          // Navigate to dashboard
          setTimeout(() => {
            window.location.href = "/dashboard";
          }, 1500);
        } else {
          console.error("Failed to save onboarding:", result.error);
          alert("Failed to save onboarding data. Please try again.");
        }
      } catch (error) {
        console.error("Error during onboarding completion:", error);
        alert("An error occurred. Please try again.");
      }
    }
  };

  const uploadLogo = async (id: string, dataUrl: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4dd0d41/upload-logo`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            onboardingId: id,
            logoData: dataUrl,
            filename: data.brandLogo?.name || 'logo.png',
          }),
        }
      );

      const result = await response.json();
      if (result.success) {
        console.log("Logo uploaded successfully");
      }
    } catch (error) {
      console.error("Error uploading logo:", error);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceedStep1 = data.agencyName && data.industryType && data.phoneNumber && data.role && data.eventTypesCount;
  const canProceedStep2 = data.brandLogo !== null;
  const canProceedStep3 = data.workspace !== null && !isSyncing;

  const canProceed = Boolean([canProceedStep1, canProceedStep2, canProceedStep3][currentStep]);

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 1000 : -1000,
      opacity: 0
    }),
    center: {
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => ({
      x: direction < 0 ? 1000 : -1000,
      opacity: 0
    })
  };

  const greetings = [
    "Let's build your command center.",
    "Upload your mark.",
    "Sync your ecosystem."
  ];

  const nextLabels = [
    "Continue",
    "Continue",
    isSyncing ? "Authorizing Redirect..." : "Initialize Engine"
  ];

  return (
    <ConciergeModal
      currentStep={currentStep + 1}
      totalSteps={3}
      greeting={greetings[currentStep]}
      onBack={currentStep > 0 ? handleBack : undefined}
      onNext={handleNext}
      nextLabel={nextLabels[currentStep]}
      canProceed={canProceed}
    >
      {/* Slide 1: Identity */}
      {currentStep === 0 && (
        <motion.div
          key="slide1"
          custom={1}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="space-y-6"
        >
          <FormGroup
            label="Agency Name"
            value={data.agencyName}
            onChange={(value) => setData({ ...data, agencyName: value })}
            placeholder="Zyntune Events"
          />
          <FormGroup
            label="Industry Type"
            value={data.industryType}
            onChange={(value) => setData({ ...data, industryType: value })}
            placeholder={specialtyOptions[currentSpecialtyIndex]}
          />
          <FormGroup
            label="Phone Number"
            value={data.phoneNumber}
            onChange={(value) => setData({ ...data, phoneNumber: value })}
            placeholder="+1 (555) 000-0000"
          />
          <div className="grid grid-cols-2 gap-4">
            <FormGroup
              label="Role"
              value={data.role}
              onChange={(value) => setData({ ...data, role: value })}
              placeholder="Agency Owner"
            />
            <FormGroup
              label="Event Types / Packages"
              value={data.eventTypesCount}
              onChange={(value) => setData({ ...data, eventTypesCount: value })}
              placeholder="e.g. 5"
            />
          </div>
        </motion.div>
      )}

      {/* Slide 2: Aesthetic */}
      {currentStep === 1 && (
        <motion.div
          key="slide2"
          custom={1}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <BrandUploadZone
            onUpload={(file, dataUrl) => {
              setData({ ...data, brandLogo: file });
              setLogoDataUrl(dataUrl);
            }}
          />
        </motion.div>
      )}

      {/* Slide 3: The Engine */}
      {currentStep === 2 && (
        <motion.div
          key="slide3"
          custom={1}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          {/* Error Message Display */}
          {authError && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 bg-[var(--red)]/10 border border-[var(--red)] text-[var(--red)] rounded-lg text-sm"
            >
              {authError}
            </motion.div>
          )}

          <div className="grid grid-cols-3 gap-6">
            <WorkspaceSyncCard
              provider="google"
              isSelected={data.workspace === "google"}
              isSyncing={data.workspace === "google" && isSyncing}
              onSelect={() => handleWorkspaceSelect("google")}
            />
            <WorkspaceSyncCard
              provider="microsoft"
              isSelected={data.workspace === "microsoft"}
              isSyncing={data.workspace === "microsoft" && isSyncing}
              onSelect={() => handleWorkspaceSelect("microsoft")}
            />
            <WorkspaceSyncCard
              provider="apple"
              isSelected={data.workspace === "apple"}
              isSyncing={data.workspace === "apple" && isSyncing}
              onSelect={() => handleWorkspaceSelect("apple")}
            />
          </div>
        </motion.div>
      )}
    </ConciergeModal>
  );
}
