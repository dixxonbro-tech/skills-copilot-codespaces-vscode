'use client';

/**
 * /dev-login
 *
 * A development-only shortcut page. Visiting this URL calls /api/dev-login
 * which generates a magic-link session and redirects straight to /dashboard.
 *
 * In production (NEXT_PUBLIC_DEV_BYPASS !== 'true') this page renders a
 * 404-like message and the API route returns a real 404.
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogoIcon } from '@/components/ui/LogoIcon';

const IS_DEV = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';

export default function DevLoginPage() {
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!IS_DEV) return;

    setStatus('loading');

    // Small delay so the loading state is visible
    const t = setTimeout(() => {
      router.push('/api/dev-login');
    }, 600);

    return () => clearTimeout(t);
  }, [router]);

  // ── Production — render nothing useful ────────────────────────────────────
  if (!IS_DEV) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-6xl font-black text-white/10">404</p>
          <p className="text-white/30 text-sm">Page not found</p>
        </div>
      </div>
    );
  }

  // ── Dev mode UI ────────────────────────────────────────────────────────────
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
        {/* Dev badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] font-bold uppercase tracking-widest">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          Dev Mode
        </div>

        <div className="space-y-1">
          <h1 className="text-white font-semibold text-lg">Quick Dev Login</h1>
          <p className="text-white/40 text-sm leading-relaxed">
            Generating a magic-link session for{' '}
            <code className="text-violet-400 font-mono text-xs bg-violet-500/10 px-1.5 py-0.5 rounded">
              DEV_LOGIN_EMAIL
            </code>
          </p>
        </div>

        {status === 'loading' && (
          <div className="flex items-center justify-center gap-2 pt-2">
            {/* Spinner */}
            <svg
              className="w-5 h-5 animate-spin text-violet-400"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
            <span className="text-white/50 text-sm">Redirecting to dashboard…</span>
          </div>
        )}

        {status === 'error' && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[13px] text-left">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Footer warning */}
      <p className="relative z-10 text-[11px] text-white/20 text-center max-w-xs leading-relaxed">
        ⚠️ This page is only accessible when{' '}
        <code className="text-white/30">NEXT_PUBLIC_DEV_BYPASS=true</code> is set in{' '}
        <code className="text-white/30">.env.local</code>. It returns a 404 in production.
      </p>
    </div>
  );
}
