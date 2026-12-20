'use client';

import { useState } from 'react';
import {
  X,
  Plus,
  Loader2,
  Calendar,
  MapPin,
  Users,
  DollarSign,
  User,
  Mail,
  Phone,
  Upload,
  Sparkles,
} from 'lucide-react';
import type { EventPipelineStage } from '@/lib/eventPipeline';

export interface CreateEventPayload {
  name: string;
  event_type: string;
  date?: string | null;
  time?: string | null;
  location?: string | null;
  guest_count?: number;
  notes?: string | null;
  client_name?: string | null;
  client_email?: string;
  client_phone?: string | null;
  budget?: number;
  deposit_amount?: number;
  deposit_status?: 'pending' | 'confirmed' | 'failed';
  pipeline_stage?: EventPipelineStage;
}

interface NewProspectModalProps {
  initialStage?: EventPipelineStage;
  onClose: () => void;
  onCreate: (payload: CreateEventPayload) => Promise<boolean>;
}

const EVENT_TYPES = ['Wedding', 'Corporate', 'Gala', 'Concert', 'Private Party', 'Birthday'];
const STAGES: Array<{ id: EventPipelineStage; label: string }> = [
  { id: 'prospect', label: 'Prospect (Lead)' },
  { id: 'engaged', label: 'Engaged (Deposit Paid)' },
  { id: 'active', label: 'Active (Production)' },
  { id: 'day_of', label: 'Day Of Event' },
  { id: 'completed', label: 'Completed' },
];

