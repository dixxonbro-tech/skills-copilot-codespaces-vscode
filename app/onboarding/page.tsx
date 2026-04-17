'use client';

import EcosystemSyncSlide from '@/components/onboarding/EcosystemSyncSlide';

export default function OnboardingPage() {
  return (
    <main className="min-h-screen bg-[#121212]">
      <EcosystemSyncSlide 
        onNext={() => console.log('Going to next step...')} 
        onBack={() => console.log('Going back...')} 
      />
    </main>
  );
}
