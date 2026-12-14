'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import ImportSimulation from '@/components/onboarding/ImportSimulation';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [verifying, setVerifying] = useState(true);

  useEffect(() => {
    let cancelled = false;
    // In a real app, you would verify the session_id with your backend
    // to ensure payment was actually successful and provision the tenant
    const verifyPayment = async () => {
      // Simulate verification delay
      await new Promise((resolve) => setTimeout(resolve, 1500));
      if (!cancelled) setVerifying(false);
    };

    if (sessionId) {
      void verifyPayment();
    } else {
      // No session id, maybe redirect or error out
      void Promise.resolve().then(() => {
        if (!cancelled) setVerifying(false);
      });
    }
    return () => { cancelled = true; };
  }, [sessionId]);

  if (verifying) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen">
         <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mb-4" />
         <h2 className="text-xl font-medium text-white">Verifying payment...</h2>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-screen">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center mb-8"
      >
        <div className="mx-auto w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold text-white">Payment Successful!</h1>
      </motion.div>
      
      <ImportSimulation />
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<div className="flex-1 min-h-screen" />}>
      <SuccessContent />
    </Suspense>
  );
}
