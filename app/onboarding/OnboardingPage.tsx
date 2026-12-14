'use client';

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import Phase1Profile, { type Phase1ProfileData } from '@/components/onboarding/Phase1Profile';
import Phase2Company, { type Phase2CompanyData } from '@/components/onboarding/Phase2Company';
import PricingTiers from '@/components/onboarding/PricingTiers';
import ImportSimulation from '@/components/onboarding/ImportSimulation';
import IQueIntro from '@/components/onboarding/QueoIntro';
import OnboardingAuth from '@/components/onboarding/OnboardingAuth';
import PhaseStaffJoin from '@/components/onboarding/PhaseStaffJoin';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { Check, Loader2 } from 'lucide-react';
import { completeOnboarding, WorkspaceType } from '@/app/actions/onboarding';
import WorkspaceSelection from '@/components/onboarding/WorkspaceSelection';

/**
 * Step order:
 *   auth (if no session) → intro → workspace → profile → company → pricing → importing
 *
 * Key changes vs original:
 *  - 'auth' step added as gated entry for unauthenticated visitors
 *  - 'company' now comes BEFORE 'pricing' so users know their agency context first
 *  - ?plan= query param pre-selects a tier in the pricing step
 *  - "iQue" copy corrected to "upQue"
 */
type OnboardingStep = 'auth' | 'intro' | 'workspace' | 'staff-join' | 'profile' | 'company' | 'pricing' | 'importing';

const STEPS: { id: OnboardingStep; label: string; showInBar: boolean }[] = [
  { id: 'auth',      label: 'Account', showInBar: false },
  { id: 'intro',     label: 'Welcome', showInBar: false },
  { id: 'workspace', label: 'Role',    showInBar: true  },
  { id: 'staff-join',label: 'Team',    showInBar: true  },
  { id: 'profile',   label: 'Profile', showInBar: true  },
  { id: 'company',   label: 'Agency',  showInBar: true  },
  { id: 'pricing',   label: 'Plan',    showInBar: true  },
  { id: 'importing', label: 'Launch',  showInBar: true  },
];

const BAR_STEPS = STEPS.filter((s) => s.showInBar);

