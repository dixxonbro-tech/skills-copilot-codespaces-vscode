'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ZynnChat from '@/components/onboarding/ZynnChat';
import PricingTiers from '@/components/onboarding/PricingTiers';
import ImportSimulation from '@/components/onboarding/ImportSimulation';

type OnboardingStep = 'chat' | 'pricing' | 'importing';

export default function OnboardingPage() {
  const [step, setStep] = useState<OnboardingStep>('chat');
  const [companyInfo, setCompanyInfo] = useState<any>(null);

  const handleChatComplete = (data: any) => {
    setCompanyInfo(data);
    setStep('pricing');
  };

  const handlePricingSelect = (tier: string) => {
    // In a real app, we would process payment here.
    // For now, we simulate success and move to import.
    setStep('importing');
  };

  return (
    <main className="flex-1 flex flex-col items-center justify-center p-4">
      <AnimatePresence mode="wait">
        {step === 'chat' && (
          <motion.div
            key="chat"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-white">Welcome to Zyntune</h1>
              <p className="text-zinc-400 mt-2">Let's get your workspace set up.</p>
            </div>
            <ZynnChat onComplete={handleChatComplete} />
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
            <PricingTiers />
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
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
