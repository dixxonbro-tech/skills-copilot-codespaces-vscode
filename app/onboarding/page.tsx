'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Phase1Profile from '@/components/onboarding/Phase1Profile';
import Phase2Company from '@/components/onboarding/Phase2Company';
import PricingTiers from '@/components/onboarding/PricingTiers';
import ImportSimulation from '@/components/onboarding/ImportSimulation';
import { useRouter } from 'next/navigation';

type OnboardingStep = 'profile' | 'pricing' | 'company' | 'importing';

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<OnboardingStep>('profile');
  const [ownerData, setOwnerData] = useState<any>(null);
  const [companyData, setCompanyData] = useState<any>(null);

  const handleProfileComplete = (data: any) => {
    setOwnerData(data);
    setStep('pricing');
  };

  const handlePricingSelect = (tier: string) => {
    // In a real app, this redirects to Stripe checkout.
    // For now, we simulate successful payment and proceed to Phase 2.
    setStep('company');
  };

  const handleCompanyComplete = (data: any) => {
    setCompanyData(data);
    setStep('importing');
  };

  const handleImportComplete = () => {
    // Navigate to dashboard after final setup
    router.push('/dashboard');
  };

  return (
    <main className="flex-1 flex flex-col items-center justify-start py-8 px-4 min-h-0 overflow-y-auto">
      <AnimatePresence mode="wait">
        {step === 'profile' && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <Phase1Profile onComplete={handleProfileComplete} />
          </motion.div>
        )}

        {step === 'pricing' && (
          <motion.div
            key="pricing"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <div className="w-full max-w-5xl mx-auto">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-white">Select Your Zyntune Tier</h2>
                <p className="text-zinc-400 mt-2">Choose the right plan to manage your new workspace.</p>
              </div>
              <PricingTiers />
              <div className="mt-8 flex justify-center">
                <button 
                  onClick={() => handlePricingSelect('simulated')} 
                  className="text-zinc-500 hover:text-white underline text-sm"
                >
                  [Simulate Successful Payment]
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {step === 'company' && (
          <motion.div
            key="company"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <Phase2Company onComplete={handleCompanyComplete} />
          </motion.div>
        )}

        {step === 'importing' && (
          <motion.div
            key="importing"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full"
          >
            <ImportSimulation />
            {/* The import simulation currently doesn't call an onComplete, we should ideally hook it up. */}
            <div className="mt-8 flex justify-center">
                <button 
                  onClick={handleImportComplete} 
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium"
                >
                  Go to Dashboard
                </button>
              </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
