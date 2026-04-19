import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";
import { LeftNavigation } from "../organisms/LeftNavigation";
import { TimelineCanvas } from "../organisms/TimelineCanvas";
import { InspectorPanel } from "../organisms/InspectorPanel";
import { MaestroPanel } from "../organisms/MaestroPanel";

export interface TimelineAction {
  id: string;
  title: string;
  phase: string;
  time: string;
  assignedTo: Array<{ name: string; avatar: string; role: string }>;
  aiGenerated?: boolean;
  aiSuggestion?: string;
  cue?: string;
  vendor?: {
    name: string;
    status: "paid" | "pending" | "overdue";
    amount?: string;
  };
}

export interface TimelineGapData {
  id: string;
  phase: string;
  duration: number;
  afterActionId: string;
  beforeAction: string;
  afterAction: string;
  aiSuggestion: {
    title: string;
    description: string;
    cue?: string;
  };
}

import { FinancialsCommandCenter } from "./FinancialsCommandCenter";
import { EventsLedger } from "./EventsLedger";
import { AgencySettings } from "./AgencySettings";

export function Dashboard() {
  const [activeNav, setActiveNav] = useState("timeline");
  const [selectedAction, setSelectedAction] = useState<TimelineAction | null>(null);
  const [currentEvent] = useState({
    name: "The Miller Wedding",
    date: "Oct 14"
  });
  const [timelineActions, setTimelineActions] = useState<TimelineAction[]>([]);
  const [timelineGaps, setTimelineGaps] = useState<TimelineGapData[]>([]);
  const [isMaestroOpen, setIsMaestroOpen] = useState(false);

  // Initialize timeline data
  useState(() => {
    const initialActions: TimelineAction[] = [
    {
      id: "1",
      phase: "Ceremony",
      title: "Processional",
      time: "4:00 PM",
      assignedTo: [
        { name: "Sarah Chen", avatar: "SC", role: "Coordinator" },
        { name: "Mike Torres", avatar: "MT", role: "DJ" }
      ],
      cue: "Canon in D - Pachelbel",
      aiGenerated: true,
      aiSuggestion: "15-second delay before bride entrance"
    },
    {
      id: "2",
      phase: "Ceremony",
      title: "Vows Exchange",
      time: "4:15 PM",
      assignedTo: [
        { name: "Rev. Johnson", avatar: "RJ", role: "Officiant" }
      ],
      vendor: {
        name: "Rev. Johnson",
        status: "paid",
        amount: "$500"
      }
    },
    {
      id: "3",
      phase: "Cocktail Hour",
      title: "Jazz Ensemble Performance",
      time: "4:45 PM",
      assignedTo: [
        { name: "Blue Note Trio", avatar: "BN", role: "Band" }
      ],
      vendor: {
        name: "Blue Note Trio",
        status: "pending",
        amount: "$1,200"
      }
    },
    {
      id: "4",
      phase: "Cocktail Hour",
      title: "Guest Distraction Strategy",
      time: "5:00 PM",
      assignedTo: [
        { name: "Sarah Chen", avatar: "SC", role: "Coordinator" }
      ],
      aiGenerated: true,
      aiSuggestion: "Photo booth activation to cover venue flip delay"
    },
    {
      id: "5",
      phase: "Reception",
      title: "First Dance",
      time: "6:30 PM",
      assignedTo: [
        { name: "Mike Torres", avatar: "MT", role: "DJ" },
        { name: "Emma Light", avatar: "EL", role: "Photographer" }
      ],
      cue: "Thinking Out Loud - Ed Sheeran",
      vendor: {
        name: "Mike Torres DJ Services",
        status: "paid",
        amount: "$1,800"
      }
    },
    {
      id: "6",
      phase: "Reception",
      title: "Best Man Toast",
      time: "7:00 PM",
      assignedTo: [
        { name: "Mike Torres", avatar: "MT", role: "DJ" }
      ],
      aiGenerated: true,
      aiSuggestion: "Soft background music at 30% volume during speech"
    }
    ];

    const initialGaps: TimelineGapData[] = [
      {
        id: "gap-1",
        phase: "Reception",
        duration: 25,
        afterActionId: "2",
        beforeAction: "Vows Exchange",
        afterAction: "Jazz Ensemble Performance",
        aiSuggestion: {
          title: "Interactive Table Dismissal",
          description: "Keep energy high while catering clears plates. Suggestion: MC hosts a quick couples trivia game, or DJ plays a high-tempo 15-minute filler mix to maintain atmosphere during the transition.",
          cue: "Upbeat Mix: Can't Stop the Feeling (Timberlake) → Uptown Funk (Mars)"
        }
      }
    ];

    setTimelineActions(initialActions);
    setTimelineGaps(initialGaps);
  });

  const handleAcceptGap = (gapId: string) => {
    const gap = timelineGaps.find(g => g.id === gapId);
    if (!gap) return;

    // Create new action from AI suggestion
    const newAction: TimelineAction = {
      id: `ai-${Date.now()}`,
      title: gap.aiSuggestion.title,
      phase: gap.phase,
      time: "5:00 PM", // Calculate based on gap position
      assignedTo: [
        { name: "Sarah Chen", avatar: "SC", role: "Coordinator" },
        { name: "Mike Torres", avatar: "MT", role: "DJ" }
      ],
      aiGenerated: true,
      aiSuggestion: gap.aiSuggestion.description,
      cue: gap.aiSuggestion.cue
    };

    // Insert action after the gap's afterActionId
    const afterIndex = timelineActions.findIndex(a => a.id === gap.afterActionId);
    const newActions = [...timelineActions];
    newActions.splice(afterIndex + 1, 0, newAction);

    setTimelineActions(newActions);
    setTimelineGaps(timelineGaps.filter(g => g.id !== gapId));

    // Auto-open inspector panel with the new action
    setSelectedAction(newAction);
  };

  const handleRejectGap = (gapId: string) => {
    setTimelineGaps(timelineGaps.filter(g => g.id !== gapId));
  };

  return (
    <div className="h-screen w-screen bg-[#121212] flex overflow-hidden">
      {/* Left Navigation */}
      <LeftNavigation activeNav={activeNav} onNavChange={setActiveNav} />

      {/* Main Content Area */}
      {activeNav === "timeline" && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="h-20 bg-[#1E1E1E] border-b border-white/10 px-8 flex items-center justify-between"
          >
            <div>
              <h1 className="text-2xl text-white mb-1">{currentEvent.name}</h1>
              <p className="text-sm text-[var(--foreground-secondary)]">{currentEvent.date}</p>
            </div>
            <button
              onClick={() => window.open("/portal", "_blank")}
              className="px-4 py-2 bg-[var(--purple)] text-white rounded-lg text-sm hover:bg-[var(--purple-dark)] transition-colors shadow-lg shadow-purple-500/20"
            >
              Generate Client Portal
            </button>
          </motion.div>

          {/* Timeline Content */}
          <TimelineCanvas
            actions={timelineActions}
            gaps={timelineGaps}
            onActionSelect={setSelectedAction}
            onAcceptGap={handleAcceptGap}
            onRejectGap={handleRejectGap}
            selectedActionId={selectedAction?.id}
          />
        </div>
      )}

      {activeNav === "dashboard" && <EventsLedger />}
      {activeNav === "financials" && <FinancialsCommandCenter />}
      {activeNav === "settings" && <AgencySettings />}

      {/* Right Inspector Panel */}
      <AnimatePresence>
        {selectedAction && (
          <InspectorPanel
            action={selectedAction}
            onClose={() => setSelectedAction(null)}
            onUpdate={(updatedAction) => {
              setSelectedAction(updatedAction);
              // Here you would update the backend
            }}
          />
        )}
      </AnimatePresence>

      {/* Floating Maestro Button */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsMaestroOpen(true)}
        className="fixed bottom-8 right-8 w-16 h-16 bg-gradient-to-br from-[var(--emerald)] to-[#0d9668] rounded-full shadow-2xl shadow-emerald-500/40 flex items-center justify-center z-30 hover:shadow-emerald-500/60 transition-shadow"
      >
        <Sparkles className="w-7 h-7 text-white" />
      </motion.button>

      {/* Maestro AI Panel */}
      <MaestroPanel isOpen={isMaestroOpen} onClose={() => setIsMaestroOpen(false)} />
    </div>
  );
}
