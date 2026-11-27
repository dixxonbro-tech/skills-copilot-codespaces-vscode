'use client';

import { useState } from 'react';
import { Sparkles, Loader2, AlertCircle } from 'lucide-react';

interface DevDemoLoginButtonProps {
  className?: string;
  nextUrl?: string;
}

/**
 * DevDemoLoginButton
 *
 * Conditionally rendered client-side button that triggers server-side authentication
 * for the dedicated developer demo account.
 *
 * Visibility is gated strictly behind NEXT_PUBLIC_ENABLE_DEV_LOGIN === 'true'.
 * When disabled or in production, returns null (zero DOM impact).
 */
export function DevDemoLoginButton({ className = '', nextUrl }: DevDemoLoginButtonProps) {
  const isEnabled = process.env.NEXT_PUBLIC_ENABLE_DEV_LOGIN === 'true';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isEnabled) {
    return null;
  }

  const handleDevLogin = async () => {
    setLoading(true);
    setError(null);

    try {
      const endpoint = nextUrl
        ? `/api/auth/dev-login?next=${encodeURIComponent(nextUrl)}`
        : '/api/auth/dev-login';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || `Authentication failed (${res.status})`);
      }

      // Hard navigation ensures Next.js SSR proxy and server components hydrate session
      window.location.href = data.redirectTo || '/dashboard';
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(message);
      setLoading(false);
    }
  };

  return (
    <div className={`w-full space-y-2 ${className}`}>
      <button
        type="button"
        onClick={handleDevLogin}
        disabled={loading}
        id="dev-demo-login-btn"
        className="w-full flex items-center justify-between px-4 py-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/15 text-amber-200 text-[13px] font-medium transition-all group shadow-sm hover:shadow-amber-500/10 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <div className="flex items-center gap-2.5">
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-amber-400 shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 text-amber-400 group-hover:rotate-12 transition-transform shrink-0" />
          )}
          <span className="font-semibold text-white/90">
            {loading ? 'Authenticating demo session…' : 'One-Click Dev Demo Login'}
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">
          DEV
        </span>
      </button>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[12px] leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <span className="flex-1">{error}</span>
        </div>
      )}
    </div>
  );
}
