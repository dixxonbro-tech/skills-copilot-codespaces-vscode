'use client';

import { motion } from 'framer-motion';
import { Music, Mic, Zap, Clock } from 'lucide-react';
import { useState, useEffect } from 'react';

type CueType = 'Audio' | 'Lighting' | 'Speech' | 'Transition';

interface Cue {
  id: string;
  time: string;
  title: string;
  details: string;
  type: CueType;
  completed: boolean;
  active?: boolean;
}

const mockCues: Cue[] = [
  { id: '1', time: '18:00', title: 'Grand Entrance', details: 'Track: "Marry You" - Bruno Mars. Lights: Strobe preset 2.', type: 'Audio', completed: true },
  { id: '2', time: '18:15', title: 'First Dance', details: 'Track: "Perfect" - Ed Sheeran. Lights: Spotlights, dim ambient.', type: 'Audio', completed: false, active: true },
  { id: '3', time: '18:25', title: 'Welcome Speech', details: 'Father of the Bride. Mic 1 Live.', type: 'Speech', completed: false },
  { id: '4', time: '19:00', title: 'Dinner Service', details: 'Tracklist: "Dinner Jazz Vol 1". Volume 40%.', type: 'Transition', completed: false },
  { id: '5', time: '20:30', title: 'Party Mode', details: 'Track: "Uptown Funk". Lights: Full sequence A.', type: 'Lighting', completed: false },
];

const getTypeIcon = (type: CueType) => {
  switch (type) {
    case 'Audio': return <Music className="w-5 h-5" />;
    case 'Speech': return <Mic className="w-5 h-5" />;
    case 'Lighting': return <Zap className="w-5 h-5" />;
    case 'Transition': return <Clock className="w-5 h-5" />;
  }
};

const getTypeColor = (type: CueType, active: boolean) => {
  if (active) return 'text-indigo-400 border-indigo-500/50 bg-indigo-500/10';
  switch (type) {
    case 'Audio': return 'text-blue-400 border-blue-500/20 bg-blue-500/5';
    case 'Speech': return 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5';
    case 'Lighting': return 'text-amber-400 border-amber-500/20 bg-amber-500/5';
    case 'Transition': return 'text-zinc-400 border-zinc-500/20 bg-zinc-500/5';
  }
};

export default function LiveTimeline() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden border-r border-white/10">
      {/* Live Header */}
      <div className="p-6 border-b border-white/10 flex items-center justify-between bg-black/50 backdrop-blur-md sticky top-0 z-10">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Live Timeline</h2>
          <p className="text-sm text-zinc-500">Auto-syncs with Event Coordinator</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-white tracking-tighter tabular-nums">
            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
        </div>
      </div>

      {/* Scrolling Cues List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 relative hide-scrollbar">
        {/* Playhead Line */}
        <div className="absolute top-32 left-6 right-6 h-px bg-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.5)] z-0 pointer-events-none" />
        
        {mockCues.map((cue, idx) => (
          <motion.div 
            key={cue.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            className={`relative z-10 p-5 rounded-2xl border transition-all ${
              cue.completed 
                ? 'opacity-40 border-white/5 bg-white/5 grayscale' 
                : cue.active
                  ? 'border-indigo-500 bg-indigo-500/10 shadow-[0_0_30px_rgba(99,102,241,0.15)] scale-[1.02]'
                  : 'border-white/10 bg-black hover:border-white/20'
            }`}
          >
            <div className="flex gap-4">
              <div className="flex flex-col items-center">
                <span className={`text-xl font-bold tabular-nums ${cue.active ? 'text-indigo-400' : 'text-zinc-300'}`}>
                  {cue.time}
                </span>
                {cue.active && (
                  <span className="mt-2 text-[10px] uppercase tracking-widest font-bold text-red-500 animate-pulse">Live</span>
                )}
              </div>
              
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${getTypeColor(cue.type, cue.active || false)}`}>
                {getTypeIcon(cue.type)}
              </div>

              <div className="flex-1">
                <h3 className={`text-lg font-bold ${cue.active ? 'text-white' : 'text-zinc-200'}`}>
                  {cue.title}
                </h3>
                <p className="text-zinc-400 mt-1">{cue.details}</p>
              </div>

              {cue.active && (
                <div className="flex items-center">
                  <button className="h-12 px-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold tracking-wide transition-colors">
                    Mark Done
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
