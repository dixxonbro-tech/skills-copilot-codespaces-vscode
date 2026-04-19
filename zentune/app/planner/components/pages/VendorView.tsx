import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { Calendar, Clock, MapPin, CheckCircle, AlertCircle, Music, Loader2, XCircle } from "lucide-react";
import { projectId, publicAnonKey } from "../../../../utils/supabase/info";

interface VendorTask {
  id: string;
  title: string;
  time: string;
  phase: string;
  cue?: string;
  notes?: string;
  status: "upcoming" | "active" | "completed";
}

interface VendorData {
  vendorName: string;
  vendorRole: string;
  eventName: string;
  eventDate: string;
  eventVenue: string;
  contractStatus: "paid" | "pending" | "overdue";
  contractAmount: string;
  tasks: VendorTask[];
}

export function VendorView() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vendorData, setVendorData] = useState<VendorData | null>(null);

  useEffect(() => {
    const validateTokenAndLoadData = async () => {
      try {
        // Get token from URL
        const params = new URLSearchParams(window.location.search);
        const token = params.get("token");

        if (!token) {
          setError("No access token provided");
          setLoading(false);
          return;
        }

        // Validate token
        const validateResponse = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-f4dd0d41/validate-vendor-token/${token}`,
          {
            headers: {
              "Authorization": `Bearer ${publicAnonKey}`,
            },
          }
        );

        if (!validateResponse.ok) {
          const errorData = await validateResponse.json();
          setError(errorData.error || "Invalid or expired token");
          setLoading(false);
          return;
        }

        const { eventId, vendorId, vendorName, vendorRole } = await validateResponse.json();

        // Fetch vendor timeline data
        const timelineResponse = await fetch(
          `https://${projectId}.supabase.co/functions/v1/make-server-f4dd0d41/vendor-timeline/${eventId}/${vendorId}`,
          {
            headers: {
              "Authorization": `Bearer ${publicAnonKey}`,
            },
          }
        );

        if (!timelineResponse.ok) {
          setError("Failed to load timeline data");
          setLoading(false);
          return;
        }

        const { data } = await timelineResponse.json();

        // Use sample data if no tasks are returned
        const sampleTasks: VendorTask[] = [
    {
      id: "1",
      title: "Processional Music",
      time: "4:00 PM",
      phase: "Ceremony",
      cue: "Canon in D - Pachelbel",
      notes: "15-second delay before bride entrance",
      status: "upcoming"
    },
    {
      id: "2",
      title: "Cocktail Hour Background",
      time: "4:45 PM",
      phase: "Cocktail Hour",
      cue: "Jazz Playlist - Low Volume",
      status: "upcoming"
    },
    {
      id: "3",
      title: "Interactive Table Dismissal",
      time: "5:00 PM",
      phase: "Cocktail Hour",
      cue: "Upbeat Mix: Can't Stop the Feeling → Uptown Funk",
      notes: "High-tempo filler during venue transition",
      status: "upcoming"
    },
    {
      id: "4",
      title: "First Dance",
      time: "6:30 PM",
      phase: "Reception",
      cue: "Thinking Out Loud - Ed Sheeran",
      notes: "Spotlight ready, full volume",
      status: "active"
    },
    {
      id: "5",
      title: "Best Man Toast",
      time: "7:00 PM",
      phase: "Reception",
      cue: "Background music at 30% volume",
      status: "upcoming"
    }
        ];

        setVendorData({
          vendorName: data.vendorName || vendorName,
          vendorRole: data.vendorRole || vendorRole,
          eventName: data.eventName,
          eventDate: data.eventDate,
          eventVenue: data.eventVenue,
          contractStatus: data.contractStatus,
          contractAmount: data.contractAmount,
          tasks: data.tasks?.length > 0 ? data.tasks : sampleTasks
        });

      } catch (err: any) {
        console.error("Error loading vendor view:", err);
        setError("Failed to load vendor data");
      } finally {
        setLoading(false);
      }
    };

    validateTokenAndLoadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#121212] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[var(--emerald)] animate-spin mx-auto mb-4" />
          <p className="text-white">Loading your timeline...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#121212] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center"
        >
          <div className="w-16 h-16 bg-[var(--red)]/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircle className="w-10 h-10 text-[var(--red)]" />
          </div>
          <h2 className="text-2xl text-white mb-2">Access Denied</h2>
          <p className="text-[var(--foreground-secondary)] mb-6">{error}</p>
          <p className="text-sm text-white/60">
            Please contact your event coordinator for a valid access link.
          </p>
        </motion.div>
      </div>
    );
  }

  if (!vendorData) {
    return null;
  }

  const { vendorName, vendorRole, eventName, eventDate, eventVenue, contractStatus, contractAmount, tasks } = vendorData;

  const statusColors = {
    paid: { bg: "bg-[var(--emerald)]/20", text: "text-[var(--emerald)]", border: "border-[var(--emerald)]" },
    pending: { bg: "bg-yellow-500/20", text: "text-yellow-500", border: "border-yellow-500" },
    overdue: { bg: "bg-[var(--red)]/20", text: "text-[var(--red)]", border: "border-[var(--red)]" }
  };

  const statusColor = statusColors[contractStatus];

  return (
    <div className="min-h-screen bg-[#121212] pb-safe">
      {/* Mobile Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 bg-[#1E1E1E] border-b border-white/10 z-10 safe-top"
      >
        {/* Event Info */}
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h1 className="text-xl text-white font-medium mb-1">{eventName}</h1>
              <p className="text-sm text-[var(--foreground-secondary)]">{vendorRole}</p>
            </div>
            {/* Contract Status Badge */}
            <div className={`px-3 py-1.5 rounded-full text-xs font-medium border ${statusColor.bg} ${statusColor.text} ${statusColor.border}`}>
              {contractStatus === "paid" ? "Paid" : contractStatus === "pending" ? "Pending" : "Overdue"}
            </div>
          </div>

          {/* Event Details */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-[var(--foreground-secondary)]">
              <Calendar className="w-4 h-4" />
              <span>{eventDate}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-[var(--foreground-secondary)]">
              <MapPin className="w-4 h-4" />
              <span>{eventVenue}</span>
            </div>
          </div>
        </div>

        {/* Contract Amount (if pending/overdue) */}
        {contractStatus !== "paid" && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            className="px-4 pb-3 border-t border-white/10"
          >
            <div className="flex items-center justify-between mt-3 p-3 bg-[var(--red)]/10 rounded-lg border border-[var(--red)]/30">
              <span className="text-sm text-white">Outstanding Balance</span>
              <span className="text-lg text-[var(--red)] font-medium">{contractAmount}</span>
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* Timeline */}
      <div className="px-4 py-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <h2 className="text-lg text-white mb-1">Your Timeline</h2>
          <p className="text-sm text-[var(--foreground-secondary)]">
            {tasks.length} scheduled moments
          </p>
        </motion.div>

        {/* Task Cards */}
        <div className="space-y-3">
          {tasks.map((task, index) => (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + index * 0.05 }}
              className={`
                rounded-xl p-4 border-2 transition-all
                ${task.status === "active"
                  ? "bg-[var(--emerald)]/10 border-[var(--emerald)] shadow-lg shadow-emerald-500/20"
                  : task.status === "completed"
                  ? "bg-white/5 border-white/10 opacity-60"
                  : "bg-[#1E1E1E] border-white/10"
                }
              `}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-[var(--emerald)] font-medium tracking-wide uppercase">
                      {task.phase}
                    </span>
                    {task.status === "active" && (
                      <span className="px-2 py-0.5 bg-[var(--emerald)] text-white text-xs rounded-full">
                        NOW
                      </span>
                    )}
                  </div>
                  <h3 className="text-white font-medium">{task.title}</h3>
                </div>
                <div className="flex items-center gap-1.5 text-[var(--foreground-secondary)]">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm">{task.time}</span>
                </div>
              </div>

              {/* Cue */}
              {task.cue && (
                <div className="mb-3 p-3 bg-white/5 rounded-lg border border-white/10">
                  <div className="flex items-start gap-2">
                    <Music className="w-4 h-4 text-[var(--emerald)] mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-[var(--foreground-secondary)] mb-1">Cue</p>
                      <p className="text-sm text-white">{task.cue}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              {task.notes && (
                <div className="flex items-start gap-2 p-3 bg-[var(--emerald)]/5 rounded-lg border border-[var(--emerald)]/20">
                  <AlertCircle className="w-4 h-4 text-[var(--emerald)] mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-[var(--emerald)]">{task.notes}</p>
                </div>
              )}

              {/* Completion Indicator */}
              {task.status === "completed" && (
                <div className="flex items-center gap-2 mt-3 text-white/60">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-xs">Completed</span>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Support Footer */}
      <div className="px-4 pb-6">
        <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center">
          <p className="text-sm text-[var(--foreground-secondary)] mb-2">
            Questions about your timeline?
          </p>
          <a
            href="mailto:support@eventos.com"
            className="text-sm text-[var(--emerald)] hover:underline"
          >
            Contact Your Coordinator
          </a>
        </div>
      </div>
    </div>
  );
}
