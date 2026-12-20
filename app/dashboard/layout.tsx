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
import Link from 'next/link';
import { Bell, MessageSquare, Calendar, Plus, Zap, ArrowLeft, Menu, DollarSign, Users, ClipboardList, Package, Settings } from 'lucide-react';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import type { ActivityItem } from '@/hooks/useActivityFeed';

import IQue from '@/components/dashboard/iQue';
import GlobalSearch from '@/components/search/GlobalSearch';
import TaskModal from '@/components/tasks/TaskModal';
import AutomationSettingsPanel from '@/components/dashboard/AutomationSettingsPanel';
import { useTaskHydration } from '@/hooks/useTaskHydration';
import { supabase } from '@/lib/supabase';
import { UpQueErrorBoundary } from '@/components/ui/ErrorBoundary';
import GuidedTour from '@/components/onboarding/GuidedTour';
import DemoBanner from '@/components/ui/DemoBanner';
import { useViewportMode } from '@/components/layout/ViewportModeProvider';
import { Monitor, Smartphone, Tablet } from 'lucide-react';
import { isDemoHost } from '@/lib/demo-data';

// Add debouncer for notifications syncing
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const isDevBypass =
    process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';
  const { role, agencyName, isOnline, lastSyncedAt, openTaskModal, setAutomationPanelOpen, iQueAutomations, toggleSection, toggleAutomation, setRole, setLiteMode, setUserId, setUserName, setUserEmail, setAgencyId, setAgencyName, setIsDevSandbox } = useAppStore();
  const { mode: viewportMode, isManualOverride, setMode: setViewportMode, taskbarHidden } = useViewportMode();
  const [authReady, setAuthReady] = useState(isDevBypass);
  const [displayName, setDisplayName] = useState(isDevBypass ? 'Planner' : '');
  const [showNotifications, setShowNotifications] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const notifRef = useRef<HTMLDivElement>(null);
  const sidebarDismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const LS_NOTIF_KEY = 'upque_notif_read_ids';

  // Live notifications from activity_log
  const { items: notifications } = useActivityFeed(8);
  const unreadCount = notifications.filter(n => !readIds.has(n.id)).length;

  // ── Auth guard + role hydration ─────────────────────────────────────────
  // Verifies session on every dashboard mount and syncs the user's real role
  // (Mastermind, Coordinator, DJ, Vendor, Client) from the profiles table into
  // the Zustand store. Without this, the store defaults to 'Mastermind' for
  // all users and staff members would see the wrong dashboard view.
  useEffect(() => {
    // DEV BYPASS: skip Supabase auth entirely when non-prod dev mode is enabled
    if (isDevBypass) {
      setUserId('dev-user-00000000-0000-0000-0000-000000000000');
      setRole('Mastermind' as import('@/lib/store').UserRole);
      setLiteMode(false);
      setIsDevSandbox(true);
      return;
    }

    const hydrateFromSupabase = async () => {
      try {
        const isPublicDemoDomain =
          typeof window !== 'undefined' && isDemoHost(window.location.hostname);

        let { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          await new Promise((r) => setTimeout(r, isPublicDemoDomain ? 120 : 450));
          const retryRes = await supabase.auth.getSession();
          session = retryRes.data.session;
        }
        if (!session) {
          // Live developer & public demo domain (upque.dev): open sandbox dashboard immediately
          // without forcing a login wall, and unlock the 5-role preview selector.
          if (isPublicDemoDomain) {
            setUserId('demo-visitor');
            setUserEmail('demo@upque.dev');
            setUserName('Demo Explorer');
            setDisplayName('Demo');
            setRole('Mastermind' as import('@/lib/store').UserRole);
            setLiteMode(false);
            setAgencyId('dev-sandbox-upque');
            setAgencyName('upQue Live Demo Studio');
            setIsDevSandbox(true);
            setAuthReady(true);
            return;
          }
          router.replace('/login?next=/dashboard');
          return;
        }

        // Sync user ID + identity into store and reveal authenticated shell
        setUserId(session.user.id);
        setUserEmail(session.user.email ?? null);
        const fullMetaName =
          typeof session.user.user_metadata?.full_name === 'string' && session.user.user_metadata.full_name.trim()
            ? session.user.user_metadata.full_name.trim()
            : session.user.email?.split('@')[0] || 'Planner';
        setUserName(fullMetaName);
        setDisplayName(fullMetaName.split(' ')[0]);
        setAuthReady(true);

        // Restore any pending post-OAuth destination stored before signInWithOAuth
        if (typeof window !== 'undefined') {
          const savedNext = localStorage.getItem('upque_auth_next');
          if (savedNext) {
            localStorage.removeItem('upque_auth_next');
            if (savedNext.startsWith('/') && !savedNext.startsWith('//') && savedNext !== '/dashboard') {
              router.replace(savedNext);
              return;
            }
          }
        }

        // Fetch the user's real profile to get their role + workspace settings
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role, workspace_type, agency_id, onboarding_completed, dev_sandbox')
          .eq('id', session.user.id)
          .single();

        if (error || !profile) {
          // Brand-new Planner sign-up without an existing profile/agency/staff/client association goes to onboarding
          if (pathname?.startsWith('/dashboard/client-portal')) {
            return;
          }
          const userEmailLower = session.user.email?.trim().toLowerCase() ?? '';
          const [{ data: existingAgency }, { data: staffMatch }] = await Promise.all([
            supabase
              .from('agencies')
              .select('id, subscription_status')
              .eq('owner_id', session.user.id)
              .maybeSingle(),
            userEmailLower
              ? supabase.from('staff').select('id').eq('email', userEmailLower).maybeSingle()
              : Promise.resolve({ data: null }),
          ]);
          if (staffMatch) {
            return;
          }
          if (!existingAgency) {
            router.replace('/onboarding');
            return;
          }
          if (existingAgency.subscription_status === 'active') {
            router.replace('/onboarding?step=profile&paid=1');
            return;
          }
          console.warn('[Dashboard] Could not fetch profile:', error?.message);
          return;
        }

        if (profile.role === 'Mastermind' && profile.onboarding_completed === false) {
          router.replace('/onboarding');
          return;
        }

        if (profile?.role) {
          setRole(profile.role as import('@/lib/store').UserRole);
        }
        if (profile?.workspace_type === 'solo_planner') {
          setLiteMode(true);
        } else if (profile?.workspace_type === 'agency') {
          setLiteMode(false);
        }
        if (profile?.agency_id) {
          setAgencyId(profile.agency_id);
        }
        const sandboxFlag = Boolean(
          isPublicDemoDomain ||
            profile?.dev_sandbox ||
            profile?.agency_id === 'dev-sandbox-upque'
        );
        setIsDevSandbox(sandboxFlag);
        if (sandboxFlag) {
          setAgencyName('upQue Developer Studio');
        }
      } catch (err) {
        if (typeof window !== 'undefined' && isDemoHost(window.location.hostname)) {
          setUserId('demo-visitor');
          setUserEmail('demo@upque.dev');
          setUserName('Demo Explorer');
          setDisplayName('Demo');
          setRole('Mastermind' as import('@/lib/store').UserRole);
          setIsDevSandbox(true);
          setAuthReady(true);
          return;
        }
        console.error('[Dashboard] Auth hydration error:', err);
        router.replace('/login?next=/dashboard');
      }
    };
    hydrateFromSupabase();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load persisted read IDs from localStorage on mount
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(LS_NOTIF_KEY);
        if (raw) {
          const ids: string[] = JSON.parse(raw);
          setReadIds(new Set(ids));
        }
      } catch {
        // ignore
      }
    });
  }, []);

  const debouncedReadIds = useDebounce(readIds, 500);

  // Sync back to local storage whenever it changes, debounced
  useEffect(() => {
    try { localStorage.setItem(LS_NOTIF_KEY, JSON.stringify([...debouncedReadIds])); } catch {}
  }, [debouncedReadIds]);

  function markAllRead() {
    const newIds = new Set(notifications.map(n => n.id));
    setReadIds(prev => new Set([...prev, ...newIds]));
  }

  function markRead(id: string) {
    setReadIds(prev => {
      const next = new Set([...prev, id]);
      try { localStorage.setItem(LS_NOTIF_KEY, JSON.stringify([...next])); } catch {}
      return next;
    });
  }

  /** Called when a nav item is clicked in the mobile drawer — auto-dismisses after 3s */
  const handleSidebarNavClick = useCallback(() => {
    // Clear any existing dismiss timer
    if (sidebarDismissTimer.current) clearTimeout(sidebarDismissTimer.current);
    sidebarDismissTimer.current = setTimeout(() => {
      setSidebarOpen(false);
    }, 3000);
  }, []);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (sidebarDismissTimer.current) clearTimeout(sidebarDismissTimer.current);
    };
  }, []);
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
        if (!settings?.iQue_automations) return;
        // Merge saved states into current store without overwriting structure
        const saved = settings.iQue_automations as Record<string, { enabled: boolean; automations?: { id: string; enabled: boolean }[] }>;
        Object.entries(saved).forEach(([sectionId, sectionData]) => {
          const typedSectionId = sectionId as keyof typeof iQueAutomations;
          const current = iQueAutomations[typedSectionId];
          if (!current) return;
          // Sync section master toggle
          if (sectionData.enabled !== current.enabled) {
            toggleSection(typedSectionId);
          }
          // Sync individual automation toggles
          sectionData.automations?.forEach(savedAuto => {
            const currentAuto = current.automations.find(a => a.id === savedAuto.id);
            if (currentAuto && savedAuto.enabled !== currentAuto.enabled) {
              toggleAutomation(typedSectionId, savedAuto.id);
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

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-[#0a0a0a] text-zinc-100">
      {/* Demo sandbox banner — only visible on user.upque.app */}
      <DemoBanner />
      <div className="flex flex-1 min-h-0">
      <Sidebar mobileOpen={sidebarOpen} onMobileClose={() => setSidebarOpen(false)} onNavClick={handleSidebarNavClick} />
      <div className="flex-1 flex flex-col min-w-0 relative">

        {/* Top Header — slim command bar matching landing page demo */}
        <header className="h-12 border-b border-white/[0.07] flex items-center px-3 md:px-5 bg-[#0a0a0e]/85 backdrop-blur-md sticky top-0 z-50 gap-2.5">
          {/* Hamburger — mobile only */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white transition-all shrink-0"
            aria-label="Open navigation"
          >
            <Menu className="w-4 h-4" />
          </button>

          {/* Logo wordmark / greeting — matches demo top bar */}
          <span className="lg:hidden font-bold text-white text-sm tracking-tight">upQue</span>
          <span className="hidden lg:inline-flex items-center gap-2 text-xs font-bold text-white">
            Welcome back, {displayName || agencyName || 'Planner'}!
          </span>

          <div className="flex-1" />
          <div className="flex items-center gap-1.5 md:gap-2.5">
            {/* Global Viewport Auto-Detect Badge & Mode Switcher */}
            <button
              type="button"
              onClick={() => {
                const next =
                  viewportMode === 'desktop' ? 'tablet' : viewportMode === 'tablet' ? 'mobile' : 'desktop';
                setViewportMode(next);
              }}
              onDoubleClick={() => setViewportMode('auto')}
              title={`Browser layout: ${viewportMode.toUpperCase()} (${isManualOverride ? 'Manual — double-click for Auto' : 'Auto-detected'}). Click to switch view mode.`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 hover:border-indigo-500/35 text-[10px] font-bold text-zinc-300 hover:text-white transition-all"
            >
              {viewportMode === 'desktop' ? (
                <Monitor className="w-3 h-3 text-indigo-400" />
              ) : viewportMode === 'tablet' ? (
                <Tablet className="w-3 h-3 text-purple-400" />
              ) : (
                <Smartphone className="w-3 h-3 text-emerald-400" />
              )}
              <span className="hidden sm:inline capitalize">{viewportMode}</span>
              <span className="text-[8.5px] text-zinc-500 hidden xl:inline">
                {viewportMode === 'desktop' ? '11×8.5' : 'Auto'}
              </span>
            </button>

            <div className="hidden md:flex items-center gap-2">
              {/* Global Back Button */}
              <button
                onClick={() => router.back()}
                title="Go back"
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>

              {/* Global Search — command palette */}
              <div data-tour="global-search">
                <GlobalSearch />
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

              {/* iQue Automations — Mastermind only, hidden on mobile */}
              {role === 'Mastermind' && (
                <button
                  onClick={() => setAutomationPanelOpen(true)}
                  title="iQue Automation Settings"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-400 hover:text-indigo-300 transition-colors text-xs font-bold"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Automations</span>
                </button>
              )}
              
              {/* Notification Bell */}
              <div className="relative" ref={notifRef} data-tour="notification-bell">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className={`relative p-2 rounded-full transition-colors ${showNotifications ? 'bg-white/10 text-white' : 'hover:bg-white/10 text-zinc-400 hover:text-white'}`}
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-0.5 rounded-full bg-rose-500 border-2 border-[#0a0a0a] flex items-center justify-center text-[9px] font-black text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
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
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-white">Notifications</h3>
                          {unreadCount > 0 && (
                            <span className="text-[10px] font-black text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded-full">
                              {unreadCount} new
                            </span>
                          )}
                        </div>
                        {unreadCount > 0 && (
                          <button
                            onClick={markAllRead}
                            className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 uppercase tracking-widest transition-colors"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-10 text-center">
                            <Bell className="w-8 h-8 text-zinc-700 mb-3" />
                            <p className="text-sm font-semibold text-zinc-500">All caught up</p>
                            <p className="text-xs text-zinc-600 mt-1">No new notifications</p>
                          </div>
                        ) : (
                          notifications.map((n: ActivityItem, i: number) => {
                            const isUnread = !readIds.has(n.id);
                            const isLast = i === notifications.length - 1;
                            // Map type → icon + colors
                            const iconMap: Record<string, { icon: React.ReactNode; bg: string }> = {
                              payment: { icon: <DollarSign className="w-4 h-4 text-emerald-400" />,  bg: 'bg-emerald-500/10' },
                              event:   { icon: <Calendar className="w-4 h-4 text-indigo-400" />,      bg: 'bg-indigo-500/10'  },
                              task:    { icon: <ClipboardList className="w-4 h-4 text-blue-400" />,   bg: 'bg-blue-500/10'    },
                              vendor:  { icon: <Package className="w-4 h-4 text-amber-400" />,        bg: 'bg-amber-500/10'   },
                              staff:   { icon: <Users className="w-4 h-4 text-purple-400" />,         bg: 'bg-purple-500/10'  },
                              client:  { icon: <MessageSquare className="w-4 h-4 text-rose-400" />,   bg: 'bg-rose-500/10'    },
                              system:  { icon: <Settings className="w-4 h-4 text-zinc-400" />,        bg: 'bg-white/5'        },
                            };
                            const { icon, bg } = iconMap[n.type] ?? iconMap.system;
                            return (
                              <div
                                key={n.id}
                                onClick={() => markRead(n.id)}
                                className={`p-4 ${!isLast ? 'border-b border-white/5' : ''} hover:bg-white/5 transition-colors cursor-pointer flex gap-3 relative`}
                              >
                                {isUnread && (
                                  <span className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-indigo-400" />
                                )}
                                <div className={`w-8 h-8 rounded-full ${bg} flex items-center justify-center shrink-0 mt-0.5`}>
                                  {icon}
                                </div>
                                <div className="min-w-0">
                                  <p className={`text-sm leading-snug ${isUnread ? 'text-white font-medium' : 'text-zinc-300'}`}>
                                    {n.description}
                                  </p>
                                  <p className="text-xs text-zinc-600 mt-1">{n.time_ago}</p>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                      <div className="p-3 border-t border-white/10 text-center bg-black/20">
                        <button
                          onClick={() => { setShowNotifications(false); router.push('/dashboard/notifications'); }}
                          className="text-xs font-bold text-zinc-400 hover:text-white transition-colors"
                        >
                          View all notifications
                        </button>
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

            {/* Role / Profile Selector — rendered when DEV_BYPASS or Developer Sandbox is active */}
            <div>
              <RoleViewSelector />
            </div>

            {/* Help & Support button */}
            <Link
              href="/dashboard/support"
              title="How-to guides & support"
              aria-label="How-to guides and support"
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-indigo-500/10 hover:border-indigo-500/30 text-zinc-500 hover:text-indigo-400 transition-all text-xs font-bold"
            >
              <span>?</span>
              <span className="hidden lg:inline">Help</span>
            </Link>
          </div>
        </header>

        {/* Offline banner — slides in below header when disconnected */}
        <OfflineBanner />

        {/* Main content — compact landscape padding; adapts bottom clearance when taskbar is hidden */}
        <main
          className={`flex-1 p-3 md:p-4 lg:p-4 overflow-y-auto transition-[padding] duration-200 ${
            taskbarHidden
              ? 'pb-4'
              : 'pb-[calc(3rem+env(safe-area-inset-bottom))] lg:pb-12'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <UpQueErrorBoundary>
                {children}
              </UpQueErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
        
        {/* Floating iQue AI Event Expert */}
        <div data-tour="queo-ai-button">
          <IQue />
        </div>

        {/* Guided Tour */}
        <GuidedTour />

        {/* Global Task Modal */}
        <TaskModal />

        {/* iQue Automation Settings Panel (Mastermind only) */}
        {role === 'Mastermind' && <AutomationSettingsPanel />}
      </div>
      </div>{/* end flex-1 inner row */}
      <ToastContainer />
      <PWAInstallBanner />
      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}
