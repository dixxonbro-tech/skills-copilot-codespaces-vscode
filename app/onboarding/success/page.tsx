'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import ImportSimulation from '@/components/onboarding/ImportSimulation';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase';

function SuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get('session_id');
  const planParam = searchParams.get('plan') ?? 'sp1';
  const workspaceParam = searchParams.get('workspace') ?? (planParam === 'a1' ? 'agency' : 'solo_planner');

  const [verifying, setVerifying] = useState(true);
  const [alreadyOnboarded, setAlreadyOnboarded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const verifyPayment = async () => {
      try {
        let { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          await new Promise((r) => setTimeout(r, 400));
          const retry = await supabase.auth.getSession();
          session = retry.data.session;
        }

        let resolvedWorkspace = workspaceParam;
        let resolvedPlan = planParam;
        let completed = false;

        if (session?.access_token) {
          const res = await fetch('/api/onboarding/verify-checkout', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({
              sessionId: sessionId ?? undefined,
              plan: planParam,
              workspace: workspaceParam,
            }),
          });
          if (res.ok) {
            const json = (await res.json()) as {
              onboardingCompleted?: boolean;
              workspaceType?: string;
              plan?: string;
            };
            completed = Boolean(json.onboardingCompleted);
            if (json.workspaceType) resolvedWorkspace = json.workspaceType;
            if (json.plan) resolvedPlan = json.plan.toLowerCase();
          }
        }

        if (cancelled) return;
        setAlreadyOnboarded(completed);
        setVerifying(false);

        if (!completed) {
          setTimeout(() => {
            if (!cancelled) {
              router.replace(
                `/onboarding?step=profile&paid=1&workspace=${encodeURIComponent(resolvedWorkspace)}&plan=${encodeURIComponent(resolvedPlan)}`
              );
            }
          }, 1200);
        }
      } catch {
        if (!cancelled) {
          setVerifying(false);
          setTimeout(() => {
            if (!cancelled) {
              router.replace(
                `/onboarding?step=profile&paid=1&workspace=${encodeURIComponent(workspaceParam)}&plan=${encodeURIComponent(planParam)}`
              );
            }
          }, 1200);
        }
      }
    };

    void verifyPayment();
    return () => { cancelled = true; };
  }, [sessionId, planParam, workspaceParam, router]);

  if (verifying) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen">
        <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mb-4" />
        <h2 className="text-xl font-medium text-white">Securing your subscription…</h2>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-screen px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center mb-8"
      >
        <div className="mx-auto w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold text-white">Payment Successful!</h1>
        {!alreadyOnboarded && (
          <p className="text-zinc-400 mt-2 text-sm">
            Next up: fill in your profile and workspace details…
          </p>
        )}
      </motion.div>

      {alreadyOnboarded && <ImportSimulation />}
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
