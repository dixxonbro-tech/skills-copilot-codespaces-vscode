'use client';

/**
 * /auth/callback
 *
 * Universal auth callback page — handles BOTH Supabase auth flows:
 *
 *   1. PKCE flow  → tokens arrive as ?code=xxx in query params
 *      (server-readable, exchanged via exchangeCodeForSession)
 *
 *   2. Hash/Implicit flow → tokens arrive as #access_token=xxx in URL hash
 *      (never reaches the server — must be handled client-side)
 *      The Supabase client JS automatically processes hash tokens on init,
 *      so we just wait for the SIGNED_IN event.
 *
 * After session is confirmed → redirects to ?next= param (default /dashboard).
 */

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { getSupabase } from '@/lib/supabase';
import { LogoIcon } from '@/components/ui/LogoIcon';

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  const next = searchParams.get('next') ?? '/dashboard';

  useEffect(() => {
    const supabase = getSupabase();
    let redirected = false;

    const redirect = (to: string) => {
      if (redirected) return;
      redirected = true;
      setStatus('success');
      // Small delay so the success state is visible
      setTimeout(() => router.replace(to), 500);
    };

    // ── Strategy 1: PKCE code in query params ──────────────────────────────
    const code = searchParams.get('code');
    if (code) {
      supabase.auth
        .exchangeCodeForSession(code)
        .then(({ error }) => {
          if (error) {
            console.error('[auth/callback] exchangeCodeForSession error:', error.message);
            setErrorMsg(error.message);
            setStatus('error');
          } else {
            redirect(next);
          }
        });
      return;
    }

    // ── Strategy 2: Hash/implicit tokens — wait for SIGNED_IN event ────────
    // The Supabase client automatically processes #access_token=... on init.
    // We just listen for the resulting auth state change.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_IN' && session) {
          redirect(next);
        }
        if (event === 'PASSWORD_RECOVERY' && session) {
          redirect('/auth/reset-password');
        }
      }
    );

    // ── Strategy 3: Session already exists (page refresh) ──────────────────
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) redirect(next);
    });

    // Timeout fallback — if nothing fires after 8s, send to login
    const timeout = setTimeout(() => {
      if (!redirected) {
        console.warn('[auth/callback] Timed out waiting for session');
        setErrorMsg('Session could not be established. Please try logging in again.');
        setStatus('error');
      }
    }, 8000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center gap-6 px-4">
      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-violet-600/10 rounded-full blur-[120px]" />
      </div>

      {/* Logo */}
      <div className="relative flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <LogoIcon className="w-5 h-5 text-white" />
        </div>
        <span className="font-bold text-2xl text-white tracking-tight">Zyntune</span>
      </div>

      {/* Card */}
      <div className="relative z-10 w-full max-w-sm bg-white/[0.03] border border-white/[0.08] rounded-2xl p-8 text-center space-y-4">

        {status === 'loading' && (
          <>
            <div className="flex items-center justify-center gap-3">
              <svg
                className="w-5 h-5 animate-spin text-violet-400"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <span className="text-white/60 text-sm font-medium">Establishing session…</span>
            </div>
            <p className="text-white/25 text-xs">You'll be redirected automatically</p>
          </>
        )}

        {status === 'success' && (
          <div className="flex items-center justify-center gap-2 text-emerald-400">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-sm font-medium">Signed in — redirecting…</span>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[13px]">
              {errorMsg}
            </div>
            <button
              onClick={() => router.push('/login')}
              className="w-full h-10 rounded-xl bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 text-sm font-medium transition-all"
            >
              Back to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense>
      <CallbackContent />
    </Suspense>
  );
}
