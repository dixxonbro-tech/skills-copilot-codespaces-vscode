import { motion, AnimatePresence } from "framer-motion";
import { ReactNode } from "react";
import { ProgressIndicator } from "../atoms/ProgressIndicator";
import { Button } from "../atoms/Button";

interface ConciergeModalProps {
  currentStep: number;
  totalSteps: number;
  greeting: string;
  children: ReactNode;
  onBack?: () => void;
  onNext: () => void;
  nextLabel?: string;
  canProceed?: boolean;
}

export function ConciergeModal({
  currentStep,
  totalSteps,
  greeting,
  children,
  onBack,
  onNext,
  nextLabel = "Next Step",
  canProceed = true
}: ConciergeModalProps) {
  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 z-50">
      {/* Blurred Background */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-black/60 backdrop-blur-md"
      />

      {/* Modal Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", duration: 0.5 }}
        className="relative w-full max-w-3xl bg-[var(--surface)] rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Decorative Gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-[var(--emerald)]/5 via-transparent to-[var(--purple)]/5 pointer-events-none" />

        {/* Content */}
        <div className="relative p-12">
          {/* Header */}
          <div className="mb-12">
            <motion.h1
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-4xl mb-4 text-white"
            >
              {greeting}
            </motion.h1>
            {currentStep === 3 && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.15 }}
                className="text-[var(--foreground-secondary)] text-sm mb-6"
              >
                Connect your primary workspace. The AI will securely import your existing calendars, contacts, and operational data to build your command center.
              </motion.p>
            )}
            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ delay: 0.2 }}
            >
              <ProgressIndicator currentStep={currentStep} totalSteps={totalSteps} />
            </motion.div>
          </div>

          {/* Body */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mb-12"
          >
            <AnimatePresence mode="wait">
              {children}
            </AnimatePresence>
          </motion.div>

          {/* Footer */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex items-center justify-between"
          >
            {onBack ? (
              <Button variant="ghost" onClick={onBack}>
                Back
              </Button>
            ) : (
              <div />
            )}
            <Button
              variant="primary"
              onClick={onNext}
              disabled={!canProceed}
              className={canProceed ? "shadow-[0_0_15px_rgba(16,185,129,0.3)]" : ""}
            >
              {nextLabel}
            </Button>
          </motion.div>
        </div>

        {/* Ambient Glow */}
        <div className="absolute -bottom-32 -right-32 w-64 h-64 bg-[var(--emerald)] opacity-10 blur-[100px] rounded-full pointer-events-none" />
        <div className="absolute -top-32 -left-32 w-64 h-64 bg-[var(--purple)] opacity-10 blur-[100px] rounded-full pointer-events-none" />
      </motion.div>
    </div>
  );
}
