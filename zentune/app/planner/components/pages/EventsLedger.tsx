import { motion } from "framer-motion";
import { useState } from "react";
import { Calendar, User, Plus } from "lucide-react";

interface Event {
  id: string;
  name: string;
  date: string;
  clientName: string;
  clientAvatar: string;
  progress: number; // 0-100
  status: "lead" | "onboarding" | "active" | "finalizing" | "completed";
}

const columns = [
  { id: "lead", title: "Lead", color: "#8B5CF6" },
  { id: "onboarding", title: "Onboarding", color: "#10B981" },
  { id: "active", title: "Active Planning", color: "#10B981" },
  { id: "finalizing", title: "Finalizing", color: "#F59E0B" },
  { id: "completed", title: "Completed", color: "#6B7280" }
] as const;

export function EventsLedger() {
  const [events] = useState<Event[]>([
    {
      id: "1",
      name: "The Miller Wedding",
      date: "Oct 14, 2026",
      clientName: "Sarah Miller",
      clientAvatar: "SM",
      progress: 85,
      status: "finalizing"
    },
    {
      id: "2",
      name: "Johnson Corporate Gala",
      date: "May 20, 2026",
      clientName: "Michael Johnson",
      clientAvatar: "MJ",
      progress: 65,
      status: "active"
    },
    {
      id: "3",
      name: "Chen Anniversary Party",
      date: "Jun 5, 2026",
      clientName: "Lisa Chen",
      clientAvatar: "LC",
      progress: 30,
      status: "onboarding"
    },
    {
      id: "4",
      name: "Davis Retirement Celebration",
      date: "Apr 28, 2026",
      clientName: "Robert Davis",
      clientAvatar: "RD",
      progress: 15,
      status: "lead"
    },
    {
      id: "5",
      name: "Thompson Baby Shower",
      date: "May 12, 2026",
      clientName: "Emma Thompson",
      clientAvatar: "ET",
      progress: 100,
      status: "completed"
    },
    {
      id: "6",
      name: "Martinez Quinceañera",
      date: "Jul 8, 2026",
      clientName: "Sofia Martinez",
      clientAvatar: "SM",
      progress: 20,
      status: "lead"
    },
    {
      id: "7",
      name: "Wilson Corporate Summit",
      date: "Aug 15, 2026",
      clientName: "James Wilson",
      clientAvatar: "JW",
      progress: 45,
      status: "active"
    }
  ]);

  const getEventsByStatus = (status: typeof columns[number]["id"]) => {
    return events.filter(e => e.status === status);
  };

  return (
    <div className="flex-1 overflow-hidden bg-[#121212] flex flex-col">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-b border-white/10 bg-[#1E1E1E] px-8 py-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl text-white mb-2">Events Ledger</h1>
            <p className="text-[var(--foreground-secondary)]">
              Pipeline management and event tracking
            </p>
          </div>
          <button className="px-6 py-3 bg-[var(--emerald)] hover:bg-[var(--emerald-dark)] text-white rounded-lg flex items-center gap-2 transition-colors shadow-lg shadow-emerald-500/20">
            <Plus className="w-5 h-5" />
            New Event
          </button>
        </div>
      </motion.div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-6">
        <div className="flex gap-6 h-full min-w-max">
          {columns.map((column, columnIndex) => {
            const columnEvents = getEventsByStatus(column.id);

            return (
              <motion.div
                key={column.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: columnIndex * 0.1 }}
                className="w-80 flex flex-col"
              >
                {/* Column Header */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-white font-medium">{column.title}</h3>
                    <span className="px-2 py-1 bg-white/10 text-white text-xs rounded-full">
                      {columnEvents.length}
                    </span>
                  </div>
                  <div className="h-1 rounded-full" style={{ backgroundColor: column.color }} />
                </div>

                {/* Cards Container */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                  {columnEvents.map((event, eventIndex) => (
                    <motion.div
                      key={event.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: columnIndex * 0.1 + eventIndex * 0.05 }}
                      whileHover={{ scale: 1.02, y: -2 }}
                      className="
                        bg-[#1E1E1E] rounded-xl p-4 border border-white/10
                        hover:border-white/20 cursor-move transition-all
                        shadow-lg hover:shadow-xl
                      "
                    >
                      {/* Event Header */}
                      <div className="flex items-start justify-between mb-3">
                        <h4 className="text-white font-medium text-sm leading-tight flex-1">
                          {event.name}
                        </h4>
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-xs text-white font-medium ml-2 flex-shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${column.color}, ${column.color}dd)`
                          }}
                        >
                          {event.clientAvatar}
                        </div>
                      </div>

                      {/* Event Details */}
                      <div className="space-y-2 mb-3">
                        <div className="flex items-center gap-2 text-xs text-[var(--foreground-secondary)]">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{event.date}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[var(--foreground-secondary)]">
                          <User className="w-3.5 h-3.5" />
                          <span>{event.clientName}</span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-[var(--foreground-secondary)]">Progress</span>
                          <span className="text-xs text-white font-medium">{event.progress}%</span>
                        </div>
                        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${event.progress}%` }}
                            transition={{ delay: columnIndex * 0.1 + eventIndex * 0.05 + 0.3, duration: 0.5 }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: column.color }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  ))}

                  {/* Add Card Button */}
                  {column.id !== "completed" && (
                    <motion.button
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: columnIndex * 0.1 + 0.5 }}
                      className="
                        w-full py-3 border-2 border-dashed border-white/10
                        hover:border-white/20 rounded-xl
                        text-white/40 hover:text-white/60
                        transition-all text-sm
                        flex items-center justify-center gap-2
                      "
                    >
                      <Plus className="w-4 h-4" />
                      Add Event
                    </motion.button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
