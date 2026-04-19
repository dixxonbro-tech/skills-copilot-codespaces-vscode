'use client';

import Sidebar from '@/components/layout/Sidebar';
import { MastermindProvider } from '@/context/MastermindContext';
import { GlobalZynnFAB } from '@/components/shared/GlobalZynnFAB';
import DashboardHeader from '@/components/layout/DashboardHeader';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MastermindProvider>
      <div className="flex min-h-screen bg-[#0a0a0a] text-zinc-100">
        <Sidebar />

        <div className="flex-1 flex flex-col min-w-0 relative">
          <DashboardHeader />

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
