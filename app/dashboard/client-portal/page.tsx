'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Calendar, MapPin, Users, Clock, ArrowRight, LogOut,
  Sparkles, Heart, ChevronRight, Star, Shield, Bell,
  CheckCircle2, AlertCircle, Loader2,
} from 'lucide-react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { getSupabase } from '@/lib/supabase';
import { DEMO_EVENTS, isDemoModeClient } from '@/lib/demo-data';
import ClientExperiencePortal, { type PortalEventSummary } from '@/components/portal/ClientExperiencePortal';

// ── Types ──────────────────────────────────────────────────────────────────────

interface ClientEvent {
  id: string;
  name: string;
  event_type: string;
  date: string | null;
  time: string | null;
  location: string | null;
  guest_count: number;
  pipeline_stage: string;
  portal_enabled: boolean;
  client_name?: string | null;
  client_email?: string | null;
  coordinator_name?: string;
  coordinator_email?: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function stageColor(stage: string) {
  switch (stage) {
    case 'active':   return { dot: 'bg-emerald-400', badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20', label: 'In Progress' };
    case 'engaged':  return { dot: 'bg-indigo-400',  badge: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',   label: 'Confirmed'   };
    case 'prospect': return { dot: 'bg-amber-400',   badge: 'bg-amber-500/10 text-amber-300 border-amber-500/20',     label: 'Planning'    };
    case 'won':      return { dot: 'bg-emerald-400', badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20', label: 'Complete'   };
    default:         return { dot: 'bg-zinc-500',    badge: 'bg-white/5 text-zinc-400 border-white/10',               label: stage         };
  }
}

function eventTypeIcon(type: string) {
  const t = type?.toLowerCase() ?? '';
  if (t.includes('wedding'))   return '💍';
  if (t.includes('corporate')) return '🏢';
  if (t.includes('concert') || t.includes('festival')) return '🎵';
  if (t.includes('birthday'))  return '🎂';
  if (t.includes('gala'))      return '✨';
  return '🎉';
}

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// ── Event Card ─────────────────────────────────────────────────────────────────

function EventCard({ event, index }: { event: ClientEvent; index: number }) {
  const stage   = stageColor(event.pipeline_stage);
  const days    = daysUntil(event.date);
  const emoji   = eventTypeIcon(event.event_type);
  const canOpen = event.portal_enabled;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
    >
      <Link
        href={canOpen ? `/dashboard/events/${event.id}/portal` : '#'}
        className={`group block rounded-2xl border bg-white/[0.03] transition-all duration-300 overflow-hidden
          ${canOpen
            ? 'border-white/10 hover:border-white/20 hover:bg-white/[0.06] hover:shadow-2xl hover:shadow-black/40 cursor-pointer'
            : 'border-white/5 opacity-70 cursor-default'
          }`}
      >
        {/* Top gradient strip */}
        <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-60" />

        <div className="p-6">
          {/* Header row */}
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/10 flex items-center justify-center text-2xl shrink-0">
                {emoji}
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-white leading-tight group-hover:text-indigo-200 transition-colors">
                  {event.name}
                </h3>
                <p className="text-[12px] text-zinc-500 mt-0.5">{event.event_type}</p>
              </div>
            </div>

            {/* Stage badge */}
            <span className={`shrink-0 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${stage.badge}`}>
              {stage.label}
            </span>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            {event.date && (
              <div className="flex items-center gap-2 text-zinc-400">
                <Calendar className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                <span className="text-[12px]">
                  {new Date(event.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </span>
              </div>
            )}
            {event.time && (
              <div className="flex items-center gap-2 text-zinc-400">
                <Clock className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                <span className="text-[12px]">{event.time}</span>
              </div>
            )}
            {event.location && (
              <div className="flex items-center gap-2 text-zinc-400 col-span-2">
                <MapPin className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                <span className="text-[12px] truncate">{event.location}</span>
              </div>
            )}
            {event.guest_count > 0 && (
              <div className="flex items-center gap-2 text-zinc-400">
                <Users className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                <span className="text-[12px]">{event.guest_count} guests</span>
              </div>
            )}
          </div>

          {/* Countdown + CTA */}
          <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
            {days !== null ? (
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${stage.dot} shadow-[0_0_8px_currentColor]`} />
                <span className="text-[12px] font-semibold text-zinc-300">
                  {days > 0 ? `${days} days to go` : days === 0 ? 'Today!' : 'Event passed'}
                </span>
              </div>
            ) : (
              <span className="text-[12px] text-zinc-600">Date TBD</span>
            )}

            {canOpen ? (
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-indigo-400 group-hover:text-indigo-300 transition-colors">
                Open Portal
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-600">
                <Shield className="w-3 h-3" />
                Portal not yet active
              </div>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

// ── Empty State ────────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="col-span-full flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-white/10 flex items-center justify-center mb-6">
        <Heart className="w-8 h-8 text-rose-400" />
      </div>
      <h3 className="text-lg font-bold text-white mb-2">No events yet</h3>
      <p className="text-sm text-zinc-500 max-w-xs leading-relaxed">
        Your event coordinator will set up your portal and you&apos;ll see your events appear here.
      </p>
      <div className="mt-6 flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
        <Bell className="w-3.5 h-3.5 text-indigo-400" />
        <span className="text-xs text-zinc-400">You&apos;ll be notified when your portal is ready</span>
      </div>
    </motion.div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function ClientPortalPage() {
  const router = useRouter();
  const [events, setEvents] = useState<ClientEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [userName, setUserName] = useState<string>('');

  useEffect(() => {
    async function load() {
      try {
        const sb = getSupabase();
        const { data: { session } } = await sb.auth.getSession();

        if (!session) {
          if (isDemoModeClient()) {
            const sample: ClientEvent[] = DEMO_EVENTS.slice(0, 2).map((ev) => ({
              id: ev.id,
              name: ev.name,
              event_type: ev.type,
              date: ev.date,
              time: ev.time || null,
              location: ev.location || null,
              guest_count: ev.guestCount,
              pipeline_stage: ev.stage,
              portal_enabled: true,
              client_name: ev.clientName,
              client_email: ev.clientEmail,
              coordinator_name: ev.coordinatorName || 'Alex Rivera',
            }));
            setUserName('Demo Client');
            setUserEmail('client-demo@upque.dev');
            setEvents(sample);
            setSelectedEventId(sample[0]?.id ?? 'evt-001');
            return;
          }
          router.push('/login');
          return;
        }

        const email = session.user.email ?? '';
        setUserEmail(email);

        const { data: profile } = await sb
          .from('profiles')
          .select('full_name, first_name')
          .eq('id', session.user.id)
          .single();

        const name = profile?.full_name || profile?.first_name || email.split('@')[0];
        setUserName(name);

        const res = await fetch('/api/events/client', {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });

        let clientEvents: ClientEvent[] = [];
        if (!res.ok) {
          const allRes = await fetch('/api/events', {
            headers: { Authorization: `Bearer ${session.access_token}` },
          });
          if (allRes.ok) {
            const { events: allEvents } = await allRes.json();
            clientEvents = (allEvents ?? []).filter(
              (e: ClientEvent) => e.client_email?.toLowerCase() === email.toLowerCase()
            );
          } else {
            setError('Unable to load your events. Please try again.');
          }
        } else {
          const json = await res.json();
          clientEvents = json.events ?? [];
        }

        setEvents(clientEvents);
        if (clientEvents.length === 1 && clientEvents[0].portal_enabled) {
          setSelectedEventId(clientEvents[0].id);
        }
      } catch (err) {
        console.error('[ClientPortalPage]', err);
        setError('Something went wrong. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [router]);

  const activeEvent = events.find((e) => e.id === selectedEventId) ?? null;
  const activeFallback: PortalEventSummary | null = activeEvent
    ? {
        id: activeEvent.id,
        name: activeEvent.name,
        event_type: activeEvent.event_type,
        date: activeEvent.date,
        time: activeEvent.time,
        location: activeEvent.location ?? 'TBD',
        guest_count: activeEvent.guest_count,
        budget: 45000,
        pipeline_stage: activeEvent.pipeline_stage,
        coordinator_name: activeEvent.coordinator_name ?? 'Alex Rivera',
      }
    : null;

  const handleSignOut = async () => {
    const sb = getSupabase();
    await sb.auth.signOut();
    router.push('/login');
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const firstName = userName.split(' ')[0];

  return (
    <div className="min-h-screen bg-[#09090b]">
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-indigo-600/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-600/5 rounded-full blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <header className="relative z-10 border-b border-white/[0.06] bg-black/20 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <LogoIcon className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-[16px] text-white tracking-tight">upQue</span>
            <span className="hidden sm:inline-flex items-center gap-1 ml-1 px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-[10px] font-bold text-rose-300 uppercase tracking-widest">
              <Heart className="w-2.5 h-2.5" />
              Client Portal
            </span>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {userEmail && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-[9px] font-black text-white">
                  {firstName.charAt(0).toUpperCase()}
                </div>
                <span className="text-[12px] text-zinc-300 font-medium">{userEmail}</span>
              </div>
            )}
            <button
              onClick={handleSignOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white transition-all text-[12px] font-medium"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Main ────────────────────────────────────────────────────────────── */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {selectedEventId && activeFallback ? (
          <ClientExperiencePortal
            eventId={selectedEventId}
            eventFallback={activeFallback}
            headerActions={
              events.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setSelectedEventId(null)}
                  className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200"
                >
                  Switch Event ({events.length})
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="max-w-5xl mx-auto">
            {/* Welcome */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-10"
            >
              <p className="text-[13px] font-semibold text-indigo-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                {greeting()}
              </p>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                {firstName ? `${firstName}'s Events` : 'Your Events'}
              </h1>
              <p className="text-[14px] text-zinc-500 mt-2">
                Access your customizable event portals, Mood Board Studio, timeline, and billing.
              </p>
            </motion.div>

            {/* Events grid */}
            {loading ? (
              <div className="flex items-center justify-center py-24">
                <div className="flex flex-col items-center gap-4">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  >
                    <LogoIcon className="w-8 h-8 text-indigo-400" />
                  </motion.div>
                  <p className="text-sm text-zinc-500">Loading your events…</p>
                </div>
              </div>
            ) : error ? (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
                <p className="text-sm text-rose-300">{error}</p>
              </div>
            ) : (
              <AnimatePresence>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {events.length === 0 ? (
                    <EmptyState />
                  ) : (
                    events.map((event, i) => (
                      <div
                        key={event.id}
                        onClick={(e) => {
                          if (event.portal_enabled) {
                            e.preventDefault();
                            setSelectedEventId(event.id);
                          }
                        }}
                      >
                        <EventCard event={event} index={i} />
                      </div>
                    ))
                  )}
                </div>
              </AnimatePresence>
            )}
          </div>
        )}

        {/* Footer note */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 pt-8 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <p className="text-[12px] text-zinc-600 text-center sm:text-left">
            Questions about your event? Contact your coordinator directly.
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-700">
            <Shield className="w-3 h-3" />
            Secured by upQue · Powered by Stripe
          </div>
        </motion.div>
      </main>
    </div>
  );
}
