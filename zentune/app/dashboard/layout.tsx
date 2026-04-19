'use client';

import { useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import { UserCircle2, Sparkles } from 'lucide-react';
import { MastermindProvider } from '@/context/MastermindContext';
import { GlobalZynnFAB } from '@/components/shared/GlobalZynnFAB';

export type UserRole = 'Mastermind' | 'Coordinator' | 'DJ';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [role, setRole] = useState<UserRole>('Mastermind');

  return (
    <MastermindProvider>
      <div className="flex min-h-screen bg-[#0a0a0a] text-zinc-100">
        <Sidebar />

        <div className="flex-1 flex flex-col min-w-0 relative">
          {/* ── Header ── */}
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

          {/* ── Main content ── */}
          {/* pb-20 on mobile to account for the fixed bottom nav */}
          <main className="flex-1 p-4 md:p-8 overflow-y-auto pb-24 md:pb-8">
            {children}
          </main>
        </div>

        {/* Global Zynn AI Assistant */}
        {/* On mobile, position it above the bottom nav bar */}
        <GlobalZynnFAB />
      </div>
    </MastermindProvider>
  );
}
