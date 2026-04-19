'use client';

import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Calendar, Clock, MapPin, CheckCircle, AlertCircle, Music, XCircle, Loader2 } from "lucide-react";

interface VendorTask {
  id: string;
  title: string;
  time: string;
  phase: string;
  cue?: string;
  notes?: string;
  status: "upcoming" | "active" | "completed";
}

export default function VendorView() {
  const [loading, setLoading] = useState(true);
  const [vendorData, setVendorData] = useState<any>(null);

  useEffect(() => {
    // Simulate loading data via Magic Link
    const loadVendorData = () => {
      setTimeout(() => {
        setVendorData({
          vendorName: "DJ Elite Pro",
          vendorRole: "DJ / Emcee",
          eventName: "The Miller Wedding",
          eventDate: "Saturday, Oct 14",
          eventVenue: "Rosewood Manor Estate",
          contractStatus: "pending",
          contractAmount: "$1,500.00",
          tasks: [
            {
              id: "1",
              title: "Processional Music",
              time: "4:00 PM",
              phase: "Ceremony",
              cue: "Canon in D - Pachelbel",
              notes: "15-second delay before bride entrance",
              status: "completed"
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
          ]
        });
        setLoading(false);
      }, 800);
    };

    loadVendorData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-zen-bg flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-zen-emerald animate-spin mx-auto mb-4" />
          <p className="text-white">Authenticating Magic Link...</p>
        </div>
      </div>
    );
  }

  const { vendorName, vendorRole, eventName, eventDate, eventVenue, contractStatus, contractAmount, tasks } = vendorData;

  const statusColors = {
    paid: { bg: "bg-zen-emerald/20", text: "text-zen-emerald", border: "border-zen-emerald" },
    pending: { bg: "bg-yellow-500/20", text: "text-yellow-500", border: "border-yellow-500" },
    overdue: { bg: "bg-zen-alert/20", text: "text-zen-alert", border: "border-zen-alert" }
  } as const;

  const statusColor = statusColors[contractStatus as keyof typeof statusColors];

  return (
    <div className="min-h-screen bg-zen-bg pb-20">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 bg-zen-card border-b border-white/10 z-10"
      >
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h1 className="text-xl text-white font-medium mb-1">{eventName}</h1>
              <p className="text-sm text-zen-muted">{vendorRole} • {vendorName}</p>
            </div>
            <div className={`px-3 py-1.5 rounded-full text-xs font-medium border ${statusColor.bg} ${statusColor.text} ${statusColor.border}`}>
              {contractStatus === "paid" ? "Paid" : contractStatus === "pending" ? "Pending Payment" : "Overdue"}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-zen-muted">
              <Calendar className="w-4 h-4" />
              <span>{eventDate}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-zen-muted">
              <MapPin className="w-4 h-4" />
              <span>{eventVenue}</span>
            </div>
          </div>
        </div>

        {contractStatus !== "paid" && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            className="px-4 pb-3 border-t border-white/10"
          >
            <div className="flex items-center justify-between mt-3 p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
              <span className="text-sm text-white">Outstanding Balance</span>
              <span className="text-lg text-yellow-500 font-medium">{contractAmount}</span>
            </div>
          </motion.div>
        )}
      </motion.div>

      <div className="px-4 py-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <h2 className="text-lg text-white mb-1">Your Timeline Responsibilities</h2>
          <p className="text-sm text-zen-muted">
            {tasks.length} scheduled moments
          </p>
        </motion.div>

        <div className="space-y-3">
          {tasks.map((task: VendorTask, index: number) => (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + index * 0.05 }}
              className={`
                rounded-xl p-4 border-2 transition-all
                ${task.status === "active"
                  ? "bg-zen-emerald/10 border-zen-emerald shadow-lg shadow-emerald-500/20"
                  : task.status === "completed"
                  ? "bg-white/5 border-white/10 opacity-60"
                  : "bg-zen-card border-white/10"
                }
              `}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-zen-emerald font-medium tracking-wide uppercase">
                      {task.phase}
                    </span>
                    {task.status === "active" && (
                      <span className="px-2 py-0.5 bg-zen-emerald text-white text-xs rounded-full">
                        NOW
                      </span>
                    )}
                  </div>
                  <h3 className="text-white font-medium">{task.title}</h3>
                </div>
                <div className="flex items-center gap-1.5 text-zen-muted">
                  <Clock className="w-4 h-4" />
                  <span className="text-sm">{task.time}</span>
                </div>
              </div>

              {task.cue && (
                <div className="mb-3 p-3 bg-white/5 rounded-lg border border-white/10">
                  <div className="flex items-start gap-2">
                    <Music className="w-4 h-4 text-zen-emerald mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs text-zen-muted mb-1">Cue</p>
                      <p className="text-sm text-white">{task.cue}</p>
                    </div>
                  </div>
                </div>
              )}

              {task.notes && (
                <div className="flex items-start gap-2 p-3 bg-zen-emerald/5 rounded-lg border border-zen-emerald/20">
                  <AlertCircle className="w-4 h-4 text-zen-emerald mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-zen-emerald">{task.notes}</p>
                </div>
              )}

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

      <div className="px-4 pb-6">
        <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center">
          <p className="text-sm text-zen-muted mb-2">
            Questions about your timeline?
          </p>
          <a
            href="mailto:support@zyntune.com"
            className="text-sm text-zen-emerald hover:underline"
          >
            Contact Event Coordinator
          </a>
        </div>
      </div>
    </div>
  );
}
