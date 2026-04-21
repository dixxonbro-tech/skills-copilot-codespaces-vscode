'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { 
  Music, 
  Settings, 
  Mic2, 
  Volume2, 
  MessageSquare, 
  Users, 
  Play, 
  SkipForward, 
  Headphones, 
  Activity,
  CheckCircle2,
  Clock,
  QrCode,
  FileText,
  ChevronRight,
  ChevronDown,
  AlertCircle
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useAppStore } from '@/lib/store';
import Link from 'next/link';

// --- Types ---
interface Song {
  title: string;
  artist: string;
  bpm: number;
  timeRemaining?: string;
  type: 'current' | 'next';
}

interface Message {
  id: string;
  from: 'Coordinator' | 'System';
  text: string;
  timestamp: string;
}

interface SongRequest {
  id: string;
  song: string;
  artist: string;
  guest: string;
}

// --- Mock Data ---
const MOCK_QUEUE: Song[] = [
  { title: "Levels", artist: "Avicii", bpm: 126, timeRemaining: "02:45", type: 'current' },
  { title: "One More Time", artist: "Daft Punk", bpm: 123, type: 'next' },
  { title: "Titanium", artist: "David Guetta", bpm: 126, type: 'next' },
  { title: "Don't You Worry Child", artist: "Swedish House Mafia", bpm: 129, type: 'next' },
];

const QUICK_REPLIES = ["Roger that", "Music started", "Mic hot", "Crowd is ready", "Wait 5 mins"];

