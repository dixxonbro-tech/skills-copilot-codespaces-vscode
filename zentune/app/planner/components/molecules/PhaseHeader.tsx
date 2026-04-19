import { motion } from "framer-motion";

interface PhaseHeaderProps {
  phase: string;
  actionCount: number;
}

export function PhaseHeader({ phase, actionCount }: PhaseHeaderProps) {
  return (
    <div className="flex items-center gap-4 mb-4">
      <div className="flex-1 h-px bg-white/10" />
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex items-center gap-3 px-6 py-3 bg-[#1E1E1E] border border-white/10 rounded-lg"
      >
        <h2 className="text-lg text-white tracking-wide">{phase}</h2>
        <span className="px-2 py-0.5 bg-white/10 text-[var(--foreground-secondary)] text-xs rounded-full">
          {actionCount}
        </span>
      </motion.div>
      <div className="flex-1 h-px bg-white/10" />
    </div>
  );
}
