import { motion } from "framer-motion";

interface ProgressIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export function ProgressIndicator({ currentStep, totalSteps }: ProgressIndicatorProps) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: totalSteps }).map((_, index) => (
        <div key={index} className="flex items-center gap-2">
          <motion.div
            initial={{ scale: 0.8, opacity: 0.5 }}
            animate={{
              scale: index < currentStep ? 1 : 0.8,
              opacity: index < currentStep ? 1 : 0.3,
            }}
            transition={{ duration: 0.3 }}
            className={`h-1 rounded-full transition-all duration-500 ${
              index < currentStep
                ? "bg-[var(--emerald)] w-16"
                : index === currentStep
                ? "bg-[var(--emerald)]/50 w-16"
                : "bg-white/20 w-8"
            }`}
          />
        </div>
      ))}
    </div>
  );
}
