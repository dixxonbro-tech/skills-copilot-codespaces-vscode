import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Music, Clock, Radio, Headphones, Volume2, AlertTriangle, MessageSquare, ChevronDown } from "lucide-react";

interface TrackMoment {
  id: string;
  title: string;
  cue: string;
  time: string;
  duration: number;
  notes?: string;
}

interface ChatMessage {
  id: string;
  sender: string;
  message: string;
  timestamp: string;
}

export function DJPerformanceView() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [timeUntilNext, setTimeUntilNext] = useState(180); // seconds
  const [isLiveMode, setIsLiveMode] = useState(true);
  const [trackProgress, setTrackProgress] = useState(45); // percentage

  // Sample timeline data
  const timeline: TrackMoment[] = [
    {
      id: "1",
      title: "First Dance",
      cue: "Thinking Out Loud - Ed Sheeran",
      time: "6:30 PM",
      duration: 240,
      notes: "Spotlight ready, full volume"
    },
    {
      id: "2",
      title: "Best Man Toast",
      cue: "Background at 30% volume",
      time: "7:00 PM",
      duration: 300,
      notes: "Soft jazz playlist"
    },
    {
      id: "3",
      title: "Cake Cutting",
      cue: "Sweet Caroline - Neil Diamond",
      time: "7:35 PM",
      duration: 180
    },
    {
      id: "4",
      title: "Open Dance Floor",
      cue: "High-energy mix playlist",
      time: "8:00 PM",
      duration: 3600
    }
  ];

  const [messages] = useState<ChatMessage[]>([
    {
      id: "1",
      sender: "Sarah Chen",
      message: "Running 5 mins behind, extend the current mix.",
      timestamp: "6:28 PM"
    },
    {
      id: "2",
      sender: "Sarah Chen",
      message: "Parents are seated. Ready for first dance in 2 min.",
      timestamp: "6:29 PM"
    }
  ]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      setTimeUntilNext((prev) => Math.max(0, prev - 1));
      setTrackProgress((prev) => Math.min(100, prev + 0.2));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleTriggerAI = () => {
    alert("Zyntune AI activated! Generating transition strategy...");
  };

  return (
    <div className="h-screen bg-[#121212] flex flex-col overflow-hidden">
      {/* Hardware/Software Header */}
      <div className="border-b border-white/10 bg-[#1E1E1E] px-6 py-3">
        <div className="flex items-center justify-between">
          {/* Left: System Sync */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <motion.div
                animate={{ scale: [1, 1.2, 1], opacity: [1, 0.7, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="w-2 h-2 rounded-full bg-[var(--emerald)]"
              />
              <span className="text-sm text-white/70">Linked:</span>
              <span className="text-sm text-white font-medium">Serato DJ Pro</span>
            </div>

            {/* Audio Routing */}
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-white/50" />
              <select className="bg-transparent text-sm text-white/70 border border-white/10 rounded px-2 py-1 focus:outline-none focus:border-[var(--emerald)]/50">
                <option>Output: Pioneer PA System</option>
                <option>Output: Backup System</option>
              </select>
            </div>
          </div>

          {/* Center: Current Time */}
          <div className="text-xl text-white font-bold font-mono">
            {currentTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}
          </div>

          {/* Right: Broadcast Toggle */}
          <div className="flex items-center gap-3 bg-[#121212] rounded-full p-1 border border-white/10">
            <button
              onClick={() => setIsLiveMode(false)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                !isLiveMode
                  ? "bg-white/20 text-white"
                  : "text-white/40 hover:text-white/60"
              }`}
            >
              <Headphones className="w-4 h-4" />
              TEST (Headphones)
            </button>
            <button
              onClick={() => setIsLiveMode(true)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                isLiveMode
                  ? "bg-[var(--red)] text-white shadow-lg shadow-red-500/40"
                  : "text-white/40 hover:text-white/60"
              }`}
            >
              <Radio className="w-4 h-4" />
              LIVE (Main Audio)
            </button>
          </div>
        </div>
      </div>

      {/* Main Split-Screen Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel: Event Timeline & Cues (60%) */}
        <div className="w-[60%] border-r border-white/10 flex flex-col">
          <div className="px-6 py-4 border-b border-white/10 bg-[#1E1E1E]/50">
            <h2 className="text-lg text-white font-semibold flex items-center gap-2">
              <Music className="w-5 h-5 text-[var(--emerald)]" />
              Event Timeline
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-4">
            {timeline.map((moment, index) => {
              const isCurrent = index === 0;
              const isNext = index === 1;

              return (
                <motion.div
                  key={moment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`rounded-xl p-4 transition-all ${
                    isCurrent
                      ? "bg-[#1E1E1E] border-2 border-[var(--emerald)] shadow-xl shadow-emerald-500/20"
                      : isNext
                      ? "bg-[#1E1E1E] border border-white/20"
                      : "bg-[#1E1E1E]/50 border border-white/10"
                  }`}
                >
                  {isCurrent && (
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-2 h-2 bg-[var(--emerald)] rounded-full animate-pulse" />
                      <span className="text-xs text-[var(--emerald)] uppercase font-bold tracking-wider">
                        Now Playing
                      </span>
                    </div>
                  )}

                  {isNext && (
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs text-white/50 uppercase font-bold tracking-wider">
                        Up Next
                      </span>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-white/50" />
                        <span className="text-lg text-white font-mono font-bold">
                          {formatCountdown(timeUntilNext)}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start justify-between mb-2">
                    <h3 className={`font-bold ${isCurrent ? "text-xl" : "text-lg"} text-white`}>
                      {moment.title}
                    </h3>
                    <span className={`${isCurrent ? "text-base" : "text-sm"} text-white/60 font-medium`}>
                      {moment.time}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <Music className={`${isCurrent ? "w-5 h-5" : "w-4 h-4"} text-[var(--emerald)]`} />
                    <p className={`${isCurrent ? "text-base" : "text-sm"} text-white/80`}>
                      {moment.cue}
                    </p>
                  </div>

                  {moment.notes && (
                    <div className={`p-3 rounded-lg bg-[var(--emerald)]/10 border border-[var(--emerald)]/20`}>
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-[var(--emerald)] mt-0.5" />
                        <p className="text-sm text-white/90">{moment.notes}</p>
                      </div>
                    </div>
                  )}

                  {isCurrent && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs text-white/50 mb-1">
                        <span>Progress</span>
                        <span>{Math.floor(trackProgress)}%</span>
                      </div>
                      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-[var(--emerald)]"
                          initial={{ width: 0 }}
                          animate={{ width: `${trackProgress}%` }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Right Panel: Coordination & Control (40%) */}
        <div className="w-[40%] flex flex-col">
          {/* Coordinator Comms */}
          <div className="flex-1 flex flex-col border-b border-white/10">
            <div className="px-6 py-4 border-b border-white/10 bg-[#1E1E1E]/50">
              <h2 className="text-lg text-white font-semibold flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[var(--emerald)]" />
                Coordinator Comms
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-4">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-[#1E1E1E] border border-white/10 rounded-lg p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-[var(--emerald)] font-semibold">
                      {msg.sender}
                    </span>
                    <span className="text-xs text-white/40">{msg.timestamp}</span>
                  </div>
                  <p className="text-base text-white/90">{msg.message}</p>
                </motion.div>
              ))}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-white/10 bg-[#1E1E1E]/50">
              <input
                type="text"
                placeholder="Reply to coordinator..."
                className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[var(--emerald)]/50 focus:ring-2 focus:ring-[var(--emerald)]/20"
              />
            </div>
          </div>

          {/* Emergency Controls */}
          <div className="p-6 bg-[#1E1E1E]/30">
            <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Emergency Controls</p>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleTriggerAI}
              className="w-full h-12 bg-[var(--emerald)] hover:bg-[#0d9668] text-white font-semibold rounded-lg shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center gap-2 text-base"
            >
              <AlertTriangle className="w-5 h-5" />
              Trigger AI Distraction / Transition
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
}
