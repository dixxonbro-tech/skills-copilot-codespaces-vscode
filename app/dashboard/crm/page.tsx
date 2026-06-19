'use client';

import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UserCheck, Plus, Search, Phone, Mail, Calendar, MessageSquare,
  Star, Filter, ChevronRight, Clock, X, Download, Pencil, Check,
  Loader2, AlertCircle,
} from 'lucide-react';
import { useCRM, type UICRMContact } from '@/hooks/useCRM';
import type { DBCRMContact } from '@/lib/db/crm';

// ── Types ─────────────────────────────────────────────────────────────────────

type LeadStatus = 'new' | 'contacted' | 'quoted' | 'booked' | 'lost';

interface Lead {
  id: string;
  clientName: string;
  email: string;
  phone: string;
  company: string;
  eventType: string;
  eventDate: string;
  budget: number;
  status: LeadStatus;
  priority: 'high' | 'medium' | 'low';
  lastContact: string;
  notes: string;
  source: string;
  stage: string;
  score: number;
}

// ── Config ────────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<LeadStatus, { label: string; color: string }> = {
  new:       { label: 'New Lead',   color: 'text-sky-400 bg-sky-500/10 border-sky-500/20' },
  contacted: { label: 'Contacted',  color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  quoted:    { label: 'Quoted',     color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  booked:    { label: 'Booked ✓',  color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  lost:      { label: 'Lost',       color: 'text-zinc-500 bg-zinc-800/50 border-zinc-700/30' },
};

const PRIORITY_DOT: Record<string, string> = {
  high: 'bg-rose-500',
  medium: 'bg-amber-400',
  low: 'bg-zinc-600',
};

// ── Mock Data ─────────────────────────────────────────────────────────────────

const RICH_LEADS: Lead[] = [
  { id: '1', clientName: 'Jennifer & Mark Torres', email: 'jtorres@email.com', phone: '(555) 201-4422', company: '', eventType: 'Wedding', eventDate: 'Mar 14, 2027', budget: 55000, status: 'quoted', priority: 'high', lastContact: '2 hours ago', notes: 'Interested in full-service package. Needs venue recommendation.', source: 'booking_widget', stage: 'quoted', score: 85 },
  { id: '2', clientName: 'Apex Technologies', email: 'events@apextech.io', phone: '(555) 800-1199', company: 'Apex Technologies', eventType: 'Corporate', eventDate: 'Feb 05, 2027', budget: 85000, status: 'contacted', priority: 'high', lastContact: 'Yesterday', notes: 'Annual company retreat. 200+ attendees. AV heavy.', source: 'calendar', stage: 'contacted', score: 90 },
  { id: '3', clientName: 'Rachel Nguyen', email: 'rachel.n@gmail.com', phone: '(555) 303-7784', company: '', eventType: 'Birthday', eventDate: 'Jan 25, 2027', budget: 8000, status: 'new', priority: 'medium', lastContact: '3 days ago', notes: 'Sweet 16. Wants DJ and photo booth.', source: 'booking_widget', stage: 'new', score: 55 },
  { id: '4', clientName: 'Downtown Art Gallery', email: 'director@downtownart.com', phone: '(555) 445-2200', company: 'Downtown Art Gallery', eventType: 'Private Party', eventDate: 'Dec 20, 2026', budget: 12000, status: 'booked', priority: 'low', lastContact: '1 week ago', notes: 'Holiday gala. Contract signed.', source: 'referral', stage: 'booked', score: 40 },
  { id: '5', clientName: 'David & Claire Walsh', email: 'david.walsh@email.com', phone: '(555) 677-9933', company: '', eventType: 'Wedding', eventDate: 'Jun 06, 2027', budget: 72000, status: 'new', priority: 'high', lastContact: '1 day ago', notes: 'Inquiry via availability calendar. Hot lead.', source: 'calendar', stage: 'new', score: 88 },
];

function crmToLead(c: UICRMContact): Lead {
  const stageToStatus: Record<string, LeadStatus> = {
    new: 'new', contacted: 'contacted', qualified: 'quoted', proposal: 'quoted',
    negotiation: 'quoted', won: 'booked', lost: 'lost',
  };
  return {
    id: c.id, clientName: c.name, email: c.email, phone: c.phone,
    company: c.company, eventType: c.eventTypeInterest || 'General', eventDate: '',
    budget: c.estimatedBudget ?? 0,
    status: stageToStatus[c.stage] ?? 'new',
    priority: c.score >= 80 ? 'high' : c.score >= 50 ? 'medium' : 'low',
    lastContact: c.lastContactedAt ? new Date(c.lastContactedAt).toLocaleDateString() : 'Never',
    notes: c.notes, source: c.source ?? 'manual',
    stage: c.stage, score: c.score,
  };
}

// ── Shared input style ────────────────────────────────────────────────────────

const inputCls = 'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition-all';
const labelCls = 'text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1 block';

// ── Add Lead Modal ────────────────────────────────────────────────────────────

interface AddLeadModalProps {
  onClose: () => void;
  onAdd: (payload: Partial<DBCRMContact>) => Promise<UICRMContact | null>;
}

function AddLeadModal({ onClose, onAdd }: AddLeadModalProps) {
  const [form, setForm] = useState({
    name: '', email: '', phone: '', company: '',
    event_type_interest: '', estimated_budget: '',
    source: 'website', notes: '', stage: 'new',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(prev => ({ ...prev, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Full name is required.'); return; }
    setLoading(true); setError(null);
    const payload: Partial<DBCRMContact> = {
      name: form.name.trim(),
      email: form.email || null,
      phone: form.phone || null,
      company: form.company || null,
      event_type_interest: form.event_type_interest || null,
      estimated_budget: form.estimated_budget ? Number(form.estimated_budget) : null,
      source: (form.source as DBCRMContact['source']) || 'website',
      notes: form.notes || null,
      stage: (form.stage as DBCRMContact['stage']) || 'new',
      type: 'lead',
      score: 50,
    };
    const result = await onAdd(payload);
    setLoading(false);
    if (result) { onClose(); }
    else { setError('Failed to add lead. Please try again.'); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-end" onClick={onClose}>
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 260 }}
        className="w-full max-w-md bg-[#111] border-l border-white/10 overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-[#111] border-b border-white/10 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400">CRM</p>
            <h2 className="text-lg font-black text-white">Add New Lead</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
            <X className="w-5 h-5 text-zinc-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <div>
            <label className={labelCls}>Full Name <span className="text-rose-400">*</span></label>
            <input value={form.name} onChange={set('name')} placeholder="e.g. Jennifer Torres" className={inputCls} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" value={form.email} onChange={set('email')} placeholder="email@example.com" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input value={form.phone} onChange={set('phone')} placeholder="(555) 000-0000" className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Company</label>
            <input value={form.company} onChange={set('company')} placeholder="Company or organization" className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Event Type Interest</label>
              <select value={form.event_type_interest} onChange={set('event_type_interest')} className={inputCls}>
                <option value="">Select type</option>
                {['Wedding', 'Corporate', 'Concert', 'Birthday', 'Other'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Est. Budget ($)</label>
              <input type="number" value={form.estimated_budget} onChange={set('estimated_budget')} placeholder="50000" className={inputCls} min="0" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Source</label>
              <select value={form.source} onChange={set('source')} className={inputCls}>
                {[
                  { v: 'referral', l: 'Referral' },
                  { v: 'website', l: 'Website' },
                  { v: 'social', l: 'Social Media' },
                  { v: 'manual', l: 'Cold Outreach' },
                  { v: 'booking_widget', l: 'Other' },
                ].map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Lead Stage</label>
              <select value={form.stage} onChange={set('stage')} className={inputCls}>
                {(['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'] as const).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Notes</label>
            <textarea value={form.notes} onChange={set('notes')} placeholder="Any additional details..." rows={3}
              className={`${inputCls} resize-none`} />
          </div>

          <div className="pt-2 flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-lg text-sm font-bold transition-all">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-lg text-sm font-bold transition-all shadow-lg shadow-emerald-500/20">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {loading ? 'Adding...' : 'Add Lead'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ── Email Modal ───────────────────────────────────────────────────────────────

interface EmailModalProps {
  lead: Lead;
  onClose: () => void;
}

function EmailModal({ lead, onClose }: EmailModalProps) {
  const [subject, setSubject] = useState('Following up on your event inquiry');
  const [message, setMessage] = useState(
    `Hi ${lead.clientName},\n\nThank you for reaching out about your ${lead.eventType} event! We'd love to learn more about your vision and discuss how we can make it unforgettable.\n\nWould you be available for a quick call this week?\n\nBest,\nThe Zyntune Team`
  );
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  const handleSend = async () => {
    setStatus('sending');
    try {
      const res = await fetch('/api/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: lead.email, subject, html: message.replace(/\n/g, '<br/>') }),
      });
      setStatus(res.ok ? 'success' : 'error');
    } catch {
      setStatus('error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="w-full max-w-lg bg-[#111] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-black text-white">Send Email</h2>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors">
            <X className="w-4 h-4 text-zinc-400" />
          </button>
        </div>

        {status === 'success' ? (
          <div className="p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4">
              <Check className="w-7 h-7 text-emerald-400" />
            </div>
            <p className="text-white font-black text-lg">Email Sent!</p>
            <p className="text-zinc-500 text-sm mt-1">Your message has been sent to {lead.email}</p>
            <button onClick={onClose} className="mt-6 px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-bold transition-all">
              Close
            </button>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div>
              <label className={labelCls}>To</label>
              <input value={lead.email} readOnly className={`${inputCls} opacity-60 cursor-not-allowed`} />
            </div>
            <div>
              <label className={labelCls}>Subject</label>
              <input value={subject} onChange={e => setSubject(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Message</label>
              <textarea value={message} onChange={e => setMessage(e.target.value)} rows={7}
                className={`${inputCls} resize-none`} />
            </div>
            {status === 'error' && (
              <p className="text-rose-400 text-xs flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> Failed to send. Please try again.
              </p>
            )}
            <div className="flex gap-3 pt-1">
              <button onClick={onClose} className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-lg text-sm font-bold transition-all">
                Cancel
              </button>
              <button onClick={handleSend} disabled={status === 'sending'}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-lg text-sm font-bold transition-all shadow-lg shadow-emerald-500/20">
                {status === 'sending' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                {status === 'sending' ? 'Sending...' : 'Send Email'}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ── Book Confirm Dialog ───────────────────────────────────────────────────────

interface BookDialogProps {
  lead: Lead;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

function BookDialog({ lead, onClose, onConfirm }: BookDialogProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');

  const handleConfirm = async () => {
    setStatus('loading');
    await onConfirm();
    setStatus('success');
    setTimeout(onClose, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}
        className="w-full max-w-sm bg-[#111] border border-white/10 rounded-2xl p-6 shadow-2xl text-center"
        onClick={e => e.stopPropagation()}
      >
        {status === 'success' ? (
          <>
            <div className="w-14 h-14 rounded-full bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center mx-auto mb-4">
              <Check className="w-7 h-7 text-indigo-400" />
            </div>
            <p className="text-white font-black text-lg">Converted!</p>
            <p className="text-zinc-500 text-sm mt-1">{lead.clientName} is now booked.</p>
          </>
        ) : (
          <>
            <div className="w-14 h-14 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto mb-4">
              <ChevronRight className="w-7 h-7 text-indigo-400" />
            </div>
            <h3 className="text-white font-black text-lg mb-1">Convert to Booked?</h3>
            <p className="text-zinc-400 text-sm mb-6">
              Convert <span className="text-white font-bold">{lead.clientName}</span> to a booked event?
            </p>
            <div className="flex gap-3">
              <button onClick={onClose} className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-lg text-sm font-bold transition-all">
                Cancel
              </button>
              <button onClick={handleConfirm} disabled={status === 'loading'}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white rounded-lg text-sm font-bold transition-all">
                {status === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {status === 'loading' ? 'Converting...' : 'Confirm'}
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}

// ── Detail Panel ──────────────────────────────────────────────────────────────

interface DetailPanelProps {
  lead: Lead;
  onUpdate: (id: string, payload: Partial<DBCRMContact>) => Promise<void>;
  onEmailClick: () => void;
  onBookClick: () => void;
}

function DetailPanel({ lead, onUpdate, onEmailClick, onBookClick }: DetailPanelProps) {
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editForm, setEditForm] = useState({
    clientName: lead.clientName,
    email: lead.email,
    phone: lead.phone,
    company: lead.company,
    eventType: lead.eventType,
    budget: String(lead.budget),
    notes: lead.notes,
    status: lead.status,
  });

  // Sync form when lead changes (different lead selected)
  const setField = (k: keyof typeof editForm) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => setEditForm(prev => ({ ...prev, [k]: e.target.value }));

  const handleSave = useCallback(async () => {
    setSaving(true);
    const stageMap: Record<string, DBCRMContact['stage']> = {
      new: 'new', contacted: 'contacted', quoted: 'qualified',
      booked: 'won', lost: 'lost',
    };
    await onUpdate(lead.id, {
      name: editForm.clientName,
      email: editForm.email || null,
      phone: editForm.phone || null,
      company: editForm.company || null,
      event_type_interest: editForm.eventType || null,
      estimated_budget: editForm.budget ? Number(editForm.budget) : null,
      notes: editForm.notes || null,
      stage: stageMap[editForm.status] ?? 'new',
    });
    setSaving(false);
    setEditMode(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, [lead.id, editForm, onUpdate]);

  const handleCancel = () => {
    setEditForm({
      clientName: lead.clientName,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      eventType: lead.eventType,
      budget: String(lead.budget),
      notes: lead.notes,
      status: lead.status,
    });
    setEditMode(false);
  };

  const panelInputCls = `${inputCls} py-1.5 text-xs`;

  return (
    <motion.div key={lead.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
      className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden sticky top-6">

      {/* Header */}
      <div className="p-5 border-b border-white/10 bg-white/[0.02]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">{lead.eventType} Lead</p>
            {editMode ? (
              <input value={editForm.clientName} onChange={setField('clientName')}
                className={`${panelInputCls} text-sm font-black`} />
            ) : (
              <h2 className="text-lg font-black text-white truncate">{lead.clientName}</h2>
            )}
            <span className={`inline-block mt-1 text-[9px] font-black uppercase px-2 py-0.5 rounded border ${STATUS_CONFIG[lead.status]?.color ?? STATUS_CONFIG.new.color}`}>
              {STATUS_CONFIG[lead.status]?.label ?? lead.status}
            </span>
          </div>
          <button onClick={() => editMode ? handleCancel() : setEditMode(true)}
            className={`p-2 rounded-lg transition-colors shrink-0 ${editMode ? 'bg-white/10 hover:bg-white/20 text-zinc-300' : 'hover:bg-white/10 text-zinc-500 hover:text-zinc-300'}`}>
            {editMode ? <X className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-3">
        {/* Success toast */}
        <AnimatePresence>
          {saved && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex items-center gap-2 p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400 text-xs font-bold">
              <Check className="w-3.5 h-3.5" /> Changes saved!
            </motion.div>
          )}
        </AnimatePresence>

        {editMode ? (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Email</label>
              <input value={editForm.email} onChange={setField('email')} type="email" className={panelInputCls} />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input value={editForm.phone} onChange={setField('phone')} className={panelInputCls} />
            </div>
            <div>
              <label className={labelCls}>Company</label>
              <input value={editForm.company} onChange={setField('company')} className={panelInputCls} />
            </div>
            <div>
              <label className={labelCls}>Event Type</label>
              <input value={editForm.eventType} onChange={setField('eventType')} className={panelInputCls} />
            </div>
            <div>
              <label className={labelCls}>Budget ($)</label>
              <input type="number" value={editForm.budget} onChange={setField('budget')} className={panelInputCls} />
            </div>
            <div>
              <label className={labelCls}>Stage</label>
              <select value={editForm.status} onChange={setField('status')} className={panelInputCls}>
                {(['new', 'contacted', 'quoted', 'booked', 'lost'] as LeadStatus[]).map(s => (
                  <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Notes</label>
              <textarea value={editForm.notes} onChange={setField('notes')} rows={3}
                className={`${panelInputCls} resize-none`} />
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={handleCancel}
                className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-lg text-xs font-bold transition-all">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-lg text-xs font-bold transition-all">
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <>
            {[
              { icon: Mail, label: lead.email || '—' },
              { icon: Phone, label: lead.phone || '—' },
              { icon: Calendar, label: lead.eventDate || '—' },
              { icon: Star, label: `$${lead.budget.toLocaleString()} budget` },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 text-sm text-zinc-300">
                <Icon className="w-4 h-4 text-zinc-500 shrink-0" />{label}
              </div>
            ))}
            {lead.company && (
              <div className="flex items-center gap-3 text-sm text-zinc-300">
                <UserCheck className="w-4 h-4 text-zinc-500 shrink-0" />{lead.company}
              </div>
            )}
            <div className="p-3 bg-black/20 rounded-lg border border-white/5">
              <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">Notes</p>
              <p className="text-xs text-zinc-300 leading-relaxed">{lead.notes || 'No notes.'}</p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-1">
              <button onClick={onEmailClick}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all">
                <Mail className="w-3.5 h-3.5" /> Email
              </button>
              <button className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold transition-all">
                <MessageSquare className="w-3.5 h-3.5" /> Note
              </button>
              <button onClick={onBookClick}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all">
                <ChevronRight className="w-3.5 h-3.5" /> Book
              </button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}

// ── Export CSV ────────────────────────────────────────────────────────────────

function exportCSV(leads: Lead[]) {
  const headers = ['Name', 'Email', 'Phone', 'Company', 'Event Type', 'Stage', 'Status', 'Budget', 'Source', 'Last Contact', 'Notes'];
  const rows = leads.map(l => [
    l.clientName, l.email, l.phone, l.company, l.eventType,
    l.stage, l.status, String(l.budget), l.source, l.lastContact,
    l.notes.replace(/"/g, '""'),
  ].map(v => `"${v}"`).join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `zyntune-leads-${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function CRMPage() {
  const { contacts: hookContacts, loading, usingMockData, addContact, updateContact } = useCRM();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'all'>('all');
  const [selected, setSelected] = useState<Lead | null>(null);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showBookDialog, setShowBookDialog] = useState(false);

  const leads = useMemo(() => {
    if (usingMockData) return RICH_LEADS;
    return hookContacts.map(crmToLead);
  }, [hookContacts, usingMockData]);

  const filtered = leads.filter(l => {
    const q = search.toLowerCase();
    const matchSearch = l.clientName.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || l.eventType.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || l.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: leads.length,
    new: leads.filter(l => l.status === 'new').length,
    quoted: leads.filter(l => l.status === 'quoted').length,
    booked: leads.filter(l => l.status === 'booked').length,
    pipeline: leads.filter(l => l.status !== 'lost' && l.status !== 'booked').reduce((s, l) => s + l.budget, 0),
  };

  // When a contact is updated, sync the selected lead
  const handleUpdateContact = useCallback(async (id: string, payload: Partial<DBCRMContact>) => {
    await updateContact(id, payload);
    // Optimistically update the selected lead if it matches
    setSelected(prev => {
      if (!prev || prev.id !== id) return prev;
      return {
        ...prev,
        clientName: (payload.name as string) ?? prev.clientName,
        email: (payload.email as string) ?? prev.email,
        phone: (payload.phone as string) ?? prev.phone,
        company: (payload.company as string) ?? prev.company,
        eventType: (payload.event_type_interest as string) ?? prev.eventType,
        budget: typeof payload.estimated_budget === 'number' ? payload.estimated_budget : prev.budget,
        notes: (payload.notes as string) ?? prev.notes,
      };
    });
  }, [updateContact]);

  const handleBookConfirm = useCallback(async () => {
    if (!selected) return;
    await updateContact(selected.id, { stage: 'won' } as Partial<DBCRMContact>);
    setSelected(prev => prev ? { ...prev, status: 'booked', stage: 'won' } : null);
  }, [selected, updateContact]);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-emerald-400" /> CRM
          </h1>
          <p className="text-sm text-zinc-500 mt-1">Lead pipeline from availability calendar &amp; booking widget inquiries.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => exportCSV(leads)}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-lg text-sm font-bold transition-all">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-bold transition-all shadow-lg shadow-emerald-500/20">
            <Plus className="w-4 h-4" /> Add Lead
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {[
          { label: 'Total Leads', value: stats.total, color: 'zinc' },
          { label: 'New', value: stats.new, color: 'sky' },
          { label: 'Quoted', value: stats.quoted, color: 'amber' },
          { label: 'Booked', value: stats.booked, color: 'emerald' },
          { label: 'Pipeline Value', value: `$${stats.pipeline.toLocaleString()}`, color: 'indigo' },
        ].map(s => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-xl border border-${s.color}-500/20 bg-${s.color}-500/5`}>
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{s.label}</p>
            <p className="text-2xl font-black text-white mt-1">{s.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lead List */}
        <div className="lg:col-span-2 space-y-3">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search leads..."
                className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
              <Filter className="w-4 h-4 text-zinc-500" />
              {(['all', 'new', 'contacted', 'quoted', 'booked', 'lost'] as const).map(s => (
                <button key={s} onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-colors ${
                    statusFilter === s ? 'bg-emerald-500/20 text-emerald-300' : 'text-zinc-500 hover:text-zinc-300'
                  }`}>{s}</button>
              ))}
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex items-center gap-2 text-zinc-500 text-sm py-4">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading leads…
            </div>
          )}

          {/* Leads */}
          <div className="space-y-2">
            {filtered.map((lead, i) => (
              <motion.div key={lead.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                onClick={() => setSelected(lead === selected ? null : lead)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  selected?.id === lead.id ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                }`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${PRIORITY_DOT[lead.priority]}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">{lead.clientName}</p>
                      <p className="text-xs text-zinc-500">{lead.eventType} · {lead.eventDate}</p>
                      <p className="text-xs text-zinc-600 mt-0.5">${lead.budget.toLocaleString()} budget · from {lead.source.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${STATUS_CONFIG[lead.status]?.color ?? STATUS_CONFIG.new.color}`}>
                      {STATUS_CONFIG[lead.status]?.label ?? lead.status}
                    </span>
                    <span className="text-[10px] text-zinc-600 flex items-center gap-1"><Clock className="w-3 h-3" />{lead.lastContact}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Detail Panel */}
        <div>
          <AnimatePresence mode="wait">
            {selected ? (
              <DetailPanel
                key={selected.id}
                lead={selected}
                onUpdate={handleUpdateContact}
                onEmailClick={() => setShowEmailModal(true)}
                onBookClick={() => setShowBookDialog(true)}
              />
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="rounded-xl border border-dashed border-white/10 p-10 text-center">
                <UserCheck className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
                <p className="text-sm text-zinc-600">Select a lead to view details</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showAddModal && (
          <AddLeadModal
            key="add-modal"
            onClose={() => setShowAddModal(false)}
            onAdd={addContact}
          />
        )}
        {showEmailModal && selected && (
          <EmailModal
            key="email-modal"
            lead={selected}
            onClose={() => setShowEmailModal(false)}
          />
        )}
        {showBookDialog && selected && (
          <BookDialog
            key="book-dialog"
            lead={selected}
            onClose={() => setShowBookDialog(false)}
            onConfirm={handleBookConfirm}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
