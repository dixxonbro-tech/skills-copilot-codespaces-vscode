import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "../atoms/Button";

interface TimelineGapProps {
  duration: number; // in minutes
  beforeAction: string;
  afterAction: string;
  aiSuggestion: {
    title: string;
    description: string;
    cue?: string;
  };
  onAccept: () => void;
  onReject: () => void;
}

export function TimelineGap({
  duration,
  beforeAction,
  afterAction,
  aiSuggestion,
  onAccept,
  onReject
}: TimelineGapProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="relative py-4">
      <AnimatePresence mode="wait">
        {!isExpanded ? (
          /* State One & Two: The Gap with Pulsing Spark */
          <motion.div
            key="gap"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={() => setIsExpanded(true)}
            className="relative cursor-pointer group"
          >
            {/* Dashed Gap Indicator */}
            <div
              className={`
                border-2 border-dashed rounded-xl p-8
                transition-all duration-300
                ${isHovered
                  ? "border-white/20 bg-white/5"
                  : "border-white/10 bg-transparent"
                }
              `}
            >
              <div className="flex items-center justify-center gap-4">
                {/* Pulsing Spark Icon */}
                <motion.div
                  animate={{
                    scale: isHovered ? 1.2 : 1,
                    opacity: [0.5, 1, 0.5],
                  }}
                  transition={{
                    scale: { duration: 0.2 },
                    opacity: { duration: 2, repeat: Infinity, ease: "easeInOut" }
                  }}
                  className="relative"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-[var(--emerald)] to-[var(--purple)] blur-xl opacity-50" />
                  <Sparkles className="w-8 h-8 text-[var(--emerald)] relative" />
                </motion.div>

                <div className="text-center">
                  <p className="text-sm text-white/60">
                    {duration}-minute gap detected
                  </p>
                  {isHovered && (
                    <motion.p
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs text-[var(--emerald)] mt-1"
                    >
                      AI Optimization Available: Suggest Transition Activity
                    </motion.p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          /* State Three & Four: The Expanded AI Suggestion Card */
          <motion.div
            key="suggestion"
            initial={{ opacity: 0, height: 0, scale: 0.95 }}
            animate={{ opacity: 1, height: "auto", scale: 1 }}
            exit={{ opacity: 0, height: 0, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="overflow-hidden"
          >
            <div
              className="
                bg-gradient-to-br from-[#1E1E1E] to-[#252525]
                rounded-xl p-6
                border-2 border-transparent
                relative
                overflow-hidden
              "
              style={{
                background: `
                  linear-gradient(#1E1E1E, #1E1E1E) padding-box,
                  linear-gradient(135deg,
                    rgba(16, 185, 129, 0.3) 0%,
                    rgba(139, 92, 246, 0.3) 100%
                  ) border-box
                `
              }}
            >
              {/* Subtle Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-[var(--emerald)]/5 to-[var(--purple)]/5 pointer-events-none" />

              {/* Content */}
              <div className="relative">
                {/* Header */}
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-[var(--emerald)] to-[var(--purple)] rounded-lg flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-white font-medium">AI Suggestion</h3>
                      <span className="px-2 py-0.5 bg-[var(--emerald)]/20 text-[var(--emerald)] text-xs rounded-full border border-[var(--emerald)]/30">
                        Optimization
                      </span>
                    </div>
                    <p className="text-lg text-white">{aiSuggestion.title}</p>
                  </div>
                </div>

                {/* Gap Context */}
                <div className="mb-4 p-3 bg-white/5 rounded-lg border border-white/10">
                  <div className="flex items-center justify-between text-xs text-[var(--foreground-secondary)]">
                    <span>After: {beforeAction}</span>
                    <span className="px-2 py-1 bg-yellow-500/20 text-yellow-500 rounded">
                      {duration} min gap
                    </span>
                    <span>Before: {afterAction}</span>
                  </div>
                </div>

                {/* Suggestion Details */}
                <p className="text-sm text-white/80 mb-4 leading-relaxed">
                  {aiSuggestion.description}
                </p>

                {/* Suggested Cue Preview */}
                {aiSuggestion.cue && (
                  <div className="mb-6 p-3 bg-[var(--emerald)]/5 border border-[var(--emerald)]/20 rounded-lg">
                    <p className="text-xs text-[var(--foreground-secondary)] mb-1">Suggested Cue</p>
                    <p className="text-sm text-white italic">🎵 {aiSuggestion.cue}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center gap-3">
                  <Button
                    variant="ghost"
                    onClick={onReject}
                    className="flex-1"
                  >
                    Dismiss
                  </Button>
                  <Button
                    variant="primary"
                    onClick={onAccept}
                    className="flex-1"
                  >
                    Implement Suggestion
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
