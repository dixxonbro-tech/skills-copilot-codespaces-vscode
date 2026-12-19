'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useRouter } from 'next/navigation';
import Phase1Profile, { type Phase1ProfileData } from '@/components/onboarding/Phase1Profile';
import Phase2Company, { type Phase2CompanyData } from '@/components/onboarding/Phase2Company';
import PricingTiers, { type BillingSelection } from '@/components/onboarding/PricingTiers';
import ImportSimulation from '@/components/onboarding/ImportSimulation';
import OnboardingAuth from '@/components/onboarding/OnboardingAuth';
import PhaseStaffJoin from '@/components/onboarding/PhaseStaffJoin';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { getPlan, type PlanId, type BillingInterval } from '@/lib/plans';
import { Check, Loader2, Briefcase, ArrowRight } from 'lucide-react';

/**
 * Combined, payment-first onboarding step order:
 *   1. 'plan'       — Combined "How do you run your events?" + Solo/Agency pricing + Account Sign Up (or Join Team toggle)
 *   2. Stripe Checkout (for SP1 Solo / A1 Agency) → /onboarding/success → returns to step 'profile'
 *      (or 'staff-join' when joining an existing team with an invite code)
 *   3. 'profile'    — Personal info (firstName, lastName, email, zip, privacy) AFTER payment is secured
 *   4. 'company'    — Agency/Studio details (Agency A1 accounts)
 *   5. 'importing'  — Workspace initialization → /dashboard
 */
type OnboardingStep = 'plan' | 'staff-join' | 'profile' | 'company' | 'importing';

const PENDING_CHECKOUT_KEY = 'upque_pending_checkout';
const PENDING_STAFF_JOIN_KEY = 'upque_pending_staff_join';

