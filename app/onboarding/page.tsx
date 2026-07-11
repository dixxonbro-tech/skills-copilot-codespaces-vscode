'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Phase1Profile from '@/components/onboarding/Phase1Profile';
import Phase2Company from '@/components/onboarding/Phase2Company';
import PricingTiers from '@/components/onboarding/PricingTiers';
import ImportSimulation from '@/components/onboarding/ImportSimulation';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { Check, Loader2 } from 'lucide-react';
import { completeOnboarding, WorkspaceType } from '@/app/actions/onboarding';
import WorkspaceSelection from '@/components/onboarding/WorkspaceSelection';

type OnboardingStep = 'workspace' | 'profile' | 'pricing' | 'company' | 'importing';

const STEPS: { id: OnboardingStep; label: string }[] = [
  { id: 'workspace', label: 'Role' },
  { id: 'profile', label: 'Profile' },
  { id: 'pricing', label: 'Plan' },
  { id: 'company', label: 'Agency' },
  { id: 'importing', label: 'Setup' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { setRole, setAgencyName, setLiteMode, setDashboardPreferences } = useAppStore();
  const [step, setStep] = useState<OnboardingStep>('workspace');
  const [ownerData, setOwnerData] = useState<Record<string, string> | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  // ── Step 0: Workspace Selection ───────────────────────────────────────────────
  const handleWorkspaceSelect = useCallback(async (type: WorkspaceType) => {
    setIsSaving(true);
    setError(null);
    try {
      const result = await completeOnboarding(type);
      if (result?.success) {
        if (result.workspaceType === 'solo_planner') {
          setLiteMode(true);
          // Server action handles the redirect via Next.js redirect().
          // This client-side push is a safety net in case the server redirect
          // is intercepted (e.g., by a catch block or middleware edge case).
          router.push('/dashboard');
        } else {
          setLiteMode(false);
          setStep('profile');
        }
      } else if (result?.message) {
        setError(result.message);
      }
    } catch {
      // If the server action throws a NEXT_REDIRECT, it gets re-thrown here.
      // We treat any error after a solo selection as a successful redirect attempt.
      if (type === 'solo_planner') {
        setLiteMode(true);
        router.push('/dashboard');
        return;
      }
      setError('An error occurred during onboarding. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [setLiteMode, router]);

  // ── Step 1: Profile → write profile row to Supabase ──────────────────────────
  const handleProfileComplete = useCallback(async (data: Record<string, string>) => {
    setOwnerData(data);
    setIsSaving(true);
    setError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').upsert({
          id: user.id,
          first_name: data.firstName,
          last_name: data.lastName,
          display_name: data.displayName || `${data.firstName} ${data.lastName}`,
          role: 'Mastermind',
          phone: data.phone || null,
          zip_code: data.zipCode || null,
          updated_at: new Date().toISOString(),
        });
      }
    } catch {
      // Non-blocking — proceed anyway even if Supabase write fails
    } finally {
      setIsSaving(false);
      setStep('pricing');
    }
  }, []);

  // ── Step 2: Pricing → free tier advances locally; paid tiers hit Stripe ────────
  const handlePricingSelect = useCallback(async (tier: string) => {
    if (tier === 'free') {
      setStep('company');
      return;
    }
    // Paid tier — redirect to Stripe Checkout
    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/checkout_sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier }),
      });
      const data = await res.json();
      if (data?.url) {
        window.location.href = data.url;
      } else {
        setError('Could not create checkout session. Please try again.');
        setIsSaving(false);
      }
    } catch {
      setError('Something went wrong. Please check your connection and try again.');
      setIsSaving(false);
    }
  }, []);

  // ── Step 3: Company → write agency row to Supabase ───────────────────────────
  const handleCompanyComplete = useCallback(async (data: Record<string, string>) => {
    setIsSaving(true);
    setError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const agencyName = data.companyName;
        const { error: agencyErr } = await supabase.from('agencies').upsert({
          owner_id: user.id,
          name: agencyName,
          industry: data.industry || null,
          size: data.companySize || null,
          domain: data.domainLink || null,
          alias: data.freeAlias || null,
          subscription_tier: 'none',
          subscription_status: 'inactive',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        if (!agencyErr) {
          setAgencyName(agencyName);
        }
      }
    } catch {
      // Non-blocking
    } finally {
      setIsSaving(false);
      setStep('importing');
    }
  }, [setAgencyName]);

  // ── Step 4: Import simulation auto-completes ──────────────────────────────────
  const handleImportComplete = useCallback(() => {
    setRole('Mastermind');
    router.push('/dashboard');
  }, [setRole, router]);

  return (
    <main className="flex-1 flex flex-col items-center justify-start py-8 px-4 min-h-0 overflow-y-auto">

      {/* Progress stepper */}
      <div className="w-full max-w-md mx-auto mb-10">
        <div className="flex items-center justify-between relative">
          {/* Track */}
          <div className="absolute inset-x-0 top-4 h-0.5 bg-white/10" />
          <div
            className="absolute top-4 left-0 h-0.5 bg-indigo-500 transition-all duration-500"
            style={{ width: `${(stepIndex / (STEPS.length - 1)) * 100}%` }}
          />
          {STEPS.map((s, i) => {
            const isDone = i < stepIndex;
            const isActive = i === stepIndex;
            return (
              <div key={s.id} className="relative flex flex-col items-center gap-2 z-10">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                  isDone
                    ? 'bg-indigo-500 border-indigo-500 text-white'
                    : isActive
                      ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300'
                      : 'bg-[#0a0a0a] border-white/10 text-zinc-600'
                }`}>
                  {isDone ? <Check className="w-4 h-4" /> : (
                    <span className="text-xs font-bold">{i + 1}</span>
                  )}
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-widest transition-colors ${
                  isActive ? 'text-indigo-300' : isDone ? 'text-zinc-400' : 'text-zinc-600'
                }`}>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="w-full max-w-xl mx-auto mb-6 p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-sm">
          {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* ── Step 0: Workspace ─────────────────────────────────────────────── */}
        {step === 'workspace' && (
          <motion.div
            key="workspace"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.35 }}
            className="w-full"
          >
            <WorkspaceSelection onSelect={handleWorkspaceSelect} />
          </motion.div>
        )}

        {/* ── Step 1: Profile ─────────────────────────────────────────────── */}
        {step === 'profile' && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.35 }}
            className="w-full"
          >
            <Phase1Profile onComplete={handleProfileComplete} />
          </motion.div>
        )}

        {/* ── Step 2: Pricing ─────────────────────────────────────────────── */}
        {step === 'pricing' && (
          <motion.div
            key="pricing"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.35 }}
            className="w-full"
          >
            <div className="w-full max-w-5xl mx-auto">
              <div className="text-center mb-10">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 mb-4">
                  <LogoIcon className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest">Step 2 of 4</span>
                </div>
                <h2 className="text-3xl font-black text-white tracking-tight">Choose Your Plan</h2>
                <p className="text-zinc-400 mt-2 max-w-md mx-auto">Unlock the full power of Zynn for your event company. Cancel anytime.</p>
              </div>
              <div style={{ position: 'relative' }}>
                <PricingTiers onSelect={handlePricingSelect} />
                {isSaving && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-2xl bg-[#0a0a0a]/80 backdrop-blur-sm">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
                    <span className="text-sm font-semibold text-indigo-300">Redirecting to checkout…</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Step 3: Company ─────────────────────────────────────────────── */}
        {step === 'company' && (
          <motion.div
            key="company"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.35 }}
            className="w-full"
          >
            <Phase2Company onComplete={handleCompanyComplete} />
          </motion.div>
        )}

        {/* ── Step 4: Import / Setup ──────────────────────────────────────── */}
        {step === 'importing' && (
          <motion.div
            key="importing"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="w-full"
          >
            <ImportSimulation onComplete={handleImportComplete} />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