export function NewProspectModal({
  initialStage = 'prospect',
  onClose,
  onCreate,
}: NewProspectModalProps) {
  const [name, setName] = useState('');
  const [eventType, setEventType] = useState('Wedding');
  const [stage, setStage] = useState<EventPipelineStage>(initialStage);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [guestCount, setGuestCount] = useState('120');
  const [budget, setBudget] = useState('25000');
  const [depositAmount, setDepositAmount] = useState('5000');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Event / Prospect name is required.');
      return;
    }
    if (clientEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) {
      setFormError('Please enter a valid client email address.');
      return;
    }

    setSubmitting(true);
    setFormError(null);

    const parsedGuests = Number.parseInt(guestCount, 10);
    const parsedBudget = Number.parseFloat(budget);
    const parsedDeposit = Number.parseFloat(depositAmount);

    const payload: CreateEventPayload = {
      name: name.trim(),
      event_type: eventType,
      pipeline_stage: stage,
      deposit_status: stage === 'engaged' || stage === 'active' ? 'confirmed' : 'pending',
      ...(date ? { date } : {}),
      ...(time ? { time } : {}),
      ...(location.trim() ? { location: location.trim() } : {}),
      ...(clientName.trim() ? { client_name: clientName.trim() } : {}),
      ...(clientEmail.trim() ? { client_email: clientEmail.trim() } : { client_email: '' }),
      ...(clientPhone.trim() ? { client_phone: clientPhone.trim() } : {}),
      ...(Number.isFinite(parsedGuests) && parsedGuests >= 0 ? { guest_count: parsedGuests } : {}),
      ...(Number.isFinite(parsedBudget) && parsedBudget >= 0 ? { budget: parsedBudget } : {}),
      ...(Number.isFinite(parsedDeposit) && parsedDeposit >= 0
        ? { deposit_amount: parsedDeposit }
        : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };

    const ok = await onCreate(payload);
    setSubmitting(false);
    if (ok) {
      onClose();
    } else {
      setFormError('Could not save prospect. Verify your session and try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#0d0d14] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-gradient-to-r from-indigo-500/10 to-purple-500/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {stage === 'prospect' ? 'New Event Prospect' : 'Add Pipeline Event'}
              </h2>
              <p className="text-[11px] text-zinc-400">
                Create an event record and track it across the Upque lifecycle.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {formError && (
            <div className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Event / Prospect Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Rivera-Chen Autumn Gala"
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Event Category
              </label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full rounded-xl bg-[#14141f] border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/60"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Pipeline Stage
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as EventPipelineStage)}
                className="w-full rounded-xl bg-[#14141f] border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500/60"
              >
                {STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Client details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-white/5">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mb-1">
                <User className="w-3 h-3" /> Client Name
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Jordan Rivera"
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mb-1">
                <Mail className="w-3 h-3" /> Client Email
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="jordan@example.com"
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mb-1">
                <Phone className="w-3 h-3" /> Client Phone
              </label>
              <input
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="(555) 234-5678"
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60"
              />
            </div>
          </div>

          {/* Schedule & Venue */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-white/5">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mb-1">
                <Calendar className="w-3 h-3" /> Event Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/60"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-zinc-400 mb-1 block">
                Start Time
              </label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="5:00 PM"
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mb-1">
                <MapPin className="w-3 h-3" /> Venue / City
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="The Glasshouse, NYC"
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60"
              />
            </div>
          </div>

          {/* Numbers */}
          <div className="grid grid-cols-3 gap-3 pt-1 border-t border-white/5">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mb-1">
                <Users className="w-3 h-3" /> Guest Count
              </label>
              <input
                type="number"
                min={0}
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/60"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mb-1">
                <DollarSign className="w-3 h-3" /> Total Budget
              </label>
              <input
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/60"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-zinc-400 mb-1">
                <DollarSign className="w-3 h-3" /> Retainer / Deposit
              </label>
              <input
                type="number"
                min={0}
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/60"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
              Discovery Notes & Vision
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key aesthetic notes, must-haves, or referral source…"
              className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-zinc-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 disabled:opacity-50 transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving…
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" /> Create Prospect
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ImportEventsModalProps {
  onClose: () => void;
  onImport: (rows: CreateEventPayload[]) => Promise<number>;
}

function parseImportRows(raw: string): CreateEventPayload[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as unknown;
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    return arr
      .map((item) => {
        const rec = (item ?? {}) as Record<string, unknown>;
        const name = String(rec.name ?? rec.event_name ?? rec.title ?? '').trim();
        if (!name) return null;
        return {
          name,
          event_type: String(rec.event_type ?? rec.type ?? 'Corporate').trim() || 'Corporate',
          date: rec.date ? String(rec.date) : null,
          location: rec.location ? String(rec.location) : null,
          client_name: rec.client_name ? String(rec.client_name) : null,
          client_email: rec.client_email ? String(rec.client_email) : '',
          guest_count: Number.isFinite(Number(rec.guest_count)) ? Number(rec.guest_count) : undefined,
          budget: Number.isFinite(Number(rec.budget)) ? Number(rec.budget) : undefined,
          pipeline_stage: 'prospect' as const,
        } satisfies CreateEventPayload;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const splitCsvLine = (line: string) =>
    line.split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));

  const firstCols = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCols.includes('name') ||
    firstCols.includes('event') ||
    firstCols.includes('event_name') ||
    firstCols.includes('client_name');

  const headers = hasHeader ? firstCols : ['name', 'event_type', 'date', 'location', 'client_name', 'client_email', 'guest_count', 'budget'];
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const results: CreateEventPayload[] = [];
  for (const line of dataLines) {
    const cols = splitCsvLine(line);
    const getCol = (keys: string[]) => {
      const idx = headers.findIndex((h) => keys.includes(h));
      return idx >= 0 ? cols[idx] ?? '' : '';
    };
    const name = getCol(['name', 'event', 'event_name', 'title']);
    if (!name) continue;
    const gc = Number.parseInt(getCol(['guest_count', 'guests']), 10);
    const b = Number.parseFloat(getCol(['budget', 'total_budget']));
    const email = getCol(['client_email', 'email']);

    results.push({
      name,
      event_type: getCol(['event_type', 'type']) || 'Wedding',
      date: getCol(['date', 'event_date']) || null,
      location: getCol(['location', 'venue']) || null,
      client_name: getCol(['client_name', 'client']) || null,
      client_email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '',
      ...(Number.isFinite(gc) && gc >= 0 ? { guest_count: gc } : {}),
      ...(Number.isFinite(b) && b >= 0 ? { budget: b } : {}),
      pipeline_stage: 'prospect',
    });
  }
  return results;
}

export function ImportEventsModal({ onClose, onImport }: ImportEventsModalProps) {
  const [rawText, setRawText] = useState(
    'name,event_type,date,location,client_name,client_email,guest_count,budget\nAutumn Gala,Gala,2026-10-22,The Plaza NYC,Elena Vance,elena@vance.co,180,42000'
  );
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result);
        setError(null);
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    let rows: CreateEventPayload[] = [];
    try {
      rows = parseImportRows(rawText);
    } catch {
      setError('Invalid CSV or JSON syntax.');
      return;
    }
    if (rows.length === 0) {
      setError('No valid event rows found. Include at least an event name.');
      return;
    }

    setImporting(true);
    const count = await onImport(rows);
    setImporting(false);
    if (count > 0) {
      onClose();
    } else {
      setError('Import failed. Ensure you are signed in as a planner.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0d0d14] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Import Prospects / Events</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-zinc-400">Upload a `.csv` or `.json` file, or paste rows below:</p>
            <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200">
              Choose File
              <input type="file" accept=".csv,.json,text/csv,application/json" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full rounded-xl bg-black/50 border border-white/10 p-3 font-mono text-[11px] text-zinc-200 focus:outline-none focus:border-indigo-500/60"
          />

          <div className="flex justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={importing}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white disabled:opacity-50"
            >
              {importing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              Import Events
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