export default function DJBoothPage() {
  const { activeEventId, addToast } = useAppStore();
  const [isTestMode, setIsTestMode] = useState(false);
  const [softwareDetected, setSoftwareDetected] = useState("Serato DJ Pro");
  const [ioStatus, setIoStatus] = useState("AudioBox USB 96 (Input 1/2)");
  const [requestsEnabled, setRequestsEnabled] = useState(true);
  const [isRequestsExpanded, setIsRequestsExpanded] = useState(false);
  const [showSpeechCard, setShowSpeechCard] = useState(false);
  const [speechText, setSpeechText] = useState("Welcome everyone to the Miller Wedding! We are about to start the Grand Entrance in 2 minutes. Please find your seats.");
  const speechRef = useRef<HTMLDivElement>(null);

  // Auto-scroll logic for Speech Card
  useEffect(() => {
    if (showSpeechCard && speechRef.current) {
      const scrollElement = speechRef.current;
      let scrollPos = 0;
      const speed = 1.15;
      
      const interval = setInterval(() => {
        scrollPos += speed;
        if (scrollElement) {
          scrollElement.scrollTop = scrollPos;
        }
      }, 50);
      return () => clearInterval(interval);
    }
  }, [showSpeechCard]);

  if (!activeEventId) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center space-y-6">
        <div className="w-24 h-24 bg-indigo-500/10 rounded-full flex items-center justify-center animate-pulse">
          <Music className="w-12 h-12 text-indigo-500" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-white">No Active Event Detected</h2>
          <p className="text-zinc-500 max-w-sm">
            To use the DJ Booth, you must first initialize an event from your dashboard or select an upcoming event from the hub.
          </p>
        </div>
        <Link 
          href="/dashboard"
          className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all shadow-xl shadow-indigo-500/25"
        >
          Go to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col gap-4 overflow-hidden">
      {/* HEADER: Software & I/O Status */}
      <div className="flex items-center justify-between p-4 bg-zinc-900/50 border border-white/10 rounded-2xl backdrop-blur-md">
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">DJ Software</span>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
              <span className="text-white font-semibold">{softwareDetected}</span>
            </div>
          </div>
          <div className="h-8 w-[1px] bg-white/10" />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Input/Output</span>
            <div className="flex items-center gap-2 group cursor-pointer">
              <Volume2 className="w-4 h-4 text-indigo-400" />
              <span className="text-zinc-300 text-sm group-hover:text-white transition-colors">{ioStatus}</span>
              <Settings className="w-3 h-3 text-zinc-600 group-hover:rotate-90 transition-transform" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => addToast('DJ Booth synced with Robinson-Jones Timeline', 'success')}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-indigo-500/20"
          >
            <Activity className="w-3.5 h-3.5" />
            SYNC WITH TIMELINE
          </button>
          <div className="h-8 w-[1px] bg-white/10" />
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Sound Check</span>
            <button 
              onClick={() => setIsTestMode(!isTestMode)}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                isTestMode 
                  ? 'bg-amber-500/20 text-amber-500 border border-amber-500/50' 
                  : 'bg-white/5 text-zinc-400 border border-white/10 hover:bg-white/10'
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              {isTestMode ? 'TEST MODE ACTIVE' : 'TEST MODE OFF'}
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex gap-4 min-h-0">
        {/* MAIN DISPLAY: Current & Upcoming Cues */}
        <div className="flex-1 flex flex-col gap-4">
          <div className="flex-1 p-6 bg-zinc-900/50 border border-white/10 rounded-3xl relative overflow-hidden flex flex-col justify-center">
            {/* Background Visualizer Effect */}
            <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
               <div className="w-full h-full flex items-end gap-1 px-10">
                 {[...Array(40)].map((_, i) => (
                   <motion.div 
                     key={i}
                     animate={{ height: [40, 100, 60, 120, 30][i % 5] }}
                     transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.05 }}
                     className="flex-1 bg-indigo-500 rounded-t-full"
                   />
                 ))}
               </div>
            </div>

            <div className="relative z-10 space-y-8">
              <div className="space-y-1">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                  <Activity className="w-3 h-3" /> Now Playing
                </span>
                <h2 className="text-6xl font-black text-white tracking-tighter">{MOCK_QUEUE[0].title}</h2>
                <p className="text-2xl text-zinc-400 font-medium">{MOCK_QUEUE[0].artist}</p>
              </div>

              <div className="flex items-center gap-12">
                <div className="flex flex-col">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">BPM</span>
                  <span className="text-3xl font-bold text-white">{MOCK_QUEUE[0].bpm}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Time Remaining</span>
                  <span className="text-3xl font-bold text-indigo-400 tabular-nums">{MOCK_QUEUE[0].timeRemaining}</span>
                </div>
              </div>
            </div>
          </div>

          {/* NEXT QUEUE (Timeline) */}
          <div className="p-4 bg-zinc-900/30 border border-white/5 rounded-2xl">
            <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest mb-4 block">Coming Up Next</span>
            <div className="flex gap-4">
              {MOCK_QUEUE.slice(1).map((song, i) => (
                <div key={i} className="flex-1 p-3 bg-white/5 border border-white/10 rounded-xl flex flex-col gap-1">
                   <span className="text-xs font-bold text-white truncate">{song.title}</span>
                   <span className="text-[10px] text-zinc-500 truncate">{song.artist}</span>
                   <div className="mt-2 flex items-center justify-between text-[9px] text-zinc-600 font-bold">
                     <span>{song.bpm} BPM</span>
                     <span>T+{ (i+1) * 3 } MIN</span>
                   </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SIDEBAR: Coordinator Chat & Guest Requests */}
        <div className="w-80 flex flex-col gap-4">
          {/* Coordinator Chat */}
          <div className="h-1/2 p-4 bg-zinc-900/50 border border-white/10 rounded-2xl flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest flex items-center gap-2">
                <MessageSquare className="w-3 h-3 text-indigo-400" /> Coordinator Comm
              </span>
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            
            <div className="flex-1 space-y-4 overflow-y-auto mb-4 pr-2">
              <div className="bg-indigo-500/10 border border-indigo-500/20 p-3 rounded-xl rounded-tl-none">
                <p className="text-xs text-white">Miller: "The bride is ready for the bouquet toss. Give me a 30s warning."</p>
                <span className="text-[9px] text-indigo-400 mt-1 block">14:15 • Coordinator</span>
              </div>
              <div className="bg-white/5 border border-white/10 p-3 rounded-xl rounded-tr-none ml-6">
                <p className="text-xs text-zinc-300">"Roger that, Levels is winding down. I'll cue the transition."</p>
                <span className="text-[9px] text-zinc-500 mt-1 block">14:16 • You</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {QUICK_REPLIES.map(reply => (
                <button key={reply} className="text-[10px] py-1.5 px-2 bg-white/5 border border-white/10 rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white transition-all text-left">
                  {reply}
                </button>
              ))}
            </div>
          </div>

          {/* Guest Requests */}
          <div className={`p-4 bg-zinc-900/50 border border-white/10 rounded-2xl transition-all duration-300 flex flex-col ${isRequestsExpanded ? 'flex-1' : 'h-32'}`}>
            <div className="flex items-center justify-between mb-4">
              <button 
                onClick={() => setIsRequestsExpanded(!isRequestsExpanded)}
                className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest flex items-center gap-2 hover:text-white"
              >
                <Users className="w-3 h-3 text-pink-400" /> Guest Requests 
                {isRequestsExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
              <div className="flex items-center gap-2 scale-75 origin-right">
                 <span className="text-[10px] text-zinc-500 font-bold uppercase">{requestsEnabled ? 'ON' : 'OFF'}</span>
                 <button 
                  onClick={() => setRequestsEnabled(!requestsEnabled)}
                  className={`w-8 h-4 rounded-full relative transition-colors ${requestsEnabled ? 'bg-pink-500' : 'bg-zinc-700'}`}
                 >
                   <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${requestsEnabled ? 'right-0.5' : 'left-0.5'}`} />
                 </button>
              </div>
            </div>

            {isRequestsExpanded ? (
              <div className="flex-1 space-y-3 overflow-y-auto pr-2">
                {[
                  { song: "Don't Stop Believin'", artist: "Journey", guest: "Table 4" },
                  { song: "Despacito", artist: "Luis Fonsi", guest: "Jessie" },
                  { song: "Dancing Queen", artist: "ABBA", guest: "Sarah" }
                ].map((req, i) => (
                  <div key={i} className="p-3 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between group">
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold text-white truncate">{req.song}</span>
                      <span className="text-[10px] text-zinc-500 truncate">{req.artist}</span>
                    </div>
                    <button className="opacity-0 group-hover:opacity-100 p-1.5 bg-indigo-500 rounded-lg text-white transition-all scale-75">
                      <Play className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center border-2 border-dashed border-white/5 rounded-xl">
                 <p className="text-[10px] text-zinc-600 font-bold">3 Pending Requests</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM BAR: Speech Card & Control */}
      <div className="h-32 flex gap-4">
        <div className="flex-1 bg-zinc-950 border border-white/10 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-2 bg-zinc-900 border-b border-white/10 flex items-center justify-between">
            <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest flex items-center gap-2">
              <FileText className="w-3 h-3 text-emerald-400" /> Speech Card / Script
            </span>
            <div className="flex items-center gap-4">
               <span className="text-[10px] text-zinc-600">Speed: 1.15x</span>
               <button 
                onClick={() => setShowSpeechCard(!showSpeechCard)}
                className={`px-3 py-1 rounded-full text-[10px] font-bold ${showSpeechCard ? 'bg-emerald-500 text-black' : 'bg-white/10 text-zinc-400'}`}
               >
                 {showSpeechCard ? 'STOP AUTO-SCROLL' : 'START AUTO-SCROLL'}
               </button>
            </div>
          </div>
          <div 
            ref={speechRef}
            className="flex-1 p-4 overflow-y-auto scroll-smooth no-scrollbar"
          >
            <p className="text-xl font-medium text-zinc-300 leading-relaxed text-center italic">
              {speechText}
            </p>
          </div>
        </div>

        <div className="w-80 p-4 bg-indigo-600 rounded-2xl flex flex-col justify-center gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-indigo-200 uppercase tracking-tighter italic">Live Monitor</span>
            <Activity className="w-4 h-4 text-white" />
          </div>
          <div className="h-8 w-full bg-black/20 rounded flex items-center px-4 overflow-hidden">
             <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                <motion.div 
                  animate={{ width: ["10%", "90%", "40%", "75%", "20%"] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="h-full bg-white" 
                />
             </div>
          </div>
          <p className="text-[10px] text-indigo-100 font-medium">Headphone Output: L/R Balanced</p>
        </div>
      </div>
    </div>
  );
}
