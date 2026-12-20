'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState, useMemo, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Filter, Plus, Calendar, MapPin, Users, DollarSign,
  CreditCard, CheckCircle2, Clock, ArrowRight, UserPlus, Zap,
  ChevronDown, Eye, Edit3, Shield, Send, ExternalLink, Package,
  AlertCircle, Bell, Link as LinkIcon, MoreHorizontal,
} from 'lucide-react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import {
  PIPELINE_STAGES, STAFF_PERMISSIONS,
  type EventPipelineStage, type PipelineEventData, type EventStaffAssignment,
  type StaffPermission, type WelcomeKitTemplate,
  permissionLabel,
} from '@/lib/eventPipeline';
import StaffWelcomeKitModal from '@/components/events/StaffWelcomeKitModal';
import { NewProspectModal, type CreateEventPayload } from '@/components/events/NewProspectModal';
import { usePipelineRealtime } from '@/hooks/usePipelineRealtime';
import { useEvents } from '@/hooks/useEvents';

// ── Permission Icon Map ───────────────────────────────────────────────────────

const permIcon: Record<StaffPermission, typeof Edit3> = {
  event_editor: Edit3,
  assistant: Shield,
  view_only: Eye,
};

const permColor: Record<StaffPermission, string> = {
  event_editor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  assistant: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  view_only: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
};

// ── Deposit Status Badge ──────────────────────────────────────────────────────

