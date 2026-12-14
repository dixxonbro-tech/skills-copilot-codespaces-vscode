/**
 * app/login/LoginPageClient.tsx
 *
 * The actual login page UI — imported with ssr:false so framer-motion
 * animations never cause a server/client hydration mismatch.
 */

'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { BrandName } from '@/components/ui/BrandName';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight, ArrowLeft, Mail, Lock, Eye, EyeOff, Loader2,
  ShieldCheck, Briefcase, Users,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { getOAuthCallbackUrl, getPasswordResetUrl } from '@/lib/authUrls';
import { DevDemoLoginButton } from '@/components/auth/DevDemoLoginButton';

type Role = 'planner' | 'client';
type Stage = 'role-select' | 'form';

const PLANNER_ROLES = ['Mastermind', 'Coordinator', 'DJ', 'Vendor', 'EventStaff'];

export default function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role');
  const nextParam  = searchParams.get('next') ?? '';
  const modeParam  = searchParams.get('mode');

  const [stage, setStage] = useState<Stage>(roleParam === 'client' ? 'form' : 'role-select');
  const [role, setRole] = useState<Role>(roleParam === 'client' ? 'client' : 'planner');

  useEffect(() => {
    if (modeParam === 'signup') {
      router.replace('/onboarding');
    }
  }, [modeParam, router]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);


  const handleRoleSelect = (selected: Role) => {
    setRole(selected);
    setStage('form');
    setError(null);
  };

  const getRedirect = () => {
    if (nextParam) return nextParam;
    return role === 'client' ? '/dashboard/client-portal' : '/dashboard';
  };

  // ── Google OAuth ─────────────────────────────────────────────────────────
  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('upque_auth_next', getRedirect());
      }
      const callbackUrl = getOAuthCallbackUrl();
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl,
          queryParams: { access_type: 'offline', prompt: 'select_account' },
        },
      });
      if (authError) { setError(authError.message); setLoading(false); }
    } catch {
      setError('An unexpected error occurred.');
      setLoading(false);
    }
  };

  // ── Email / Password ──────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const isMounted = { current: true };
    const safetyTimer = setTimeout(() => { if (isMounted.current) setLoading(false); }, 10000);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) { clearTimeout(safetyTimer); setError(authError.message); setLoading(false); return; }

      const userId = data.user?.id;
      if (!userId) { clearTimeout(safetyTimer); setError('Auth failed.'); setLoading(false); return; }

      // Role & onboarding validation (non-blocking — 3s timeout)
      let userRole = '';
      let onboardingCompleted: boolean | undefined;
      try {
        const result = await Promise.race([
          supabase.from('profiles').select('role, onboarding_completed').eq('id', userId).single(),
          new Promise<null>((r) => setTimeout(() => r(null), 3000)),
        ]);
        if (result && 'data' in result && result.data) {
          if (result.data.role) userRole = result.data.role as string;
          if (typeof result.data.onboarding_completed === 'boolean') {
            onboardingCompleted = result.data.onboarding_completed;
          }
        }
      } catch { /* non-blocking */ }

      if (role === 'planner' && userRole && !PLANNER_ROLES.includes(userRole)) {
        setError('This account should use the Client login.');
        await supabase.auth.signOut();
        clearTimeout(safetyTimer); setLoading(false); return;
      }
      if (role === 'client' && userRole && PLANNER_ROLES.includes(userRole)) {
        setError('Staff accounts should use Planner login.');
        await supabase.auth.signOut();
        clearTimeout(safetyTimer); setLoading(false); return;
      }

      clearTimeout(safetyTimer);
      isMounted.current = false;
      setLoading(false);
      if (role === 'planner' && (!userRole || (userRole === 'Mastermind' && onboardingCompleted === false))) {
        router.replace('/onboarding');
        return;
      }
      router.replace(getRedirect());
    } catch {
      clearTimeout(safetyTimer);
      setError('An unexpected error occurred.');
      setLoading(false);
    }
  };

  // ── Forgot Password ───────────────────────────────────────────────────────
  const handleForgotPassword = async () => {
    if (!email.trim()) { setError('Enter your email address above, then click Forgot password.'); return; }
    setResetLoading(true);
    setError(null);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: getPasswordResetUrl() });
      if (resetErr) { setError(resetErr.message); } else { setResetSent(true); }
    } catch {
      setError('Unable to send reset email. Please try again.');
    } finally {
      setResetLoading(false);
    }
  };

  const accentClasses = role === 'client'
    ? { ring: 'focus:border-rose-500/60 focus:ring-rose-500/20', btn: 'from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 shadow-rose-500/25 hover:shadow-rose-500/40', forgot: 'text-rose-400 hover:text-rose-300' }
    : { ring: 'focus:border-violet-500/60 focus:ring-violet-500/20', btn: 'from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-violet-500/25 hover:shadow-violet-500/40', forgot: 'text-violet-400 hover:text-violet-300' };

  return (
    <div className="min-h-screen bg-[#09090b] flex flex-col relative overflow-hidden">

      {/* Ambient Background — CSS transitions, no framer-motion to avoid SSR mismatch */}
      <div className="absolute inset-0 pointer-events-none">
        <div className={`absolute top-[-15%] left-[-5%] w-[55%] h-[55%] bg-indigo-500/15 blur-[120px] rounded-full transition-opacity duration-700 ${role === 'planner' ? 'opacity-100' : 'opacity-0'}`} />
        <div className={`absolute bottom-[-20%] right-[-10%] w-[45%] h-[45%] bg-purple-500/12 blur-[100px] rounded-full transition-opacity duration-700 ${role === 'planner' ? 'opacity-100' : 'opacity-0'}`} />
        <div className={`absolute top-[-15%] left-[-5%] w-[55%] h-[55%] bg-rose-500/15 blur-[120px] rounded-full transition-opacity duration-700 ${role === 'client' ? 'opacity-100' : 'opacity-0'}`} />
        <div className={`absolute bottom-[-20%] right-[-10%] w-[45%] h-[45%] bg-pink-600/12 blur-[100px] rounded-full transition-opacity duration-700 ${role === 'client' ? 'opacity-100' : 'opacity-0'}`} />
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: `linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)`, backgroundSize: '60px 60px' }} />
      </div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 lg:px-8 h-[72px] max-w-7xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className={`relative w-9 h-9 rounded-xl bg-gradient-to-br ${role === 'client' ? 'from-rose-500 to-pink-600 shadow-rose-500/25 group-hover:shadow-rose-500/40' : 'from-indigo-500 to-purple-600 shadow-indigo-500/25 group-hover:shadow-indigo-500/40'} flex items-center justify-center shadow-lg transition-all`}>
            <LogoIcon className="w-[18px] h-[18px] text-white" />
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/20 to-transparent" />
          </div>
          <BrandName className="text-[22px] bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent" />
        </Link>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-widest">Secure</span>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-12">
        <AnimatePresence mode="wait">

          {/* ── Stage 1: Role Selector ────────────────────────────────── */}
          {stage === 'role-select' && (
            <motion.div
              key="role-select"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35 }}
              className="w-full max-w-[520px]"
            >
              <div className="text-center mb-10">
                <h1 className="text-3xl font-bold text-white tracking-tight">Welcome back</h1>
                <p className="text-white/40 mt-2 text-[14px]">How are you signing in today?</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Planner card */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleRoleSelect('planner')}
                  id="login-role-planner"
                  className="group text-left p-6 rounded-2xl border border-white/[0.08] bg-white/[0.03] hover:bg-indigo-500/[0.06] hover:border-indigo-500/30 transition-all"
                >
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <Briefcase className="w-6 h-6 text-indigo-400" />
                  </div>
                  <h2 className="text-[17px] font-bold text-white mb-1">Planner / Staff</h2>
                  <p className="text-zinc-500 text-[13px] leading-relaxed">Mastermind, Coordinator, DJ, Vendor, or Event Staff access.</p>
                  <div className="flex items-center gap-1.5 mt-4 text-indigo-400 text-[13px] font-semibold">
                    Continue <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </motion.button>

                {/* Client card */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleRoleSelect('client')}
                  id="login-role-client"
                  className="group text-left p-6 rounded-2xl border border-white/[0.08] bg-white/[0.03] hover:bg-rose-500/[0.06] hover:border-rose-500/30 transition-all"
                >
                  <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <Users className="w-6 h-6 text-rose-400" />
                  </div>
                  <h2 className="text-[17px] font-bold text-white mb-1">Client Portal</h2>
                  <p className="text-zinc-500 text-[13px] leading-relaxed">Access your event portal set up by your coordinator.</p>
                  <div className="flex items-center gap-1.5 mt-4 text-rose-400 text-[13px] font-semibold">
                    Continue <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </motion.button>
              </div>

              {/* Dev Demo Quick Access */}
              <div className="mt-6 pt-6 border-t border-white/[0.08]">
                <DevDemoLoginButton nextUrl={nextParam} />
              </div>

              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <span className="text-[13px] text-white/40">New to upQue?</span>
                <Link
                  href="/onboarding"
                  id="login-signup-cta"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-indigo-600/90 to-violet-600/90 hover:from-indigo-500 hover:to-violet-500 text-white text-[13px] font-semibold shadow-md shadow-indigo-500/20 transition-all"
                >
                  <span>Sign Up &amp; Pick a Plan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>
          )}

          {/* ── Stage 2: Sign-in Form ────────────────────────────────── */}
          {stage === 'form' && (
            <motion.div
              key={`form-${role}`}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.35 }}
              className="w-full max-w-[440px]"
            >
              <button
                onClick={() => { setStage('role-select'); setError(null); }}
                className="flex items-center gap-1.5 text-[13px] text-white/40 hover:text-white/70 mb-6 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>

              <div className="mb-8 text-center space-y-2">
                <div className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-[11px] font-semibold tracking-wide ${
                  role === 'client'
                    ? 'bg-rose-500/10 border border-rose-500/20 text-rose-300'
                    : 'bg-violet-500/10 border border-violet-500/20 text-violet-300'
                }`}>
                  {role === 'client' ? 'Client Portal' : 'Planner & Staff Access'}
                </div>
                <h1 className="text-3xl font-bold text-white tracking-tight">
                  {role === 'client' ? 'Client Login' : 'Team Login'}
                </h1>
              </div>

              {/* Google */}
              <button
                id={`google-login-${role}`}
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 h-12 rounded-2xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-900 text-[14px] font-medium shadow-md hover:shadow-lg transition-all mb-5 disabled:opacity-50"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                Continue with Google
              </button>

              <div className="flex items-center gap-4 mb-5">
                <div className="flex-1 h-px bg-white/[0.06]" />
                <span className="text-[11px] text-white/20 uppercase tracking-widest font-medium">or</span>
                <div className="flex-1 h-px bg-white/[0.06]" />
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
                  <input
                    id={`${role}-email`}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={role === 'client' ? 'you@email.com' : 'you@agency.com'}
                    required
                    autoComplete="email"
                    className={`w-full h-12 pl-11 pr-4 rounded-2xl border border-white/[0.12] bg-white/[0.06] text-[14px] text-white/90 placeholder:text-white/20 focus:ring-2 focus:outline-none transition-all ${accentClasses.ring}`}
                  />
                </div>

                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
                  <input
                    id={`${role}-password`}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoComplete="current-password"
                    className={`w-full h-12 pl-11 pr-12 rounded-2xl border border-white/[0.12] bg-white/[0.06] text-[14px] text-white/90 placeholder:text-white/20 focus:ring-2 focus:outline-none transition-all ${accentClasses.ring}`}
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/50 transition-colors">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex justify-end">
                  <button type="button" onClick={handleForgotPassword} disabled={resetLoading} className={`text-[12px] font-medium transition-colors disabled:opacity-50 ${accentClasses.forgot}`}>
                    {resetLoading ? 'Sending…' : resetSent ? '✓ Reset email sent' : 'Forgot password?'}
                  </button>
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[13px] text-rose-400">
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  id={`${role}-submit`}
                  disabled={loading}
                  className={`group relative w-full h-12 rounded-2xl text-[15px] font-semibold text-white flex items-center justify-center gap-2 bg-gradient-to-r ${accentClasses.btn} shadow-lg transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed`}
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                    <>
                      <span>{role === 'client' ? 'Access My Portal' : 'Sign In'}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </>
                  )}
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              </form>

              {/* Dev Demo Quick Access */}
              <div className="mt-5 pt-5 border-t border-white/[0.08]">
                <DevDemoLoginButton nextUrl={nextParam} />
              </div>

              {role === 'planner' && (
                <p className="mt-6 text-center text-[13px] text-white/40">
                  Don&apos;t have an account?{' '}
                  <Link href="/onboarding" id="login-form-signup-link" className="text-violet-400 hover:text-violet-300 font-semibold transition-colors">
                    Sign Up →
                  </Link>
                </p>
              )}
              {role === 'client' && (
                <p className="mt-6 text-center text-[12px] text-white/25 leading-relaxed">
                  Your portal is set up by your event coordinator.
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