export default function OnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const planParam = searchParams.get('plan'); // e.g. 'professional', 'enterprise', 'free'

  const { setRole, setAgencyName, setLiteMode } = useAppStore();

  // Start at 'auth' — session check in useEffect will advance to 'intro' if already authenticated
  const [step, setStep] = useState<OnboardingStep>('auth');
  const [authChecked, setAuthChecked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Session check on mount ────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) {
        // Check if user is an invited staff member or already completed onboarding
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, onboarding_completed')
          .eq('id', session.user.id)
          .single();

        if (profile?.onboarding_completed || (profile?.role && profile.role !== 'Mastermind')) {
          router.replace('/dashboard');
          return;
        }

        // Already authenticated — skip auth step
        setStep('intro');
      }
      setAuthChecked(true);
    });
  }, [router]);

  // Only consider bar steps for the progress indicator
  const barStepIndex = BAR_STEPS.findIndex((s) => s.id === step);

  // ── Auth step: user signed up / signed in inline ───────────────────────────
  const handleAuthComplete = useCallback(() => {
    setStep('intro');
  }, []);

  // ── Intro: skip directly to workspace ──────────────────────────────────────
  const handleIntroContinue = useCallback(() => {
    setStep('workspace');
  }, []);

  const handleWorkspaceSelect = useCallback(async (type: WorkspaceType) => {
    if (type === 'staff') {
      setStep('staff-join');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      // Get the current client-side session and pass its access token to the
      // server action explicitly. This bypasses the cookie-based session sharing
      // that can fail when the browser Supabase client (localStorage/cookie) and
      // the server action client use different storage mechanisms.
      const { data: { session } } = await supabase.auth.getSession();
      const result = await completeOnboarding(type, session?.access_token ?? undefined);
      if (result?.success) {
        setRole('Mastermind');
        if (result.workspaceType === 'solo_planner') {
          setLiteMode(true);
          router.replace('/dashboard');
        } else {
          setLiteMode(false);
          setStep('profile');
        }
      } else if (result?.message) {
        setError(result.message);
      }
    } catch {
      if (type === 'solo_planner') {
        setRole('Mastermind');
        setLiteMode(true);
        router.replace('/dashboard');
        return;
      }
      setError('An error occurred during onboarding. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [setRole, setLiteMode, router]);

  // ── Profile → write profile row to Supabase ───────────────────────────────
  const handleProfileComplete = useCallback(async (data: Phase1ProfileData) => {
    setIsSaving(true);
    setError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').upsert({
          id: user.id,
          email: user.email ?? null,
          first_name: data.firstName,
          last_name: data.lastName,
          display_name: data.displayName || `${data.firstName} ${data.lastName}`,
          role: 'Mastermind',
          phone: data.phone || null,
          zip_code: data.zipCode || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'id' });
      }
    } catch {
      // Non-blocking — proceed anyway even if Supabase write fails
    } finally {
      setIsSaving(false);
      setStep('company'); // Company comes BEFORE pricing
    }
  }, []);

  // ── Company → write agency row to Supabase ────────────────────────────────
  const handleCompanyComplete = useCallback(async (data: Phase2CompanyData) => {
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
        }, { onConflict: 'owner_id' });
        if (!agencyErr) {
          setAgencyName(agencyName);
        }
      }
    } catch {
      // Non-blocking
    } finally {
      setIsSaving(false);
      setStep('pricing'); // Pricing comes AFTER company
    }
  }, [setAgencyName]);

  // ── Pricing → free tier advances locally; paid tiers hit Stripe ───────────
  const handlePricingSelect = useCallback(async (
    planId: string,
    options?: { interval?: 'monthly' | 'annual'; billingDay?: number | null }
  ) => {
    if (planId === 'free') {
      setStep('importing');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/checkout_sessions', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {})
        },
        body: JSON.stringify({
          plan: planId,
          interval: options?.interval ?? 'monthly',
          billingDay: options?.billingDay ?? null,
        }),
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

  // ── Import simulation auto-completes ─────────────────────────────────────
  const handleImportComplete = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').upsert({
          id: user.id,
          role: 'Mastermind',
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'id' });
      }
    } catch {
      // non-blocking
    }
    setRole('Mastermind');
    router.replace('/dashboard');
  }, [setRole, router]);

  // ── Render: wait until session check resolves to avoid flicker ────────────
  if (!authChecked) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#09090b]">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      </div>
    );
  }

  // ── Auth screen (unauthenticated visitors) ────────────────────────────────
  if (step === 'auth') {
    return (
      <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
        {/* Ambient background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-15%] left-[-5%] w-[55%] h-[55%] bg-indigo-500/12 blur-[120px] rounded-full" />
          <div className="absolute bottom-[-20%] right-[-10%] w-[45%] h-[45%] bg-purple-500/10 blur-[100px] rounded-full" />
        </div>
        <div className="relative z-10 w-full">
          <OnboardingAuth onComplete={handleAuthComplete} />
        </div>
      </div>
    );
  }

  // ── Intro screen: full-screen, no header/progress ─────────────────────────
  if (step === 'intro') {
    return <IQueIntro onContinue={handleIntroContinue} />;
  }

  return (
    <main className="flex-1 flex flex-col items-center justify-start py-8 px-4 min-h-0 overflow-y-auto">

      {/* Progress stepper — only shows bar steps */}
      <div className="w-full max-w-md mx-auto mb-10">
        <div className="flex items-center justify-between relative">
          {/* Track */}
          <div className="absolute inset-x-0 top-4 h-0.5 bg-white/10" />
          <div
            className="absolute top-4 left-0 h-0.5 bg-indigo-500 transition-all duration-500"
            style={{
              width: barStepIndex > 0
                ? `${(barStepIndex / (BAR_STEPS.length - 1)) * 100}%`
                : '0%',
            }}
          />
          {BAR_STEPS.map((s, i) => {
            const isDone = i < barStepIndex;
            const isActive = i === barStepIndex;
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
        {/* ── Workspace ────────────────────────────────────────────── */}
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

        {/* ── Staff Join ───────────────────────────────────────────── */}
        {step === 'staff-join' && (
          <motion.div
            key="staff-join"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.35 }}
            className="w-full"
          >
            <PhaseStaffJoin />
          </motion.div>
        )}

        {/* ── Profile ──────────────────────────────────────────────── */}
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

        {/* ── Company (now before Pricing) ─────────────────────────── */}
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

        {/* ── Pricing (now after Company, with ?plan= pre-selection) ── */}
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
                  <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest">Almost there</span>
                </div>
                <h2 className="text-3xl font-black text-white tracking-tight">Choose Your Plan</h2>
                <p className="text-zinc-400 mt-2 max-w-md mx-auto">
                  Unlock the full power of upQue for your event company. Cancel anytime.
                </p>
              </div>
              <div style={{ position: 'relative' }}>
                <PricingTiers onSelect={handlePricingSelect} initialPlanId={planParam ?? undefined} />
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

        {/* ── Launch / Import ───────────────────────────────────────── */}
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
