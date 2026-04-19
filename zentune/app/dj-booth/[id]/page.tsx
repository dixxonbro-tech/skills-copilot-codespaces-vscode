'use client';

import { motion } from "framer-motion";
import { useState, useEffect, use } from "react";
import { Music, Clock, Radio, Headphones, Volume2, AlertTriangle, MessageSquare, ChevronDown, ArrowLeft, Sparkles } from "lucide-react";
import Link from 'next/link';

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

export default function DJBoothPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const eventId = resolvedParams.id;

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
    <div className="h-screen bg-[#0A0A0A] flex flex-col overflow-hidden text-white">
      {/* Performance Header */}
      <div className="border-b border-white/10 bg-[#111] px-6 py-3 flex items-center justify-between shadow-2xl z-10">
        <div className="flex items-center gap-6">
          <Link href={`/dashboard/events/${eventId}`} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-zinc-400">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          
          <div className="h-8 w-[1px] bg-white/10" />

          <div className="flex items-center gap-2">
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [1, 0.7, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-emerald-500"
            />
            <span className="text-sm text-zinc-500">Sync:</span>
            <span className="text-sm font-bold tracking-tight">SERATO LIVE</span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/5 rounded-md">
            <Volume2 className="w-4 h-4 text-zinc-500" />
            <span className="text-xs text-zinc-300">Pioneer PA-1</span>
          </div>
        </div>

        <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center">
          <div className="text-2xl font-black font-mono tracking-tighter text-white">
            {currentTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: false })}
          </div>
          <div className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-bold">Performance Clock</div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-black/40 rounded-full p-1 border border-white/5">
            <button
              onClick={() => setIsLiveMode(false)}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest transition-all ${
                !isLiveMode ? "bg-white/10 text-white" : "text-zinc-600 hover:text-zinc-400"
              }`}
            >
              TEST
            </button>
            <button
              onClick={() => setIsLiveMode(true)}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest transition-all ${
                isLiveMode ? "bg-red-600 text-white shadow-lg shadow-red-600/40" : "text-zinc-600 hover:text-zinc-400"
              }`}
            >
              LIVE
            </button>
          </div>
        </div>
      </div>

      {/* Performance Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Performance Timeline (65%) */}
        <div className="w-[65%] border-r border-white/10 flex flex-col bg-[#0A0A0A]">
          <div className="px-8 py-6 flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-[0.3em] text-zinc-500 flex items-center gap-3">
              <Music className="w-4 h-4" />
              Main Program
            </h2>
            <div className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-zinc-400 border border-white/5">
              4 CUES REMAINING
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar px-8 pb-8 space-y-6">
            {timeline.map((moment, index) => {
              const isCurrent = index === 0;
              const isNext = index === 1;

              return (
                <motion.div
                  key={moment.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`relative group rounded-2xl overflow-hidden transition-all duration-500 ${
                    isCurrent 
                      ? "bg-[#111] border-l-4 border-l-emerald-500 shadow-2xl scale-[1.02] ring-1 ring-white/10" 
                      : isNext 
                        ? "bg-[#0F0F0F] border border-white/10" 
                        : "bg-transparent border border-white/5 opacity-40 hover:opacity-100"
                  }`}
                >
                  <div className="p-6">
                    {isCurrent && (
                      <div className="flex items-center gap-2 mb-4">
                        <div className="flex gap-1">
                          {[1, 2, 3].map(i => (
                            <motion.div
                              key={i}
                              animate={{ height: [8, 16, 8] }}
                              transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                              className="w-1 bg-emerald-500 rounded-full"
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Live Execution</span>
                      </div>
                    )}

                    <div className="flex justify-between items-start mb-2">
                      <h3 className={`font-black tracking-tight ${isCurrent ? "text-3xl" : "text-xl"} text-white`}>
                        {moment.title}
                      </h3>
                      <div className="flex flex-col items-end">
                        <span className="text-sm font-mono text-zinc-500">{moment.time}</span>
                        {isNext && (
                          <span className="text-xl font-black font-mono text-white mt-1">
                            -{formatCountdown(timeUntilNext)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 py-3 px-4 bg-white/5 rounded-xl border border-white/5 mb-4">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isCurrent ? "bg-emerald-500/20" : "bg-white/5"}`}>
                        <Music className={`w-4 h-4 ${isCurrent ? "text-emerald-500" : "text-zinc-500"}`} />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-zinc-500 uppercase font-bold tracking-tighter">CUE / TRACK</p>
                        <p className={`font-bold ${isCurrent ? "text-white" : "text-zinc-300"}`}>{moment.cue}</p>
                      </div>
                    </div>

                    {moment.notes && (
                      <div className="flex items-start gap-3 p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                        <AlertTriangle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <p className="text-sm text-zinc-300 leading-relaxed font-medium italic">{moment.notes}</p>
                      </div>
                    )}

                    {isCurrent && (
                      <div className="mt-6">
                        <div className="flex justify-between text-[10px] font-black text-zinc-600 mb-2 uppercase tracking-widest">
                          <span>Progress</span>
                          <span>{Math.floor(trackProgress)}%</span>
                        </div>
                        <div className="h-1.5 bg-black rounded-full overflow-hidden border border-white/5">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${trackProgress}%` }}
                            className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Right: Comms & Controls (35%) */}
        <div className="w-[35%] flex flex-col bg-[#050505]">
          {/* Messages */}
          <div className="flex-1 flex flex-col">
            <div className="p-6 border-b border-white/5">
              <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-500 flex items-center gap-3">
                <MessageSquare className="w-4 h-4" />
                Team Channel
              </h2>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-[#111] border border-white/5 rounded-2xl p-4 shadow-xl"
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">{msg.sender}</span>
                    <span className="text-[10px] font-mono text-zinc-600">{msg.timestamp}</span>
                  </div>
                  <p className="text-sm text-zinc-300 leading-relaxed font-medium">{msg.message}</p>
                </motion.div>
              ))}
            </div>

            <div className="p-6">
              <div className="relative">
                <input
                  type="text"
                  placeholder="COMMAND..."
                  className="w-full bg-[#111] border border-white/10 rounded-xl px-6 py-4 text-sm font-bold placeholder:text-zinc-700 focus:outline-none focus:border-emerald-500/50 transition-all shadow-inner"
                />
                <button className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors">
                  <ChevronDown className="w-4 h-4 text-zinc-500" />
                </button>
              </div>
            </div>
          </div>

          {/* AI Emergency Action */}
          <div className="p-6 bg-[#080808] border-t border-white/10">
            <button
              onClick={handleTriggerAI}
              className="group relative w-full h-16 bg-white text-black font-black uppercase tracking-widest rounded-xl overflow-hidden shadow-[0_0_30px_rgba(255,255,255,0.1)] hover:shadow-[0_0_50px_rgba(255,255,255,0.2)] transition-all active:scale-[0.98]"
            >
              <div className="absolute inset-0 bg-emerald-500 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
              <div className="relative flex items-center justify-center gap-3 group-hover:text-white transition-colors duration-500">
                <Sparkles className="w-5 h-5" />
                Trigger AI Mix Assist
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
