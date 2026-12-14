'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { X, ArrowRight, ArrowLeft, Sparkles, LayoutDashboard } from 'lucide-react';

/* ─────────────────────────────────────────
   Tour step definitions
───────────────────────────────────────── */
interface TourStep {
  id: string;
  title: string;
  body: string;
  target?: string;
  fullscreen?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
}

const STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to upQue',
    body: 'The all-in-one event management platform built for modern event professionals.',
    fullscreen: true,
    isFirst: true,
  },
  {
    id: 'dashboard',
    title: 'Your Command Center',
    body: 'The dashboard gives you a live view of upcoming events, tasks, revenue, and activity — all in one place.',
    fullscreen: true,
  },
  {
    id: 'sidebar',
    title: 'Navigate with Ease',
    body: 'Use the sidebar to jump between Events, CRM, Vendors, Financials, Calendar, and Settings. Your role controls which sections you see.',
    target: 'sidebar',
  },
  {
    id: 'events',
    title: 'Events — Your Core Workflow',
    body: 'Create and manage every event from inquiry to wrap-up. Each event has its own timeline, task list, guest portal, budget tracker, and vendor list.',
    target: 'nav-events',
  },
  {
    id: 'crm',
    title: 'CRM — Convert Leads to Bookings',
    body: 'Track leads, score prospects, send follow-up emails, and convert contacts to booked events — all without leaving upQue.',
    target: 'nav-crm',
  },
  {
    id: 'search',
    title: 'Search Everything ⌘K',
    body: 'Press ⌘K from anywhere to instantly search across events, vendors, contacts, and tasks.',
    target: 'global-search',
  },
  {
    id: 'notifications',
    title: 'Stay in the Loop',
    body: 'Your notification bell shows real-time activity — payments received, portal views, task completions, and more. Click to see the full history.',
    target: 'notification-bell',
  },
  {
    id: 'queo-ai',
    title: 'Meet iQue — Your AI Assistant',
    body: 'Click the floating button in the bottom-right corner to chat with iQue. Ask it to draft contracts, create task lists, analyze budgets, or answer any event question.',
    target: 'queo-ai-button',
  },
  {
    id: 'settings',
    title: 'Customize Your Experience',
    body: 'Set up your profile, manage your team, configure billing, and connect integrations like Stripe and Google Calendar.',
    target: 'nav-settings',
  },
  {
    id: 'done',
    title: "You're all set! 🎉",
    body: "You now know the essentials. Explore at your own pace — iQue is always here to help if you have questions.",
    fullscreen: true,
    isLast: true,
  },
];

const TOUR_KEY = 'upque_tour_complete';

type WindowWithTour = Window & {
  __startUpQueTour?: () => void;
};

/* ─────────────────────────────────────────
   useGuidedTour hook
───────────────────────────────────────── */
export function useGuidedTour() {
  const startTour = useCallback(() => {
    if (typeof window !== 'undefined') {
      (window as WindowWithTour).__startUpQueTour?.();
    }
  }, []);

  const isTourComplete = useCallback((): boolean => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(TOUR_KEY) === 'true';
  }, []);

  return { startTour, isTourComplete };
}

/* ─────────────────────────────────────────
   Spotlight utilities
───────────────────────────────────────── */
interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function getElementRect(target: string): SpotlightRect | null {
  const el = document.querySelector(`[data-tour="${target}"]`);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
  };
}

function getCardPosition(
  spotRect: SpotlightRect,
  cardW: number,
  cardH: number,
  padding = 16
): { top: number; left: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const centerX = Math.min(
    Math.max(spotRect.left + spotRect.width / 2 - cardW / 2, padding),
    vw - cardW - padding
  );

  // Try below
  if (spotRect.top + spotRect.height + cardH + padding < vh) {
    return { top: spotRect.top + spotRect.height + padding, left: centerX };
  }
  // Try above
  if (spotRect.top - cardH - padding > 0) {
    return { top: spotRect.top - cardH - padding, left: centerX };
  }
  // Try right
  if (spotRect.left + spotRect.width + cardW + padding < vw) {
    return {
      top: Math.min(Math.max(spotRect.top + spotRect.height / 2 - cardH / 2, padding), vh - cardH - padding),
      left: spotRect.left + spotRect.width + padding,
    };
  }
  // Fallback: left
  return {
    top: Math.min(Math.max(spotRect.top + spotRect.height / 2 - cardH / 2, padding), vh - cardH - padding),
    left: Math.max(spotRect.left - cardW - padding, padding),
  };
}