export default function OnboardingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const planParam = searchParams.get('plan');
  const codeParam = searchParams.get('code');
  const stepParam = searchParams.get('step');
  const paidParam = searchParams.get('paid') === '1';
  const canceledParam = searchParams.get('canceled') === '1';
  const workspaceParam = searchParams.get('workspace');

  const initialPlan: PlanId =
    planParam?.toLowerCase() === 'a1' || planParam === 'enterprise' || planParam === 'professional'
      ? 'a1'
      : 'sp1';

  const { setRole, setAgencyName, setLiteMode } = useAppStore();

  const [step, setStep] = useState<OnboardingStep>(codeParam ? 'staff-join' : 'plan');
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [workspaceType, setWorkspaceType] = useState<'solo_planner' | 'agency'>(
    workspaceParam === 'agency' || initialPlan === 'a1' ? 'agency' : 'solo_planner'
  );
  const [selection, setSelection] = useState<BillingSelection>({
    planId: initialPlan,
    interval: 'monthly',
    billingDay: Math.min(new Date().getDate(), 28),
  });
  const [busyPlanId, setBusyPlanId] = useState<PlanId | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingStaffAuth, setPendingStaffAuth] = useState(Boolean(codeParam));
  const autoResumedRef = useRef(false);

  const barSteps: { id: OnboardingStep; label: string }[] =
    workspaceType === 'agency'
      ? [
          { id: 'plan', label: 'Plan & Account' },
          { id: 'profile', label: 'Your Info' },
          { id: 'company', label: 'Agency' },
          { id: 'importing', label: 'Launch' },
        ]
      : [
          { id: 'plan', label: 'Plan & Account' },
          { id: 'profile', label: 'Your Info' },
          { id: 'importing', label: 'Launch' },
        ];

  const barStepIndex = barSteps.findIndex((s) => s.id === step);

  // ── Launch Stripe Checkout for selected plan ──────────────────────────────
  const startCheckout = useCallback(
    async (
      planId: PlanId,
      options?: { interval?: BillingInterval; billingDay?: number | null }
    ) => {
      const nextWorkspace: 'solo_planner' | 'agency' = planId === 'a1' ? 'agency' : 'solo_planner';
      setWorkspaceType(nextWorkspace);
      setBusyPlanId(planId);
      setIsSaving(true);
      setError(null);

      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) {
          setError('Please sign up or sign in below to continue to secure payment.');
          setBusyPlanId(null);
          setIsSaving(false);
          return;
        }

        const res = await fetch('/api/checkout_sessions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            plan: planId,
            interval: options?.interval ?? selection.interval,
            billingDay: options?.billingDay ?? selection.billingDay,
            workspaceType: nextWorkspace,
          }),
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (data?.url) {
          window.location.assign(data.url);
        } else {
          setError(data?.error ?? 'Could not create checkout session. Please try again.');
          setBusyPlanId(null);
          setIsSaving(false);
        }
      } catch {
        setError('Something went wrong starting checkout. Please check your connection and try again.');
        setBusyPlanId(null);
        setIsSaving(false);
      }
    },
    [selection.interval, selection.billingDay]
  );

  // ── Session & post-payment hydration on mount ─────────────────────────────
  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (cancelled) return;

      if (!session) {
        setIsAuthenticated(false);
        if (canceledParam) {
          setError('Checkout was canceled. Choose a plan and sign in whenever you are ready.');
        }
        setAuthChecked(true);
        return;
      }

      setIsAuthenticated(true);
      setUserEmail(session.user.email ?? '');
      const metaName =
        typeof session.user.user_metadata?.full_name === 'string'
          ? session.user.user_metadata.full_name
          : '';
      setUserName(metaName);

      // Check existing profile + agency status
      const [{ data: profile }, { data: agency }] = await Promise.all([
        supabase
          .from('profiles')
          .select('role, onboarding_completed, workspace_type')
          .eq('id', session.user.id)
          .maybeSingle(),
        supabase
          .from('agencies')
          .select('id, subscription_tier, subscription_status, workspace_type')
          .eq('owner_id', session.user.id)
          .maybeSingle(),
      ]);

      if (cancelled) return;

      // Invited staff flow takes precedence (even if developer previously completed onboarding)
      const hadPendingStaff =
        Boolean(codeParam) ||
        (typeof window !== 'undefined' && localStorage.getItem(PENDING_STAFF_JOIN_KEY) === '1');
      if (hadPendingStaff) {
        if (typeof window !== 'undefined') localStorage.removeItem(PENDING_STAFF_JOIN_KEY);
        setPendingStaffAuth(false);
        setStep('staff-join');
        setAuthChecked(true);
        return;
      }

      if (profile?.onboarding_completed || (profile?.role && profile.role !== 'Mastermind')) {
        router.replace('/dashboard');
        return;
      }

      const hasActivePaidSub =
        Boolean(agency?.subscription_status === 'active' || agency?.subscription_status === 'trialing') &&
        Boolean(agency?.subscription_tier && agency.subscription_tier !== 'none');

      // Paid users advance directly to inserting their Profile & Agency info
      if (paidParam || stepParam === 'profile' || hasActivePaidSub) {
        const resolvedWs =
          workspaceParam === 'agency' ||
          agency?.workspace_type === 'agency' ||
          agency?.subscription_tier === 'A1' ||
          profile?.workspace_type === 'agency'
            ? 'agency'
            : 'solo_planner';
        setWorkspaceType(resolvedWs);
        setLiteMode(resolvedWs === 'solo_planner');
        setStep('profile');
        setAuthChecked(true);
        return;
      }

      if (canceledParam) {
        if (typeof window !== 'undefined') localStorage.removeItem(PENDING_CHECKOUT_KEY);
        setError('Checkout was canceled. Select Solo or Agency below when you are ready to continue.');
        setStep('plan');
        setAuthChecked(true);
        return;
      }

      // Resume pending checkout seamlessly after Google OAuth signup return
      if (typeof window !== 'undefined' && !autoResumedRef.current) {
        const rawPending = localStorage.getItem(PENDING_CHECKOUT_KEY);
        if (rawPending) {
          localStorage.removeItem(PENDING_CHECKOUT_KEY);
          try {
            const parsed = JSON.parse(rawPending) as {
              planId?: PlanId;
              interval?: BillingInterval;
              billingDay?: number | null;
              ts?: number;
            };
            if (parsed.planId && (!parsed.ts || Date.now() - parsed.ts < 15 * 60_000)) {
              autoResumedRef.current = true;
              setSelection({
                planId: parsed.planId,
                interval: parsed.interval ?? 'monthly',
                billingDay: parsed.billingDay ?? null,
              });
              setAuthChecked(true);
              void startCheckout(parsed.planId, {
                interval: parsed.interval ?? 'monthly',
                billingDay: parsed.billingDay ?? null,
              });
              return;
            }
          } catch {
            // ignore corrupt storage
          }
        }
      }

      setStep('plan');
      setAuthChecked(true);
    });

    return () => { cancelled = true; };
  }, [router, codeParam, stepParam, paidParam, canceledParam, workspaceParam, setLiteMode, startCheckout]);

  const persistPendingBeforeOAuth = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (pendingStaffAuth) {
      localStorage.setItem(PENDING_STAFF_JOIN_KEY, '1');
      return;
    }
    localStorage.setItem(
      PENDING_CHECKOUT_KEY,
      JSON.stringify({
        planId: selection.planId,
        interval: selection.interval,
        billingDay: selection.billingDay,
        ts: Date.now(),
      })
    );
  }, [pendingStaffAuth, selection]);

  // ── Auth completed inline (Email/Password Sign Up or Sign In) ─────────────
  const handleInlineAuthComplete = useCallback(async () => {
    setIsAuthenticated(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.email) setUserEmail(session.user.email);

    if (typeof window !== 'undefined') {
      localStorage.removeItem(PENDING_CHECKOUT_KEY);
      localStorage.removeItem(PENDING_STAFF_JOIN_KEY);
    }

    if (pendingStaffAuth) {
      setPendingStaffAuth(false);
      setStep('staff-join');
      return;
    }

    // Immediately launch payment checkout for the chosen Solo/Agency plan
    await startCheckout(selection.planId, {
      interval: selection.interval,
      billingDay: selection.billingDay,
    });
  }, [pendingStaffAuth, selection, startCheckout]);

  const handleJoinTeamClick = useCallback(() => {
    setError(null);
    if (isAuthenticated) {
      setStep('staff-join');
    } else {
      setPendingStaffAuth(true);
      setStep('staff-join');
    }
  }, [isAuthenticated]);

  // ── Post-payment Profile → write profile row (and Agency setup if A1) ─────
  const handleProfileComplete = useCallback(
    async (data: Phase1ProfileData) => {
      setIsSaving(true);
      setError(null);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const displayName = data.displayName || `${data.firstName} ${data.lastName}`.trim();
          const isSolo = workspaceType === 'solo_planner';
          await supabase.from('profiles').upsert(
            {
              id: user.id,
              email: data.email || user.email || null,
              first_name: data.firstName,
              last_name: data.lastName,
              display_name: displayName,
              role: 'Mastermind',
              workspace_type: workspaceType,
              phone: data.phone || null,
              zip_code: data.zipCode || null,
              onboarding_completed: isSolo,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          );

          if (isSolo && displayName) {
            const wsName = `${displayName}'s Studio`;
            await supabase
              .from('agencies')
              .upsert(
                {
                  owner_id: user.id,
                  name: wsName,
                  workspace_type: 'solo_planner',
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'owner_id' }
              );
            setAgencyName(wsName);
          }
        }
      } catch {
        // Non-blocking
      } finally {
        setIsSaving(false);
        if (workspaceType === 'solo_planner') {
          setRole('Mastermind');
          setLiteMode(true);
          setStep('importing');
        } else {
          setLiteMode(false);
          setStep('company');
        }
      }
    },
    [workspaceType, setAgencyName, setRole, setLiteMode]
  );

  // ── Post-payment Company (A1 Agency) → preserves paid subscription tier ───
  const handleCompanyComplete = useCallback(
    async (data: Phase2CompanyData) => {
      setIsSaving(true);
      setError(null);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const agencyName = data.companyName;
          const { error: agencyErr } = await supabase.from('agencies').upsert(
            {
              owner_id: user.id,
              name: agencyName,
              industry: data.industry || null,
              size: data.companySize || null,
              domain: data.domainLink || null,
              alias: data.freeAlias || null,
              workspace_type: 'agency',
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'owner_id' }
          );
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
    },
    [setAgencyName]
  );

  // ── Launch simulation auto-completes → mark onboarding complete ───────────
  const handleImportComplete = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').upsert(
          {
            id: user.id,
            role: 'Mastermind',
            workspace_type: workspaceType,
            onboarding_completed: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
      }
    } catch {
      // non-blocking
    }
    setRole('Mastermind');
    router.replace('/dashboard');
  }, [workspaceType, setRole, router]);

  if (!authChecked) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#09090b]">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      </div>
    );
  }

  const activePlanObj = getPlan(selection.planId);
  const priceSummary =
    selection.interval === 'annual'
      ? `${activePlanObj.annual.label}/yr`
      : `${activePlanObj.monthly.label}/mo`;
  const selectedPlanSummary = `Selected: ${activePlanObj.name} (${activePlanObj.shortName}) · ${priceSummary} — Create your account to secure payment.`;

  return (
    <main className="flex-1 flex flex-col items-center justify-start py-8 px-4 min-h-0 overflow-y-auto">
      {/* Progress stepper */}
      <div className="w-full max-w-md mx-auto mb-10">
        <div className="flex items-center justify-between relative">
          <div className="absolute inset-x-0 top-4 h-0.5 bg-white/10" />
          <div
            className="absolute top-4 left-0 h-0.5 bg-indigo-500 transition-all duration-500"
            style={{
              width:
                barStepIndex > 0
                  ? `${(barStepIndex / (barSteps.length - 1)) * 100}%`
                  : '0%',
            }}
          />
          {barSteps.map((s, i) => {
            const isDone = i < barStepIndex;
            const isActive = i === barStepIndex;
            return (
              <div key={s.id} className="relative flex flex-col items-center gap-2 z-10">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                    isDone
                      ? 'bg-indigo-500 border-indigo-500 text-white'
                      : isActive
                        ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300'
                        : 'bg-[#0a0a0a] border-white/10 text-zinc-600'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <span className="text-xs font-bold">{i + 1}</span>
                  )}
                </div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-widest transition-colors ${
                    isActive ? 'text-indigo-300' : isDone ? 'text-zinc-400' : 'text-zinc-600'
                  }`}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="w-full max-w-2xl mx-auto mb-6 p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-sm text-center">
          {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* ── Step 1: Combined Workspace Question + Pricing + Sign Up ─────── */}
        {step === 'plan' && (
          <motion.div
            key="plan"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-5xl mx-auto space-y-10 pb-12"
          >
            {/* Combined Header */}
            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 mb-4">
                <LogoIcon className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest">
                  Welcome to upQue
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight">
                How do you run your events?
              </h1>
              <p className="text-zinc-400 mt-3 max-w-2xl mx-auto text-sm sm:text-base">
                Pick Solo or Agency pricing{isAuthenticated ? ' to continue to secure Stripe checkout.' : ', create your account, and secure payment before setting up your details.'}
              </p>
            </div>

            {/* Combined Solo / Agency Cards + Billing Schedule */}
            <div className="relative">
              <PricingTiers
                initialPlanId={initialPlan}
                selectedPlanId={selection.planId}
                onPlanSelectChange={(next) => {
                  setSelection(next);
                  setWorkspaceType(next.planId === 'a1' ? 'agency' : 'solo_planner');
                }}
                onSelect={startCheckout}
                busyPlanId={busyPlanId}
                isAuthenticated={isAuthenticated}
              />
              {isSaving && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-2xl bg-[#0a0a0a]/80 backdrop-blur-sm">
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
                  <span className="text-sm font-semibold text-indigo-300">
                    Redirecting to secure checkout…
                  </span>
                </div>
              )}
            </div>

            {/* Inline Account Sign-Up (shown directly on this screen when not yet signed in) */}
            {!isAuthenticated && (
              <div className="max-w-md mx-auto bg-white/[0.03] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
                <OnboardingAuth
                  embedded
                  selectedSummary={selectedPlanSummary}
                  onBeforeOAuth={persistPendingBeforeOAuth}
                  onComplete={handleInlineAuthComplete}
                  ctaLabel={`Create Account & Pay ${priceSummary}`}
                />
              </div>
            )}

            {/* Join Existing Team Option */}
            <div className="max-w-3xl mx-auto">
              <button
                type="button"
                onClick={handleJoinTeamClick}
                className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-emerald-500/[0.05] hover:border-emerald-500/30 transition-all text-left group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
                    <Briefcase className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Joining an existing team?</p>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Have an invite code from your agency owner? Join as Coordinator, DJ, or Staff with no subscription needed.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 shrink-0">
                  Enter invite code <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            </div>
          </motion.div>
        )}

        {/* ── Staff Join (auth gate if needed, then invite code) ─────────── */}
        {step === 'staff-join' && (
          <motion.div
            key="staff-join"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.35 }}
            className="w-full"
          >
            {!isAuthenticated ? (
              <div className="max-w-md mx-auto bg-white/[0.03] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
                <OnboardingAuth
                  embedded
                  selectedSummary="Sign up or sign in first to redeem your team invite code."
                  onBeforeOAuth={() => {
                    if (typeof window !== 'undefined') localStorage.setItem(PENDING_STAFF_JOIN_KEY, '1');
                  }}
                  onComplete={() => {
                    setIsAuthenticated(true);
                    setPendingStaffAuth(false);
                  }}
                  ctaLabel="Create Account & Enter Invite Code"
                />
              </div>
            ) : (
              <PhaseStaffJoin initialCode={codeParam ?? ''} />
            )}
          </motion.div>
        )}

        {/* ── Post-Payment Step 2: Profile Info ──────────────────────────── */}
        {step === 'profile' && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.35 }}
            className="w-full"
          >
            <Phase1Profile
              onComplete={handleProfileComplete}
              defaultEmail={userEmail}
              defaultName={userName}
            />
          </motion.div>
        )}

        {/* ── Post-Payment Step 3: Agency Info (A1 accounts) ─────────────── */}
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

        {/* ── Launch / Import ────────────────────────────────────────────── */}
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