function DepositBadge({ status }: { status: string }) {
  const cfg: Record<string, { color: string; label: string }> = {
    pending:   { color: 'text-amber-400 bg-amber-500/10 border-amber-500/20', label: 'Pending Deposit' },
    confirmed: { color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', label: 'Deposit Confirmed' },
    refunded:  { color: 'text-rose-400 bg-rose-500/10 border-rose-500/20', label: 'Refunded' },
    failed:    { color: 'text-red-400 bg-red-500/10 border-red-500/20', label: 'Failed' },
  };
  const c = cfg[status] || cfg.pending;
  return (
    <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${c.color}`}>
      {c.label}
    </span>
  );
}

// ── Stage Icon Map ────────────────────────────────────────────────────────────

const stageIcons: Record<EventPipelineStage, typeof UserPlus> = {
  prospect: UserPlus,
  engaged: CreditCard,
  active: Calendar,
  day_of: Zap,
  completed: CheckCircle2,
};

// ── Event Pipeline Card ───────────────────────────────────────────────────────

function PipelineCardBase({
  event,
  stageColor,
  onSendDeposit,
  onAssignStaff,
}: {
  event: PipelineEventData;
  stageColor: string;
  onSendDeposit: (evt: PipelineEventData) => void;
  onAssignStaff: (evt: PipelineEventData) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01, y: -2 }}
      className="bg-white/[0.04] rounded-xl p-4 border border-white/10 hover:border-white/20 cursor-pointer transition-all shadow-lg hover:shadow-xl group"
      onClick={() => setExpanded(!expanded)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-2">
        <h4 className="text-sm font-bold text-white leading-tight flex-1 pr-2">{event.name}</h4>
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black text-white shrink-0"
          style={{ background: `linear-gradient(135deg, ${stageColor}, ${stageColor}cc)` }}
        >
          {event.clientAvatar}
        </div>
      </div>

      {/* Meta */}
      <div className="space-y-1.5 mb-3">
        <div className="flex items-center gap-2 text-[10px] text-zinc-500">
          <Calendar className="w-3 h-3" /><span>{event.date} · {event.time}</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-zinc-500">
          <Users className="w-3 h-3" /><span>{event.clientName} · {event.guestCount} guests</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-zinc-500">
          <DollarSign className="w-3 h-3" />
          <span className="font-bold text-zinc-400">${event.budget.toLocaleString()}</span>
        </div>
      </div>

      {/* Deposit Status */}
      <div className="flex items-center justify-between mb-3">
        <DepositBadge status={event.depositStatus} />
        {event.depositAmount > 0 && (
          <span className="text-[10px] font-bold text-zinc-500">
            ${event.depositAmount.toLocaleString()} deposit
          </span>
        )}
      </div>

      {/* Progress */}
      <div className="mb-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[9px] text-zinc-600 uppercase tracking-widest font-bold">Progress</span>
          <span className="text-[10px] text-white font-bold">{event.progress}%</span>
        </div>
        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${event.progress}%` }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="h-full rounded-full"
            style={{ backgroundColor: stageColor }}
          />
        </div>
      </div>

      {/* Staff Assignments Preview */}
      {event.staffAssignments.length > 0 && (
        <div className="flex items-center gap-1 mb-2">
          <div className="flex -space-x-1.5">
            {event.staffAssignments.slice(0, 4).map(s => (
              <div
                key={s.id}
                className="w-6 h-6 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-800 flex items-center justify-center text-[8px] font-black text-white border border-zinc-900"
                title={`${s.staffName} — ${permissionLabel(s.permission)}`}
              >
                {s.staffInitials}
              </div>
            ))}
          </div>
          <span className="text-[9px] text-zinc-600 ml-1">{event.staffAssignments.length} staff</span>
        </div>
      )}

      {/* Expanded Detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-3 mt-2 border-t border-white/5 space-y-3">
              {/* Location */}
              <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                <MapPin className="w-3 h-3 shrink-0" /><span>{event.location}</span>
              </div>

              {/* Readiness Indicators */}
              <div className="grid grid-cols-2 gap-2">
                <div className={`flex items-center gap-1.5 text-[9px] font-bold ${event.portalCreated ? 'text-emerald-400' : 'text-zinc-600'}`}>
                  <LinkIcon className="w-3 h-3" />
                  Portal {event.portalCreated ? 'Created' : 'Pending'}
                </div>
                <div className={`flex items-center gap-1.5 text-[9px] font-bold ${event.vendorsAssigned ? 'text-emerald-400' : 'text-zinc-600'}`}>
                  <Package className="w-3 h-3" />
                  Vendors {event.vendorsAssigned ? 'Assigned' : 'Pending'}
                </div>
              </div>

              {/* Staff list */}
              {event.staffAssignments.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Staff</p>
                  {event.staffAssignments.map(s => {
                    const PIcon = permIcon[s.permission];
                    return (
                      <div key={s.id} className="flex items-center justify-between p-2 bg-black/30 rounded-lg">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-800 flex items-center justify-center text-[8px] font-black text-white">
                            {s.staffInitials}
                          </div>
                          <div>
                            <p className="text-[10px] font-bold text-white">{s.staffName}</p>
                            <p className="text-[8px] text-zinc-600">{s.role}</p>
                          </div>
                        </div>
                        <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border flex items-center gap-1 ${permColor[s.permission]}`}>
                          <PIcon className="w-2.5 h-2.5" />
                          {permissionLabel(s.permission)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2 pt-1">
                {event.stage === 'prospect' && event.depositStatus === 'pending' && (
                  <button
                    onClick={(e) => { e.stopPropagation(); onSendDeposit(event); }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition-all"
                  >
                    <CreditCard className="w-3 h-3" /> Send Deposit Link
                  </button>
                )}
                {(event.stage === 'engaged' || event.stage === 'active') && (
                  <>
                    <button
                      onClick={(e) => { e.stopPropagation(); onAssignStaff(event); }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-bold transition-all"
                    >
                      <UserPlus className="w-3 h-3" /> Assign Staff
                    </button>
                    <Link
                      href={`/dashboard/events/${event.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition-all"
                    >
                      <Edit3 className="w-3 h-3" /> Edit Event
                    </Link>
                    <Link
                      href={`/dashboard/events/${event.id}/timeline`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold transition-all"
                    >
                      <ExternalLink className="w-3 h-3" /> Open Workspace
                    </Link>
                  </>
                )}
                {event.stage === 'completed' && (
                  <Link
                    href={`/dashboard/events/${event.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold transition-all"
                  >
                    <Eye className="w-3 h-3" /> View Summary
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** Memoized wrapper — prevents re-renders when unrelated events update via Realtime */
const PipelineCard = memo(PipelineCardBase);

// ── Main Event Pipeline Page ──────────────────────────────────────────────────

export default function EventPipeline({ onViewChange }: { onViewChange?: (v: 'cards' | 'list' | 'pipeline') => void }) {
  const { addToast } = useAppStore();
  const { events, loading, createEvent } = useEvents();
  const [search, setSearch] = useState('');
  const [kitModal, setKitModal] = useState<{ open: boolean; event: PipelineEventData | null }>({ open: false, event: null });
  const [createModalStage, setCreateModalStage] = useState<EventPipelineStage | null>(null);

  // ── Supabase Realtime: move cards when Stripe webhook updates DB ─────────────
  // Realtime is already handled in useEvents via standard reload or optimistic updates in the hook,
  // but if we need the toast notifications we can keep usePipelineRealtime here:
  usePipelineRealtime((update) => {
    // If we wanted to optimistically update we would do it here, but useEvents handles state.
    // For now we just show the toasts.
    if (update.stage === 'engaged') {
      addToast('🎉 Event moved to Engaged — deposit confirmed!', 'success');
    }
    if (update.depositStatus === 'failed') {
      addToast('⚠️ Deposit payment failed. Contact client.', 'error');
    }
  });

  const filtered = useMemo(() => {
    if (!search.trim()) return events;
    const q = search.toLowerCase();
    return events.filter(e =>
      e.name.toLowerCase().includes(q) ||
      e.clientName.toLowerCase().includes(q) ||
      e.type.toLowerCase().includes(q)
    );
  }, [events, search]);

  const stageGroups = useMemo(() => {
    return PIPELINE_STAGES.map(stage => ({
      ...stage,
      events: filtered.filter(e => e.stage === stage.id),
    }));
  }, [filtered]);

  const handleSendDeposit = async (evt: PipelineEventData) => {
    addToast(`⏳ Generating deposit link for ${evt.clientName}…`, 'info');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
      const res = await fetch('/api/checkout_sessions/event-deposit', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          eventId: evt.id,
          eventName: evt.name,
          clientEmail: evt.clientEmail,
          depositAmount: evt.depositAmount * 100, // convert dollars → cents
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        addToast(`❌ Failed to generate deposit link: ${data.error || 'Unknown error'}`, 'error');
        return;
      }
      // Copy link to clipboard and open in new tab for the planner to share
      try { await navigator.clipboard.writeText(data.url); } catch { /* clipboard not available */ }
      window.open(data.url, '_blank');
      addToast(`✅ Deposit link copied & opened — send to ${evt.clientEmail} ($${evt.depositAmount.toLocaleString()})`, 'success');
    } catch {
      addToast('❌ Network error generating deposit link. Please try again.', 'error');
    }
  };

  const handleAssignStaff = (evt: PipelineEventData) => {
    setKitModal({ open: true, event: evt });
  };

  const handleKitConfirm = async (permission: StaffPermission, kit: WelcomeKitTemplate) => {
    if (!kitModal.event) return;
    const evt = kitModal.event;

    // Optimistic local update
    const newAssignment: EventStaffAssignment = {
      id: `sa_${Date.now()}`,
      staffId: `s_${Date.now()}`,
      staffName: 'New Staff Member',
      staffInitials: 'NS',
      role: 'Assigned Staff',
      permission,
      welcomeKitTemplate: kit,
      welcomeKitSent: false,
      assignedAt: new Date().toISOString(),
      assignedBy: 'coordinator',
    };

    // We rely on the hook to update state, or just ignore for now since it's mock
    addToast(`✅ Staff assigned with ${permission.replace('_', ' ')} access`, 'success');

    // Fire welcome kit email if the iQue automation is enabled
    const { iQueAutomations } = useAppStore.getState();
    const staffKitEnabled = iQueAutomations.staff?.enabled &&
      iQueAutomations.staff?.automations.find(a => a.id === 'staff_kit_send')?.enabled;

    if (staffKitEnabled) {
      try {
        await fetch('/api/email/staff-welcome-kit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            staffName: 'New Staff Member',
            staffEmail: `staff-${Date.now()}@placeholder.upque.app`, // replace with real email when staff picker is built
            staffRole: 'Assigned Staff',
            permission,
            kitTemplate: kit,
            eventName: evt.name,
            eventDate: evt.date,
            eventLocation: evt.location,
            coordinatorName: evt.coordinatorName ?? 'Your Coordinator',
            coordinatorEmail: evt.clientEmail,
            dashboardUrl: `${window.location.origin}/login`,
          }),
        });
        addToast(`📧 Welcome kit (${kit}) email sent!`, 'success');

        // Optimistic update would go here if we were managing local state.
      } catch {
        addToast('⚠️ Staff assigned but welcome kit email failed to send.', 'warning');
      }
    }
  };

  // Stage stats
  const totalProspects = events.filter(e => e.stage === 'prospect').length;
  const totalEngaged = events.filter(e => e.stage === 'engaged').length;
  const totalActive = events.filter(e => e.stage === 'active').length;
  const totalRevenue = events.filter(e => e.depositStatus === 'confirmed').reduce((a, e) => a + e.depositAmount, 0);

  return (
    <div className="max-w-[1800px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-white">Event Pipeline</h1>
          <p className="text-zinc-400 mt-1 text-sm">CRM-driven event lifecycle — from prospect deposit to completed event.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>
          <button
            onClick={() => onViewChange?.('cards')}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 rounded-lg text-sm font-medium transition-colors"
          >
            <Eye className="w-4 h-4" /> Card View
          </button>
          <button
            type="button"
            onClick={() => setCreateModalStage('prospect')}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold transition-colors shadow-lg shadow-indigo-500/25"
          >
            <Plus className="w-4 h-4" /> New Prospect
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Prospects', value: totalProspects, icon: UserPlus, color: '#8B5CF6', sub: 'Awaiting deposit' },
          { label: 'Engaged', value: totalEngaged, icon: CreditCard, color: '#3B82F6', sub: 'Deposit confirmed' },
          { label: 'Active', value: totalActive, icon: Calendar, color: '#10B981', sub: 'In production' },
          { label: 'Deposits Collected', value: `$${totalRevenue.toLocaleString()}`, icon: DollarSign, color: '#F59E0B', sub: 'Confirmed revenue' },
        ].map(stat => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl border border-white/10 bg-white/[0.03]"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{stat.label}</span>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${stat.color}15` }}>
                <stat.icon className="w-3.5 h-3.5" style={{ color: stat.color }} />
              </div>
            </div>
            <p className="text-2xl font-black text-white">{stat.value}</p>
            <p className="text-[10px] text-zinc-600 mt-0.5">{stat.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Pipeline Kanban */}
      <div className="flex gap-4 h-[calc(100vh-20rem)] overflow-x-auto overflow-y-hidden pb-4 hide-scrollbar">
        {stageGroups.map((stage, si) => {
          const StageIcon = stageIcons[stage.id];
          return (
            <motion.div
              key={stage.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: si * 0.08 }}
              className="min-w-[300px] flex-1 flex flex-col"
            >
              {/* Column Header */}
              <div className="mb-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: `${stage.color}20` }}
                    >
                      <StageIcon className="w-3.5 h-3.5" style={{ color: stage.color }} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{stage.title}</h3>
                      <p className="text-[9px] text-zinc-600">{stage.subtitle}</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 bg-white/10 text-zinc-400 text-[10px] font-bold rounded-full">
                    {stage.events.length}
                  </span>
                </div>
                <div className="h-1 rounded-full" style={{ backgroundColor: stage.color }} />
              </div>

              {/* Cards */}
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 hide-scrollbar">
                {stage.events.map(event => (
                  <PipelineCard
                    key={event.id}
                    event={event}
                    stageColor={stage.color}
                    onSendDeposit={handleSendDeposit}
                    onAssignStaff={handleAssignStaff}
                  />
                ))}
                {stage.events.length === 0 && (
                  <div className="p-6 text-center border-2 border-dashed border-white/10 rounded-xl">
                    <StageIcon className="w-6 h-6 text-zinc-700 mx-auto mb-2" />
                    <p className="text-xs text-zinc-600">No events in this stage</p>
                  </div>
                )}
                {stage.id !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => setCreateModalStage(stage.id)}
                    className="w-full py-3 border-2 border-dashed border-white/10 hover:border-white/20 rounded-xl text-zinc-600 hover:text-zinc-400 transition-all text-xs flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3 h-3" /> Add Event
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* iQue Pipeline Insight */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="p-4 border border-indigo-500/20 bg-indigo-500/5 rounded-xl flex items-start gap-3"
      >
        <LogoIcon className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
        <div>
          <p className="text-xs text-zinc-400">
            <span className="text-indigo-300 font-bold">iQue:</span>{' '}
            {totalProspects > 0
              ? `You have ${totalProspects} prospect${totalProspects > 1 ? 's' : ''} awaiting deposit confirmation. Send deposit links to move them into the Engaged stage — event portals and vendor assignments will auto-populate on payment.`
              : 'All prospects have been converted. Focus on active event production and upcoming day-of preparations.'}
          </p>
        </div>
      </motion.div>

      {/* Staff Welcome Kit Modal */}
      <StaffWelcomeKitModal
        isOpen={kitModal.open}
        onClose={() => setKitModal({ open: false, event: null })}
        staffName="New Staff Member"
        staffRole={kitModal.event?.name || 'Event'}
        onConfirm={handleKitConfirm}
      />

      {createModalStage && (
        <NewProspectModal
          initialStage={createModalStage}
          onClose={() => setCreateModalStage(null)}
          onCreate={async (payload: CreateEventPayload) => {
            const created = await createEvent({ ...payload });
            if (created) {
              addToast(`✅ Added "${created.name}" to ${created.stage} stage`, 'success');
              return true;
            }
            return false;
          }}
        />
      )}
    </div>
  );
}