/* ─────────────────────────────────────────
   Step dots indicator
───────────────────────────────────────── */
function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className="rounded-full transition-all duration-300"
          style={{
            width: i === current ? 16 : 8,
            height: 8,
            background:
              i === current
                ? 'rgb(99,102,241)'
                : i < current
                ? 'rgba(255,255,255,0.4)'
                : 'rgba(255,255,255,0.12)',
            border: i > current ? '1px solid rgba(255,255,255,0.2)' : 'none',
          }}
        />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────
   Main GuidedTour component
───────────────────────────────────────── */
export default function GuidedTour() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [spotRect, setSpotRect] = useState<SpotlightRect | null>(null);
  const [cardPos, setCardPos] = useState<{ top: number; left: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const step = STEPS[currentStep];
  const total = STEPS.length;

  // Auto-start on first visit
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const done = localStorage.getItem(TOUR_KEY);
    if (!done) {
      const t = setTimeout(() => setIsOpen(true), 800);
      return () => clearTimeout(t);
    }
  }, []);

  // Expose startTour globally for layout button
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as WindowWithTour;
    win.__startUpQueTour = () => {
      setCurrentStep(0);
      setIsOpen(true);
    };
    return () => {
      delete win.__startUpQueTour;
    };
  }, []);

  const closeTour = useCallback(() => {
    localStorage.setItem(TOUR_KEY, 'true');
    setIsOpen(false);
    setCurrentStep(0);
  }, []);

  // Update spotlight position
  const updatePosition = useCallback(() => {
    if (!isOpen || !step.target) {
      setSpotRect(null);
      setCardPos(null);
      return;
    }
    const rect = getElementRect(step.target);
    setSpotRect(rect);
    if (rect && cardRef.current) {
      const cardH = cardRef.current.offsetHeight || 220;
      const cardW = cardRef.current.offsetWidth || 320;
      setCardPos(getCardPosition(rect, cardW, cardH));
    }
  }, [isOpen, step.target]);

  useEffect(() => {
    const rafId = requestAnimationFrame(updatePosition);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [updatePosition]);

  useEffect(() => {
    if (!isOpen || !step.target) return;
    const t = setTimeout(updatePosition, 60);
    return () => clearTimeout(t);
  }, [currentStep, isOpen, step.target, updatePosition]);

  // Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTour();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [closeTour]);

  const next = () => {
    if (currentStep < total - 1) setCurrentStep((s) => s + 1);
  };

  const back = () => {
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  };

  /* ─── Card JSX ─── */
  const renderCard = () => {
    const isFirst = !!step.isFirst;
    const isLast = !!step.isLast;

    return (
      <motion.div
        ref={cardRef}
        key={step.id}
        initial={{ opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -12, scale: 0.96 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="relative w-full max-w-sm rounded-2xl border border-white/10 shadow-2xl overflow-hidden"
        style={{
          background: 'rgba(13,13,18,0.97)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          willChange: 'transform',
        }}
      >
        {/* Top gradient accent bar */}
        <div
          className="absolute inset-x-0 top-0 h-[2px]"
          style={{ background: 'linear-gradient(90deg, #6366f1, #a855f7, #ec4899)' }}
        />

        {/* Skip (X) button */}
        {!isLast && (
          <button
            onClick={closeTour}
            className="absolute top-3 right-3 p-1.5 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-white/10 transition-all z-10"
            title="Skip tour"
            aria-label="Skip tour"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="p-6">
          {/* Welcome logo */}
          {isFirst && (
            <div className="flex justify-center mb-5">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, #6366f1, #9333ea)',
                  boxShadow: '0 8px 32px rgba(99,102,241,0.35)',
                }}
              >
                <Sparkles className="w-8 h-8 text-white" />
              </div>
            </div>
          )}

          <h2
            className={`font-bold text-white ${
              isFirst ? 'text-center text-xl' : 'text-base'
            } mb-2 pr-6`}
          >
            {step.title}
          </h2>

          <p
            className={`text-zinc-400 text-sm leading-relaxed ${
              isFirst ? 'text-center' : ''
            } mb-5`}
          >
            {step.body}
          </p>

          {/* Last step action buttons */}
          {isLast && (
            <div className="flex flex-col gap-2 mb-5">
              <button
                onClick={() => {
                  closeTour();
                  router.push('/dashboard');
                }}
                className="w-full py-2.5 px-4 rounded-xl text-white text-sm font-bold transition-colors flex items-center justify-center gap-2"
                style={{ background: '#4f46e5' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#4338ca')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#4f46e5')}
              >
                <LayoutDashboard className="w-4 h-4" />
                Go to Dashboard
              </button>
              <button
                onClick={() => {
                  closeTour();
                  router.push('/dashboard/events');
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-white/10 text-zinc-300 text-sm font-medium transition-all hover:bg-white/10"
                style={{ background: 'rgba(255,255,255,0.05)' }}
              >
                Explore Events
              </button>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between">
            <StepDots current={currentStep} total={total} />

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-zinc-600 font-medium mr-1">
                {currentStep + 1} / {total}
              </span>

              {!isFirst && !isLast && (
                <button
                  onClick={back}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/10 transition-all"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}

              {isFirst && (
                <button
                  onClick={next}
                  className="px-4 py-2 rounded-xl text-white text-sm font-bold transition-colors flex items-center gap-1.5"
                  style={{ background: '#4f46e5' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#4338ca')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#4f46e5')}
                >
                  Start Tour
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {!isFirst && !isLast && (
                <button
                  onClick={next}
                  className="px-3.5 py-1.5 rounded-xl text-white text-sm font-bold transition-colors flex items-center gap-1.5"
                  style={{ background: '#4f46e5' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#4338ca')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#4f46e5')}
                >
                  Next
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}

              {isLast && (
                <button
                  onClick={closeTour}
                  className="px-3.5 py-1.5 rounded-xl border border-white/10 text-zinc-400 text-sm font-medium transition-all hover:bg-white/10"
                  style={{ background: 'rgba(255,255,255,0.05)' }}
                >
                  Close
                </button>
              )}
            </div>
          </div>

          {!isFirst && !isLast && (
            <div className="mt-3 text-center">
              <button
                onClick={closeTour}
                className="text-[11px] text-zinc-600 hover:text-zinc-400 transition-colors"
              >
                Skip tour
              </button>
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  if (!isOpen) return null;

  /* Fullscreen overlay (no spotlight) */
  if (step.fullscreen || !step.target) {
    return (
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.78)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
      >
        <AnimatePresence mode="wait">
          {renderCard()}
        </AnimatePresence>
      </div>
    );
  }

  /* Spotlight overlay */
  return (
    <div className="fixed inset-0 z-[9999] pointer-events-none">
      {spotRect ? (
        <>
          {/* Dark overlay with spotlight cutout via box-shadow */}
          <div
            className="absolute rounded-xl pointer-events-none"
            style={{
              top: spotRect.top - 6,
              left: spotRect.left - 6,
              width: spotRect.width + 12,
              height: spotRect.height + 12,
              boxShadow: '0 0 0 9999px rgba(0,0,0,0.72)',
              border: '2px solid rgba(99,102,241,0.75)',
              borderRadius: 14,
              transition: 'top 0.28s ease, left 0.28s ease, width 0.28s ease, height 0.28s ease',
            }}
          />
          {/* Animated glow ring */}
          <div
            className="absolute rounded-xl pointer-events-none"
            style={{
              top: spotRect.top - 12,
              left: spotRect.left - 12,
              width: spotRect.width + 24,
              height: spotRect.height + 24,
              border: '2px solid rgba(99,102,241,0.3)',
              borderRadius: 20,
              animation: 'upque-tour-pulse 2s ease-in-out infinite',
            }}
          />
          <style>{`
            @keyframes upque-tour-pulse {
              0%, 100% { opacity: 0.3; transform: scale(1); }
              50% { opacity: 0.7; transform: scale(1.015); }
            }
          `}</style>
        </>
      ) : (
        <div
          className="absolute inset-0"
          style={{ background: 'rgba(0,0,0,0.72)' }}
        />
      )}

      {/* Tour card */}
      <div
        className="absolute pointer-events-auto"
        style={
          cardPos
            ? { top: cardPos.top, left: cardPos.left }
            : { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }
        }
      >
        <AnimatePresence mode="wait">
          {renderCard()}
        </AnimatePresence>
      </div>
    </div>
  );
}
