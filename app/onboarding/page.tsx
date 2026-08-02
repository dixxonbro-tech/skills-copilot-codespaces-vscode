/**
 * app/onboarding/page.tsx (wrapper)
 *
 * Wraps OnboardingPage in a <Suspense> boundary so that useSearchParams()
 * inside the client component doesn't trigger the Next.js 16 build warning:
 *   "useSearchParams() should be wrapped in a suspense boundary"
 */
import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import OnboardingPage from './OnboardingPage';

function OnboardingFallback() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#09090b]">
      <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
    </div>
  );
}

export default function OnboardingRoute() {
  return (
    <Suspense fallback={<OnboardingFallback />}>
      <OnboardingPage />
    </Suspense>
  );
}
