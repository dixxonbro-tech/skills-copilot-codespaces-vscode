'use client';

import Sidebar from '@/components/layout/Sidebar';
import RoleViewSelector from '@/components/layout/RoleViewSelector';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { useAppStore } from '@/lib/store';
import ToastContainer from '@/components/ui/ToastContainer';
import OfflineBanner from '@/components/ui/OfflineBanner';
import { PWAInstallBanner, useServiceWorker } from '@/components/pwa/PWAProvider';
import { AnimatePresence, motion } from 'framer-motion';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Bell, CheckCircle2, MessageSquare, Calendar, Plus, Zap, ArrowLeft, Menu } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

import ZynnAIChat from '@/components/dashboard/ZynnAIChat';
import TaskModal from '@/components/tasks/TaskModal';
import AutomationSettingsPanel from '@/components/dashboard/AutomationSettingsPanel';
import { useTaskHydration } from '@/hooks/useTaskHydration';
import { supabase } from '@/lib/supabase';
import { ZyntunErrorBoundary } from '@/components/ui/ErrorBoundary';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { role, isOnline, lastSyncedAt, openTaskModal, setAutomationPanelOpen, zynnAutomations, toggleSection, toggleAutomation } = useAppStore();
  const [showNotifications, setShowNotifications] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useServiceWorker();

  // Hydrate tasks from Supabase on mount
  useTaskHydration();

  // Load persisted automation settings from Supabase
  useEffect(() => {
    const loadAutomations = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) return;
        const res = await fetch('/api/agency-settings', {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!res.ok) return;
        const { settings } = await res.json();
        if (!settings?.zynn_automations) return;
        // Merge saved states into current store without overwriting structure
        const saved = settings.zynn_automations as Record<string, { enabled: boolean; automations?: { id: string; enabled: boolean }[] }>;
        Object.entries(saved).forEach(([sectionId, sectionData]) => {
          const current = zynnAutomations[sectionId as keyof typeof zynnAutomations];
          if (!current) return;
          // Sync section master toggle
          if (sectionData.enabled !== current.enabled) {
            toggleSection(sectionId as any);
          }
          // Sync individual automation toggles
          sectionData.automations?.forEach(savedAuto => {
            const currentAuto = current.automations.find(a => a.id === savedAuto.id);
            if (currentAuto && savedAuto.enabled !== currentAuto.enabled) {
              toggleAutomation(sectionId as any, savedAuto.id);
            }
          });
        });
      } catch { /* non-blocking */ }
    };
    loadAutomations();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="flex min-h-screen bg-[#0a0a0a] text-zinc-100">
      <Sidebar mobileOpen={sidebarOpen} onMobileClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 relative">

        {/* Top Header */}
        <header className="h-16 border-b border-white/10 flex items-center px-4 md:px-6 lg:px-8 bg-[#0a0a0a]/80 backdrop-blur-md sticky top-0 z-50 gap-3">
          {/* Hamburger — mobile only */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white transition-all shrink-0"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Logo wordmark — mobile only (sidebar hidden) */}
          <span className="lg:hidden font-bold text-white text-base tracking-tight">Zyntune</span>

          <div className="flex-1" />
          <div className="flex items-center gap-2 md:gap-4">
          <div className="hidden md:flex items-center gap-3">
            {/* Global Back Button */}
            <button
              onClick={() => router.back()}
              title="Go back"
              className="p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            {/* Global Search */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-text">
              <Search className="w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Search..."
                className="bg-transparent border-none focus:outline-none text-sm text-white placeholder:text-zinc-500 w-40"
              />
            </div>
          </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1.5 md:gap-2">
              <button
                onClick={() => openTaskModal()}
                className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                title="Create New Task"
              >
                <Plus className="w-5 h-5" />
              </button>

              {/* Zynn Automations — Mastermind only, hidden on mobile */}
              {role === 'Mastermind' && (
                <button
                  onClick={() => setAutomationPanelOpen(true)}
                  title="Zynn Automation Settings"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-400 hover:text-indigo-300 transition-colors text-xs font-bold"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Automations</span>
                </button>
              )}
              
              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className={`relative p-2 rounded-full transition-colors ${showNotifications ? 'bg-white/10 text-white' : 'hover:bg-white/10 text-zinc-400 hover:text-white'}`}
                >
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 border-2 border-[#0a0a0a]" />
                </button>

                {/* Notification Popover */}
                <AnimatePresence>
                  {showNotifications && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-3 w-[calc(100vw-2rem)] max-w-sm bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50"
                    >
                      <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                        <h3 className="text-sm font-bold text-white">Notifications</h3>
                        <button className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 uppercase tracking-widest">Mark all read</button>
                      </div>
                      <div className="max-h-80 overflow-y-auto">
                        <div className="p-4 border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer flex gap-3">
                          <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0 mt-0.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          </div>
                          <div>
                            <p className="text-sm text-zinc-200"><span className="font-bold text-white">Invoice #1024</span> was paid by TechCorp.</p>
                            <p className="text-xs text-zinc-500 mt-1">10 minutes ago</p>
                          </div>
                        </div>
                        <div className="p-4 border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer flex gap-3">
                          <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0 mt-0.5">
                            <MessageSquare className="w-4 h-4 text-purple-400" />
                          </div>
                          <div>
                            <p className="text-sm text-zinc-200"><span className="font-bold text-white">Sarah Smith</span> left a comment on the mood board.</p>
                            <p className="text-xs text-zinc-500 mt-1">2 hours ago</p>
                          </div>
                        </div>
                        <div className="p-4 hover:bg-white/5 transition-colors cursor-pointer flex gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0 mt-0.5">
                            <Calendar className="w-4 h-4 text-indigo-400" />
                          </div>
                          <div>
                            <p className="text-sm text-zinc-200">New inquiry for <span className="font-bold text-white">Robinson-Jones Wedding</span>.</p>
                            <p className="text-xs text-zinc-500 mt-1">5 hours ago</p>
                          </div>
                        </div>
                      </div>
                      <div className="p-3 border-t border-white/10 text-center bg-black/20">
                        <button className="text-xs font-bold text-zinc-400 hover:text-white transition-colors">View all notifications</button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Sync dot — hidden on mobile to save space */}
            <div className="hidden md:flex items-center gap-4 px-4 py-2 bg-white/5 border border-white/10 rounded-full">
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

            {/* Role View Selector — hidden on mobile */}
            <div className="hidden lg:block">
              <RoleViewSelector />
            </div>
          </div>
        </header>

        {/* Offline banner — slides in below header when disconnected */}
        <OfflineBanner />

        {/* Main content — extra bottom padding on mobile for bottom nav */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-y-auto pb-24 lg:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={usePathname()}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <ZyntunErrorBoundary>
                {children}
              </ZyntunErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
        
        {/* Floating AI Chat */}
        <ZynnAIChat />

        {/* Global Task Modal */}
        <TaskModal />

        {/* Zynn Automation Settings Panel (Mastermind only) */}
        {role === 'Mastermind' && <AutomationSettingsPanel />}
      </div>
      <ToastContainer />
      <PWAInstallBanner />
      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}
