'use client';

/**
 * OnboardingAuth — Inline sign-up / sign-in screen for the onboarding flow.
 *
 * Shown as the first step when an unauthenticated visitor reaches /onboarding.
 * After successful auth, calls onComplete() and the flow continues normally.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowRight } from 'lucide-react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { supabase } from '@/lib/supabase';
import { getOAuthCallbackUrl } from '@/lib/authUrls';

interface OnboardingAuthProps {
  onComplete: () => void;
  embedded?: boolean;
  selectedSummary?: string | null;
  onBeforeOAuth?: () => void;
  ctaLabel?: string;
}

type AuthMode = 'signup' | 'signin';

export default function OnboardingAuth({
  onComplete,
  embedded = false,
  selectedSummary,
  onBeforeOAuth,
  ctaLabel,
}: OnboardingAuthProps) {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  // ── Google OAuth ─────────────────────────────────────────────────────────
  const handleGoogle = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      onBeforeOAuth?.();
      if (typeof window !== 'undefined') {
        localStorage.setItem('upque_auth_next', '/onboarding');
      }
      const callbackUrl = `${getOAuthCallbackUrl()}?next=/onboarding`;
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl,
          queryParams: { access_type: 'offline', prompt: 'select_account' },
        },
      });
      if (authError) {
        setError(authError.message);
        setGoogleLoading(false);
      }
    } catch {
      setError('An unexpected error occurred.');
      setGoogleLoading(false);
    }
  };

  // ── Email / Password ──────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password });
        if (signUpError) {
          // If account already exists, switch to sign-in mode
          if (signUpError.message.toLowerCase().includes('already registered')) {
            setMode('signin');
            setError('Account already exists — sign in instead.');
          } else {
            setError(signUpError.message);
          }
          return;
        }
        // If Supabase returns a session immediately (email confirmation disabled) → proceed
        if (data.session) {
          onComplete();
        } else {
          // Email confirmation required — show check-your-email state
          setCheckEmail(true);
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        onComplete();
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Check-email state ─────────────────────────────────────────────────────
  if (checkEmail) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md mx-auto text-center py-16"
      >
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto mb-6">
          <Mail className="w-8 h-8 text-indigo-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-3">Check your inbox</h2>
        <p className="text-zinc-400 leading-relaxed">
          We sent a confirmation link to{' '}
          <strong className="text-white font-semibold">{email}</strong>.
          <br />Click it to verify your account and continue setup.
        </p>
        <button
          onClick={() => setCheckEmail(false)}
          className="mt-6 text-[13px] text-violet-400 hover:text-violet-300 transition-colors"
        >
          ← Use a different email
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      key={mode}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={embedded ? 'w-full' : 'w-full max-w-md mx-auto py-4'}
    >
      {/* Header */}
      <div className={embedded ? 'text-center mb-6' : 'text-center mb-8'}>
        {!embedded && (
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/25">
            <LogoIcon className="w-6 h-6 text-white" />
          </div>
        )}
        <h2 className={embedded ? 'text-2xl font-bold text-white tracking-tight' : 'text-3xl font-bold text-white tracking-tight'}>
          {mode === 'signup' ? 'Create your account' : 'Welcome back'}
        </h2>
        <p className="text-zinc-400 mt-1.5 text-sm">
          {selectedSummary
            ? selectedSummary
            : mode === 'signup'
              ? 'Sign up to lock in your plan and proceed to secure checkout.'
              : 'Sign in to continue to checkout.'}
        </p>
      </div>

      {/* Google */}
      <button
        id="onboarding-google-btn"
        onClick={handleGoogle}
        disabled={googleLoading || loading}
        className="w-full flex items-center justify-center gap-3 h-12 rounded-2xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-900 text-[14px] font-medium shadow-md hover:shadow-lg transition-all mb-4 disabled:opacity-50"
      >
        {googleLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
        ) : (
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
        )}
        Continue with Google
      </button>

      {/* Divider */}
      <div className="flex items-center gap-4 mb-4">
        <div className="flex-1 h-px bg-white/[0.06]" />
        <span className="text-[11px] text-white/20 uppercase tracking-widest font-medium">or</span>
        <div className="flex-1 h-px bg-white/[0.06]" />
      </div>

      {/* Email + Password form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
          <input
            id="onboarding-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@agency.com"
            required
            autoComplete="email"
            className="w-full h-12 pl-11 pr-4 rounded-2xl border border-white/[0.12] bg-white/[0.06] text-[14px] text-white/90 placeholder:text-white/20 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 focus:outline-none transition-all"
          />
        </div>

        <div className="relative">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
          <input
            id="onboarding-password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'signup' ? 'Create a password (8+ chars)' : '••••••••'}
            required
            minLength={mode === 'signup' ? 8 : 1}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            className="w-full h-12 pl-11 pr-12 rounded-2xl border border-white/[0.12] bg-white/[0.06] text-[14px] text-white/90 placeholder:text-white/20 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 focus:outline-none transition-all"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/50 transition-colors"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[13px] text-rose-400"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="submit"
          id="onboarding-auth-submit"
          disabled={loading || googleLoading}
          className="group w-full h-12 rounded-2xl text-[15px] font-semibold text-white flex items-center justify-center gap-2
            bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500
            shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40
            transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>
                {mode === 'signup'
                  ? (ctaLabel ?? 'Create Account & Continue to Payment')
                  : 'Sign In & Continue'}
              </span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </>
          )}
        </button>
      </form>

      {/* Mode toggle */}
      <p className="mt-5 text-center text-[13px] text-white/30">
        {mode === 'signup' ? 'Already have an account?' : 'New to upQue?'}{' '}
        <button
          onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(null); }}
          className="text-violet-400 hover:text-violet-300 font-medium transition-colors"
        >
          {mode === 'signup' ? 'Sign in' : 'Create account'}
        </button>
      </p>
    </motion.div>
  );
}
