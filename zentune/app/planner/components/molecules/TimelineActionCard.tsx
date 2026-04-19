import { motion } from "framer-motion";
import { GripVertical, Sparkles, Clock } from "lucide-react";
import { TimelineAction } from "../pages/Dashboard";

interface TimelineActionCardProps {
  action: TimelineAction;
  isSelected: boolean;
  onClick: () => void;
}

export function TimelineActionCard({ action, isSelected, onClick }: TimelineActionCardProps) {
  return (
    <motion.div
      onClick={onClick}
      whileHover={{ scale: 1.01, x: 4 }}
      className={`
        relative group cursor-pointer
        bg-[#1E1E1E] rounded-xl p-4
        border-2 transition-all duration-200
        ${isSelected
          ? "border-[var(--emerald)] shadow-lg shadow-emerald-500/20"
          : "border-white/5 hover:border-white/10"
        }
      `}
    >
      {/* Drag Handle */}
      <div className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
        <GripVertical className="w-4 h-4 text-white/30" />
      </div>

      <div className="ml-6 flex items-start justify-between gap-4">
        {/* Main Content */}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-white font-medium">{action.title}</h3>

            {/* AI Badge */}
            {action.aiGenerated && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-[var(--emerald)]/20 to-[var(--purple)]/20 border border-[var(--emerald)]/30 rounded-full"
              >
                <Sparkles className="w-3 h-3 text-[var(--emerald)]" />
                <span className="text-xs text-[var(--emerald)]">AI</span>
              </motion.div>
            )}
          </div>

          {/* Time */}
          <div className="flex items-center gap-2 text-sm text-[var(--foreground-secondary)] mb-3">
            <Clock className="w-3.5 h-3.5" />
            <span>{action.time}</span>
          </div>

          {/* AI Suggestion */}
          {action.aiSuggestion && (
            <div className="text-xs text-[var(--emerald)] bg-[var(--emerald)]/5 px-3 py-2 rounded-lg mb-3 border border-[var(--emerald)]/20">
              💡 {action.aiSuggestion}
            </div>
          )}

          {/* Cue Preview */}
          {action.cue && (
            <div className="text-sm text-white/60 italic">
              🎵 {action.cue}
            </div>
          )}
        </div>

        {/* Assigned Team */}
        <div className="flex items-center">
          <div className="flex -space-x-2">
            {action.assignedTo.map((person, index) => (
              <motion.div
                key={person.name}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: index * 0.05 }}
                className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--emerald)] to-[var(--purple)] flex items-center justify-center text-xs text-white font-medium border-2 border-[#1E1E1E]"
                title={`${person.name} - ${person.role}`}
              >
                {person.avatar}
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Vendor Status Indicator */}
      {action.vendor && (
        <div className={`
          absolute top-0 right-0 w-2 h-2 rounded-full
          ${action.vendor.status === "paid" ? "bg-[var(--emerald)]" :
            action.vendor.status === "pending" ? "bg-yellow-500" :
            "bg-[var(--red)]"}
        `} />
      )}
    </motion.div>
  );
}
