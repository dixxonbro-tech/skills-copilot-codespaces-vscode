'use client';

import Sidebar from '@/components/layout/Sidebar';
import { UserCircle2 } from 'lucide-react';
import { useAppStore, UserRole } from '@/lib/store';
import ToastContainer from '@/components/ui/ToastContainer';
import OfflineBanner from '@/components/ui/OfflineBanner';
import { PWAInstallBanner, useServiceWorker } from '@/components/pwa/PWAProvider';
import { AnimatePresence, motion } from 'framer-motion';
import { usePathname } from 'next/navigation';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { role, setRole, isOnline, lastSyncedAt } = useAppStore();
  useServiceWorker();

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-zinc-100">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 relative">

        {/* Top Header */}
        <header className="h-16 border-b border-white/10 flex items-center px-8 bg-[#0a0a0a]/80 backdrop-blur-md sticky top-0 z-50">
          <div className="flex-1" />
          <div className="flex items-center gap-6">
            {/* Sync dot */}
            <div className="flex items-center gap-4 px-4 py-2 bg-white/5 border border-white/10 rounded-full">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full transition-colors ${
                  isOnline
                    ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                    : 'bg-amber-500 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.5)]'
                }`} />
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  {isOnline ? 'Synced' : 'Offline'}
                </span>
              </div>
              <div className="h-4 w-[1px] bg-white/10" />
              <div className="flex flex-col">
                <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-tight">Last Sync</span>
                <span className="text-[10px] text-zinc-300 font-medium">{lastSyncedAt || 'Just now'}</span>
              </div>
            </div>

            {/* Role switcher */}
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full p-1 pr-4">
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/50 flex items-center justify-center text-indigo-400">
                <UserCircle2 className="w-5 h-5" />
              </div>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="bg-transparent text-sm font-medium text-zinc-300 focus:outline-none cursor-pointer"
              >
                <option value="Mastermind"  className="bg-zinc-900">Mastermind</option>
                <option value="Coordinator" className="bg-zinc-900">Coordinator</option>
                <option value="DJ"          className="bg-zinc-900">DJ</option>
                <option value="Client"      className="bg-zinc-900">Client</option>
                <option value="Vendor"      className="bg-zinc-900">Vendor</option>
              </select>
            </div>
          </div>
        </header>

        {/* Offline banner — slides in below header when disconnected */}
        <OfflineBanner />

        <main className="flex-1 p-8 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={usePathname()}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <ToastContainer />
      <PWAInstallBanner />
    </div>
  );
}
