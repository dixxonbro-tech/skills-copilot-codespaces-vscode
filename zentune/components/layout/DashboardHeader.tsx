'use client';

import { Sparkles, Calendar as CalendarIcon, ChevronDown, UserCircle2 } from 'lucide-react';
import { useMastermind, UserRole } from '@/context/MastermindContext';

export default function DashboardHeader() {
  const { role, setRole, activeEvent, setActiveEvent } = useMastermind();

  // Mock events for the selector
  const activeEvents = [
    { id: '1', name: 'Smith-Johnson Wedding', date: 'Oct 15, 2026' },
    { id: '2', name: 'TechNova Corporate Retreat', date: 'Nov 02, 2026' },
    { id: '3', name: 'Gala of the Stars', date: 'Dec 10, 2026' },
  ];

  return (
    <header className="h-14 md:h-16 border-b border-white/10 flex items-center px-4 md:px-8 bg-[#0a0a0a]/90 backdrop-blur-md sticky top-0 z-30">
      {/* Mobile brand */}
      <div className="md:hidden flex items-center gap-2 mr-auto">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
          <Sparkles className="w-3.5 h-3.5 text-white" />
        </div>
        <span className="font-bold text-base text-white">Zyntune</span>
      </div>

      <div className="flex-1 hidden md:block" />

      <div className="flex items-center gap-3 md:gap-6">
        {/* Event Context Selector */}
        <div className="flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full py-1.5 px-3 md:px-4 cursor-pointer hover:bg-indigo-500/20 transition-colors group relative">
          <CalendarIcon className="w-4 h-4 text-indigo-400 shrink-0" />
          <select
            value={activeEvent}
            onChange={(e) => setActiveEvent(e.target.value)}
            className="bg-transparent text-xs md:text-sm font-medium text-indigo-100 focus:outline-none cursor-pointer appearance-none pr-4"
          >
            <option value="all" className="bg-[#0c0c0c] text-white">All Events (Global)</option>
            <optgroup label="Active Events" className="bg-[#0c0c0c] text-zinc-400 font-semibold">
              {activeEvents.map(evt => (
                <option key={evt.id} value={evt.id} className="bg-[#0c0c0c] text-white">
                  {evt.name}
                </option>
              ))}
            </optgroup>
          </select>
          <ChevronDown className="w-3 h-3 text-indigo-400 absolute right-3 pointer-events-none opacity-70 group-hover:opacity-100" />
        </div>

        {/* Role Switcher — desktop only */}
        <div className="hidden md:flex items-center gap-2 bg-white/5 border border-white/10 rounded-full p-1 pr-4">
          <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/50 flex items-center justify-center text-indigo-400">
            <UserCircle2 className="w-5 h-5" />
          </div>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="bg-transparent text-sm font-medium text-zinc-300 focus:outline-none cursor-pointer"
          >
            <option value="Mastermind" className="bg-zinc-900">Mastermind</option>
            <option value="Coordinator" className="bg-zinc-900">Coordinator</option>
            <option value="DJ" className="bg-zinc-900">DJ (Co-coordinator)</option>
          </select>
        </div>

        {/* Mobile: compact role indicator */}
        <div className="md:hidden flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-3 py-1.5">
          <div className="w-5 h-5 rounded-full bg-indigo-500/30 flex items-center justify-center">
            <UserCircle2 className="w-3 h-3 text-indigo-400" />
          </div>
          <span className="text-xs font-medium text-zinc-300">{role}</span>
        </div>
      </div>
    </header>
  );
}
