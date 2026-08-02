'use client';

/**
 * app/login/page.tsx — Route entry point
 *
 * Imports LoginPageClient with ssr:false so framer-motion animations
 * are never executed server-side. This permanently eliminates the
 * React hydration mismatch that occurred with animated backgrounds.
 */
import dynamic from 'next/dynamic';

const LoginPageClient = dynamic(() => import('./LoginPageClient'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-indigo-500/30 border-t-indigo-400 animate-spin" />
    </div>
  ),
});

export default function LoginPage() {
  return <LoginPageClient />;
}
