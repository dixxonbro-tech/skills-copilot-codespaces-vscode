import { motion } from "framer-motion";
import { TimelineAction, TimelineGapData } from "../pages/Dashboard";
import { TimelineActionCard } from "../molecules/TimelineActionCard";
import { PhaseHeader } from "../molecules/PhaseHeader";
import { TimelineGap } from "../molecules/TimelineGap";

interface TimelineCanvasProps {
  actions: TimelineAction[];
  gaps: TimelineGapData[];
  onActionSelect: (action: TimelineAction) => void;
  onAcceptGap: (gapId: string) => void;
  onRejectGap: (gapId: string) => void;
  selectedActionId?: string;
}

export function TimelineCanvas({ actions, gaps, onActionSelect, onAcceptGap, onRejectGap, selectedActionId }: TimelineCanvasProps) {
  // Group actions by phase
  const phases = actions.reduce((acc, action) => {
    if (!acc[action.phase]) {
      acc[action.phase] = [];
    }
    acc[action.phase].push(action);
    return acc;
  }, {} as Record<string, TimelineAction[]>);

  return (
    <div className="flex-1 overflow-y-auto bg-[#121212] px-8 py-6">
      <div className="max-w-5xl mx-auto space-y-8">
        {Object.entries(phases).map(([phaseName, phaseActions], phaseIndex) => (
          <motion.div
            key={phaseName}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: phaseIndex * 0.1 }}
          >
            <PhaseHeader phase={phaseName} actionCount={phaseActions.length} />

            <div className="mt-4 space-y-3">
              {phaseActions.map((action, actionIndex) => {
                // Check if there's a gap after this action
                const gapAfter = gaps.find(g => g.afterActionId === action.id && g.phase === phaseName);

                return (
                  <div key={action.id}>
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: phaseIndex * 0.1 + actionIndex * 0.05 }}
                    >
                      <TimelineActionCard
                        action={action}
                        isSelected={selectedActionId === action.id}
                        onClick={() => onActionSelect(action)}
                      />
                    </motion.div>

                    {/* Render gap if it exists after this action */}
                    {gapAfter && (
                      <TimelineGap
                        duration={gapAfter.duration}
                        beforeAction={gapAfter.beforeAction}
                        afterAction={gapAfter.afterAction}
                        aiSuggestion={gapAfter.aiSuggestion}
                        onAccept={() => onAcceptGap(gapAfter.id)}
                        onReject={() => onRejectGap(gapAfter.id)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
