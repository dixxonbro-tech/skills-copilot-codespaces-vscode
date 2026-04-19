'use client';

import { useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import { UserCircle2 } from 'lucide-react';

import { MastermindProvider } from '@/context/MastermindContext';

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
        <header className="h-16 border-b border-white/10 flex items-center px-8 bg-[#0a0a0a]/80 backdrop-blur-md sticky top-0 z-50">
          <div className="flex-1" />
          <div className="flex items-center gap-6">
            
            {/* Mock Role Switcher (For Development) */}
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full p-1 pr-4">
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

          </div>
        </header>
        <main className="flex-1 p-8 overflow-y-auto">
          {/* We'll pass the role down using a React Context in a real app, but for now we can just assume the page components might read from a store or we just mock it on the pages themselves. For simplicity, we just added the visual switcher. */}
          {children}
        </main>
      </div>
    </div>
    </MastermindProvider>
  );
}
