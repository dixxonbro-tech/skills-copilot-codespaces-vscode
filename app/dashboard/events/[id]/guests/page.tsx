'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Plus,
  Mail,
  Upload,
  Music,
  Heart,
  Trash2,
  Download,
  Printer,
  AlertTriangle,
  Sparkles,
  CheckSquare,
  Square,
  LayoutGrid,
  Utensils,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useEvents } from '@/hooks/useEvents';
import { supabase } from '@/lib/supabase';
import { isDemoModeClient } from '@/lib/demo-data';
import DashboardSectionHeader from '@/components/ui/DashboardSectionHeader';
import AddGuestSlideOver from '@/components/guests/AddGuestSlideOver';
import GuestImportModal, { type ParsedGuestImportRow } from '@/components/guests/GuestImportModal';

export interface Guest {
  id: string;
  event_id: string;
  name: string;
  email: string;
  phone: string;
  status: 'confirmed' | 'pending' | 'declined' | 'waitlist';
  meal: 'standard' | 'vegetarian' | 'vegan' | 'gluten-free' | 'kosher' | 'halal';
  plus_one: boolean;
  plus_one_name?: string;
  table_number?: number;
  group_name: string;
  notes?: string;
}

interface MusicRequest {
  id: string;
  event_id?: string;
  song: string;
  artist: string;
  requested_by: string;
  category: 'Must Play' | 'If Possible' | 'Do Not Play';
  votes: number;
  has_voted: boolean;
}

const DEMO_GUESTS_SEED: Omit<Guest, 'event_id'>[] = [
  { id: 'dg-1', name: 'Evelyn & Marcus Vance', email: 'evelyn.vance@example.com', phone: '555-0101', status: 'confirmed', meal: 'standard', plus_one: true, plus_one_name: 'Marcus Vance', table_number: 1, group_name: 'VIP / Host Table', notes: 'Front row reserved' },
  { id: 'dg-2', name: 'Elena Rostova', email: 'elena.r@example.com', phone: '555-0102', status: 'confirmed', meal: 'vegan', plus_one: false, table_number: 1, group_name: 'Bride Family', notes: 'Severe tree nut allergy' },
  { id: 'dg-3', name: 'Devon Brooks', email: 'dbrooks@example.com', phone: '555-0103', status: 'confirmed', meal: 'gluten-free', plus_one: true, plus_one_name: 'Claire Brooks', table_number: 2, group_name: 'Executive', notes: 'Celiac safe meal' },
  { id: 'dg-4', name: 'Priya Patel', email: 'priya@example.com', phone: '555-0104', status: 'confirmed', meal: 'vegetarian', plus_one: false, table_number: 2, group_name: 'College Friends' },
  { id: 'dg-5', name: 'Noah Sterling', email: 'noah.s@example.com', phone: '555-0105', status: 'pending', meal: 'standard', plus_one: true, plus_one_name: 'Guest TBD', group_name: 'Groom Family', notes: 'Awaiting flight confirmation' },
  { id: 'dg-6', name: 'Hannah Lin', email: 'hannah.lin@example.com', phone: '555-0106', status: 'pending', meal: 'halal', plus_one: false, group_name: 'Work Colleagues' },
  { id: 'dg-7', name: 'Lucas Meyer', email: 'lucas.m@example.com', phone: '555-0107', status: 'declined', meal: 'standard', plus_one: false, group_name: 'Work Colleagues', notes: 'Out of country' },
  { id: 'dg-8', name: 'Simone Laurent', email: 'simone@example.com', phone: '555-0108', status: 'waitlist', meal: 'kosher', plus_one: false, group_name: 'VIP / Press' },
];

const DEMO_MUSIC_SEED: MusicRequest[] = [
  { id: 'dm-1', song: 'September', artist: 'Earth, Wind & Fire', requested_by: 'Evelyn Vance', category: 'Must Play', votes: 14, has_voted: true },
  { id: 'dm-2', song: 'Golden Hour', artist: 'JVKE', requested_by: 'Elena Rostova', category: 'Must Play', votes: 9, has_voted: false },
  { id: 'dm-3', song: 'Levitating', artist: 'Dua Lipa', requested_by: 'Priya Patel', category: 'If Possible', votes: 7, has_voted: false },
  { id: 'dm-4', song: 'Chicken Dance', artist: 'Traditional', requested_by: 'Host Couple', category: 'Do Not Play', votes: 0, has_voted: false },
];

const MEAL_BADGES: Record<string, string> = {
  standard: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  vegetarian: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  vegan: 'bg-green-500/10 text-green-400 border-green-500/20',
  'gluten-free': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  kosher: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  halal: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
};

const STATUS_STYLE: Record<Guest['status'], { label: string; cls: string }> = {
  confirmed: { label: 'Confirmed', cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' },
  pending: { label: 'Pending', cls: 'bg-amber-500/10 text-amber-400 border-amber-500/25' },
  declined: { label: 'Declined', cls: 'bg-rose-500/10 text-rose-400 border-rose-500/25' },
  waitlist: { label: 'Waitlist', cls: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25' },
};

const CATEGORIES = ['Must Play', 'If Possible', 'Do Not Play'] as const;
const CATEGORY_STYLES: Record<string, string> = {
  'Must Play': 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  'If Possible': 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
  'Do Not Play': 'text-rose-400 bg-rose-500/10 border-rose-500/20',
};

type GuestsTab = 'all' | 'confirmed' | 'pending' | 'declined' | 'waitlist' | 'music';

function normalizeMeal(raw: string): Guest['meal'] {
  const v = raw.toLowerCase().trim();
  if (v.includes('vegan')) return 'vegan';
  if (v.includes('vegetarian') || v === 'veg') return 'vegetarian';
  if (v.includes('gluten') || v === 'gf') return 'gluten-free';
  if (v.includes('kosher')) return 'kosher';
  if (v.includes('halal')) return 'halal';
  return 'standard';
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function csvCell(value: unknown): string {
  const s = String(value ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }
  } catch {
    // Non-blocking fallback
  }
  return headers;
}

export default function EventGuestsPage() {
  const params = useParams<{ id?: string }>();
  const { activeEventId, addToast } = useAppStore();
  const { events } = useEvents();

  const routeEventId = typeof params?.id === 'string' ? params.id : '';
  const eventId = routeEventId || activeEventId || events[0]?.id || 'demo-event-1';
  const activeEvent = useMemo(
    () => events.find((e) => e.id === eventId) ?? events[0] ?? null,
    [events, eventId]
  );

  const CAPACITY = activeEvent?.guestCount && activeEvent.guestCount > 0 ? activeEvent.guestCount : 150;

  const [guests, setGuests] = useState<Guest[]>([]);
  const [requests, setRequests] = useState<MusicRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);

  const [activeTab, setActiveTab] = useState<GuestsTab>('all');
  const [search, setSearch] = useState('');
  const [mealFilter, setMealFilter] = useState<string>('all');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [seatingFilter, setSeatingFilter] = useState<'all' | 'seated' | 'unseated'>('all');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTableInput, setBulkTableInput] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);

  // Music request inline add state
  const [newSong, setNewSong] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [newCategory, setNewCategory] = useState<MusicRequest['category']>('Must Play');
  const [musicFilter, setMusicFilter] = useState('All');

  const persistDemoGuests = useCallback((next: Guest[]) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(`upque_demo_guests_${eventId}`, JSON.stringify(next));
    } catch { /* ignore */ }
  }, [eventId]);

  const persistDemoMusic = useCallback((next: MusicRequest[]) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(`upque_demo_music_${eventId}`, JSON.stringify(next));
    } catch { /* ignore */ }
  }, [eventId]);

  const loadData = useCallback(async () => {
    const isDemo = isDemoModeClient();
    const headers = await getAuthHeaders();
    const hasToken = Boolean(headers.Authorization);

    if (isDemo || !hasToken) {
      setDemoMode(true);
      let loadedGuests: Guest[] = DEMO_GUESTS_SEED.map((g) => ({ ...g, event_id: eventId }));
      let loadedMusic: MusicRequest[] = [...DEMO_MUSIC_SEED];
      if (typeof window !== 'undefined') {
        try {
          const savedG = localStorage.getItem(`upque_demo_guests_${eventId}`);
          if (savedG) loadedGuests = JSON.parse(savedG) as Guest[];
          const savedM = localStorage.getItem(`upque_demo_music_${eventId}`);
          if (savedM) loadedMusic = JSON.parse(savedM) as MusicRequest[];
        } catch { /* ignore */ }
      }
      setGuests(loadedGuests);
      setRequests(loadedMusic);
      setLoading(false);
      return;
    }

    setDemoMode(false);
    try {
      const [gRes, mRes] = await Promise.all([
        fetch(`/api/guests?event_id=${encodeURIComponent(eventId)}`, { headers }),
        fetch(`/api/music-requests?event_id=${encodeURIComponent(eventId)}`, { headers }),
      ]);
      if (gRes.ok) {
        const gData = await gRes.json();
        setGuests(Array.isArray(gData.guests) ? gData.guests : []);
      }
      if (mRes.ok) {
        const mData = await mRes.json();
        setRequests(Array.isArray(mData.requests) ? mData.requests : []);
      }
    } catch {
      addToast('Failed to load event roster.', 'error');
    } finally {
      setLoading(false);
    }
  }, [eventId, addToast]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!active) return;
      await loadData();
    };
    void run();
    return () => { active = false; };
  }, [loadData]);

  // Derived stats
  const confirmedGuests = useMemo(() => guests.filter((g) => g.status === 'confirmed'), [guests]);
  const confirmedHeadcount = useMemo(
    () => confirmedGuests.reduce((sum, g) => sum + 1 + (g.plus_one ? 1 : 0), 0),
    [confirmedGuests]
  );
  const pendingCount = useMemo(() => guests.filter((g) => g.status === 'pending').length, [guests]);
  const declinedCount = useMemo(() => guests.filter((g) => g.status === 'declined').length, [guests]);
  const waitlistCount = useMemo(() => guests.filter((g) => g.status === 'waitlist').length, [guests]);
  const unseatedConfirmed = useMemo(
    () => confirmedGuests.filter((g) => !g.table_number).length,
    [confirmedGuests]
  );
  const allergyCount = useMemo(
    () => guests.filter((g) => /allerg|celiac|nut|dairy|shellfish|soy/i.test(g.notes ?? '')).length,
    [guests]
  );
  const capacityPct = Math.min(100, Math.round((confirmedHeadcount / CAPACITY) * 100));

  const groups = useMemo(() => {
    const set = new Set<string>();
    guests.forEach((g) => {
      if (g.group_name?.trim()) set.add(g.group_name.trim());
    });
    return Array.from(set).sort();
  }, [guests]);

  const mealCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    confirmedGuests.forEach((g) => {
      counts[g.meal] = (counts[g.meal] ?? 0) + 1;
    });
    return counts;
  }, [confirmedGuests]);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (activeTab !== 'all' && activeTab !== 'music' && g.status !== activeTab) return false;
      if (mealFilter !== 'all' && g.meal !== mealFilter) return false;
      if (groupFilter !== 'all' && g.group_name !== groupFilter) return false;
      if (seatingFilter === 'seated' && !g.table_number) return false;
      if (seatingFilter === 'unseated' && Boolean(g.table_number)) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.email.toLowerCase().includes(q) ||
        g.phone.toLowerCase().includes(q) ||
        (g.group_name ?? '').toLowerCase().includes(q) ||
        (g.plus_one_name ?? '').toLowerCase().includes(q) ||
        (g.notes ?? '').toLowerCase().includes(q) ||
        (g.table_number ? `table ${g.table_number}`.includes(q) || String(g.table_number) === q : false)
      );
    });
  }, [guests, activeTab, mealFilter, groupFilter, seatingFilter, search]);

  // Actions
  const handleStatusChange = async (id: string, nextStatus: Guest['status']) => {
    setGuests((prev) => {
      const updated = prev.map((g) => (g.id === id ? { ...g, status: nextStatus } : g));
      if (demoMode) persistDemoGuests(updated);
      return updated;
    });
    if (demoMode) {
      addToast(`RSVP updated to ${nextStatus}`, 'success');
      return;
    }
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/guests', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ id, status: nextStatus }),
      });
      if (!res.ok) throw new Error('Update failed');
      addToast(`RSVP updated to ${nextStatus}`, 'success');
    } catch {
      addToast('Failed to sync RSVP update.', 'error');
      void loadData();
    }
  };

  const handleTableChange = async (id: string, rawVal: string) => {
    const parsed = rawVal.trim() === '' ? null : parseInt(rawVal.replace(/\D/g, ''), 10);
    const tableNumber = parsed && parsed > 0 ? parsed : undefined;
    setGuests((prev) => {
      const updated = prev.map((g) => (g.id === id ? { ...g, table_number: tableNumber } : g));
      if (demoMode) persistDemoGuests(updated);
      return updated;
    });
    if (demoMode) return;
    try {
      const headers = await getAuthHeaders();
      await fetch('/api/guests', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ id, table_number: tableNumber ?? null }),
      });
    } catch {
      addToast('Failed to save table assignment.', 'error');
    }
  };

  const handleDeleteGuest = async (id: string, name: string) => {
    setGuests((prev) => {
      const updated = prev.filter((g) => g.id !== id);
      if (demoMode) persistDemoGuests(updated);
      return updated;
    });
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    if (demoMode) {
      addToast(`Removed ${name}`, 'info');
      return;
    }
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/guests?id=${encodeURIComponent(id)}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Delete failed');
      addToast(`Removed ${name}`, 'info');
    } catch {
      addToast('Could not remove guest.', 'error');
      void loadData();
    }
  };

  const handleBulkStatus = async (status: Guest['status']) => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setGuests((prev) => {
      const updated = prev.map((g) => (ids.includes(g.id) ? { ...g, status } : g));
      if (demoMode) persistDemoGuests(updated);
      return updated;
    });
    setSelectedIds([]);
    if (!demoMode) {
      const headers = await getAuthHeaders();
      await Promise.all(
        ids.map((id) =>
          fetch('/api/guests', { method: 'PATCH', headers, body: JSON.stringify({ id, status }) })
        )
      );
    }
    addToast(`Updated ${ids.length} guest${ids.length === 1 ? '' : 's'} to ${status}`, 'success');
  };

  const handleBulkAssignTable = async () => {
    const tbl = parseInt(bulkTableInput.replace(/\D/g, ''), 10);
    if (!tbl || tbl < 1 || selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setGuests((prev) => {
      const updated = prev.map((g) => (ids.includes(g.id) ? { ...g, table_number: tbl } : g));
      if (demoMode) persistDemoGuests(updated);
      return updated;
    });
    setSelectedIds([]);
    setBulkTableInput('');
    if (!demoMode) {
      const headers = await getAuthHeaders();
      await Promise.all(
        ids.map((id) =>
          fetch('/api/guests', { method: 'PATCH', headers, body: JSON.stringify({ id, table_number: tbl }) })
        )
      );
    }
    addToast(`Assigned ${ids.length} guests to Table ${tbl}`, 'success');
  };

  const handleAddSingleGuest = async (g: {
    name: string;
    email: string;
    phone: string;
    meal: string;
    plusOne: boolean;
    plusOneName: string;
    table: string;
    notes: string;
  }) => {
    const parsedTable = parseInt(g.table.replace(/\D/g, ''), 10);
    const payload = {
      event_id: eventId,
      name: g.name.trim(),
      email: g.email.trim(),
      phone: g.phone.trim(),
      status: 'pending' as const,
      meal: normalizeMeal(g.meal),
      plus_one: Boolean(g.plusOne),
      plus_one_name: g.plusOneName.trim(),
      table_number: Number.isFinite(parsedTable) && parsedTable > 0 ? parsedTable : undefined,
      group_name: 'General',
      notes: g.notes.trim(),
    };

    if (demoMode) {
      const created: Guest = { ...payload, id: `demo-${Date.now()}` };
      setGuests((prev) => {
        const updated = [created, ...prev];
        persistDemoGuests(updated);
        return updated;
      });
      return;
    }

    const headers = await getAuthHeaders();
    const res = await fetch('/api/guests', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.guest) setGuests((prev) => [data.guest, ...prev]);
    } else {
      addToast('Saved locally; server sync returned an error.', 'warning');
    }
  };

  const handleBulkImport = async (rows: ParsedGuestImportRow[]): Promise<boolean> => {
    if (rows.length === 0) return false;
    if (demoMode) {
      const stamp = Date.now();
      const created: Guest[] = rows.map((r, i) => ({
        id: `imp-${stamp}-${i}`,
        event_id: eventId,
        name: r.name,
        email: r.email,
        phone: r.phone,
        status: r.status,
        meal: r.meal,
        plus_one: r.plus_one,
        plus_one_name: r.plus_one_name,
        table_number: r.table_number,
        group_name: r.group_name || 'General',
        notes: r.notes,
      }));
      setGuests((prev) => {
        const updated = [...created, ...prev];
        persistDemoGuests(updated);
        return updated;
      });
      addToast(`Imported ${created.length} guests into demo roster`, 'success');
      return true;
    }

    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/guests', {
        method: 'POST',
        headers,
        body: JSON.stringify({ event_id: eventId, guests: rows }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'Import failed.', 'error');
        return false;
      }
      const data = await res.json();
      const inserted = Array.isArray(data.guests) ? data.guests : [];
      setGuests((prev) => [...inserted, ...prev]);
      addToast(`Imported ${data.importedCount ?? inserted.length} guests`, 'success');
      return true;
    } catch {
      addToast('Network error during guest import.', 'error');
      return false;
    }
  };

  const handleExportCSV = () => {
    const header = ['Name', 'Email', 'Phone', 'Status', 'Meal', 'Plus One', 'Plus One Name', 'Table', 'Group', 'Notes'];
    const lines = [
      header.map(csvCell).join(','),
      ...filteredGuests.map((g) =>
        [
          g.name,
          g.email,
          g.phone,
          g.status,
          g.meal,
          g.plus_one ? 'Yes' : 'No',
          g.plus_one_name ?? '',
          g.table_number ?? '',
          g.group_name,
          g.notes ?? '',
        ]
          .map(csvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeEvent?.name ?? 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-guests.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast(`Exported ${filteredGuests.length} guests to CSV`, 'success');
  };

  const handlePrintRoster = () => {
    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) {
      addToast('Pop-up blocked — allow pop-ups to print roster.', 'warning');
      return;
    }
    const rowsHtml = filteredGuests
      .map(
        (g) => `
        <tr>
          <td>${escapeHtml(g.name)}${g.plus_one ? ` (+1${g.plus_one_name ? `: ${escapeHtml(g.plus_one_name)}` : ''})` : ''}</td>
          <td>${escapeHtml(g.status.toUpperCase())}</td>
          <td>${g.table_number ? `Table ${g.table_number}` : 'Unseated'}</td>
          <td>${escapeHtml(g.meal)}</td>
          <td>${escapeHtml(g.group_name || 'General')}</td>
          <td>${escapeHtml(g.notes || '')}</td>
        </tr>`
      )
      .join('');

    win.document.write(`<!doctype html><html><head><title>${escapeHtml(activeEvent?.name ?? 'Event')} — Guest Roster</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 28px; color: #111827; }
        h1 { margin: 0 0 4px; font-size: 20px; }
        p { margin: 0 0 18px; color: #4b5563; font-size: 12px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border-bottom: 1px solid #e5e7eb; padding: 8px 6px; text-align: left; }
        th { background: #f9fafb; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #6b7280; }
      </style></head><body>
      <h1>${escapeHtml(activeEvent?.name ?? 'Event')} — Check-In &amp; Catering Roster</h1>
      <p>Confirmed Headcount: ${confirmedHeadcount} / ${CAPACITY} • Total Records Shown: ${filteredGuests.length} • Dietary Alerts: ${allergyCount}</p>
      <table><thead><tr><th>Guest (+1)</th><th>RSVP</th><th>Table</th><th>Meal</th><th>Group</th><th>Dietary / Notes</th></tr></thead>
      <tbody>${rowsHtml}</tbody></table>
      <script>window.onload = () => window.print();</script></body></html>`);
    win.document.close();
  };

  const handleChasePending = () => {
    if (pendingCount === 0) {
      addToast('All guests have already responded.', 'info');
      return;
    }
    const pendingEmails = guests
      .filter((g) => g.status === 'pending' && g.email)
      .map((g) => g.email)
      .join(', ');
    if (pendingEmails && typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(pendingEmails);
    }
    addToast(
      `Queued RSVP reminder for ${pendingCount} pending guests${pendingEmails ? ' (emails copied)' : ''}.`,
      'success'
    );
  };

  // Music request actions
  const handleAddMusic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSong.trim() || !newArtist.trim()) return;
    if (demoMode) {
      const item: MusicRequest = {
        id: `dm-${Date.now()}`,
        event_id: eventId,
        song: newSong.trim(),
        artist: newArtist.trim(),
        requested_by: 'Event Planner',
        category: newCategory,
        votes: 1,
        has_voted: true,
      };
      setRequests((prev) => {
        const updated = [item, ...prev];
        persistDemoMusic(updated);
        return updated;
      });
      setNewSong('');
      setNewArtist('');
      addToast('Song added to playlist requests', 'success');
      return;
    }
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/music-requests', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          event_id: eventId,
          song: newSong.trim(),
          artist: newArtist.trim(),
          requested_by: 'Event Planner',
          category: newCategory,
          votes: 1,
          has_voted: true,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.request) setRequests((prev) => [data.request, ...prev]);
        setNewSong('');
        setNewArtist('');
        addToast('Song request saved', 'success');
      } else {
        addToast('Could not add song request.', 'error');
      }
    } catch {
      addToast('Network error adding song.', 'error');
    }
  };

  const handleToggleVote = async (reqItem: MusicRequest) => {
    const hasVoted = !reqItem.has_voted;
    const nextVotes = hasVoted ? reqItem.votes + 1 : Math.max(0, reqItem.votes - 1);
    setRequests((prev) => {
      const updated = prev.map((r) => (r.id === reqItem.id ? { ...r, votes: nextVotes, has_voted: hasVoted } : r));
      if (demoMode) persistDemoMusic(updated);
      return updated;
    });
    if (demoMode) return;
    const headers = await getAuthHeaders();
    await fetch('/api/music-requests', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ id: reqItem.id, votes: nextVotes, has_voted: hasVoted }),
    });
  };

  const handleChangeMusicCategory = async (id: string, category: MusicRequest['category']) => {
    setRequests((prev) => {
      const updated = prev.map((r) => (r.id === id ? { ...r, category } : r));
      if (demoMode) persistDemoMusic(updated);
      return updated;
    });
    if (demoMode) return;
    const headers = await getAuthHeaders();
    await fetch('/api/music-requests', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ id, category }),
    });
  };

  const handleDeleteMusic = async (id: string) => {
    setRequests((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      if (demoMode) persistDemoMusic(updated);
      return updated;
    });
    if (demoMode) return;
    const headers = await getAuthHeaders();
    await fetch(`/api/music-requests?id=${encodeURIComponent(id)}`, { method: 'DELETE', headers });
  };

  const allSelected =
    filteredGuests.length > 0 && filteredGuests.every((g) => selectedIds.includes(g.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredGuests.map((g) => g.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const filteredMusic = requests.filter((r) => musicFilter === 'All' || r.category === musicFilter);

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-10">
      <DashboardSectionHeader
        icon={Users}
        iconColor="text-indigo-400"
        title="Guests & RSVPs"
        subtitle={`${activeEvent?.name ?? 'Active Event'} • ${confirmedHeadcount} / ${CAPACITY} confirmed headcount (${capacityPct}% capacity)`}
        badge={demoMode ? 'Demo Sandbox' : `${guests.length} Records`}
        actions={
          <>
            <button
              onClick={() => setIsImportOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b0b10] hover:bg-white/5 border border-white/10 text-zinc-200 text-xs font-bold transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-indigo-400" />
              Bulk Import CSV
            </button>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b0b10] hover:bg-white/5 border border-white/10 text-zinc-300 text-xs font-bold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              onClick={handlePrintRoster}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b0b10] hover:bg-white/5 border border-white/10 text-zinc-300 text-xs font-bold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Roster
            </button>
            <button
              onClick={handleChasePending}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-300 text-xs font-bold transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              Chase Pending ({pendingCount})
            </button>
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-500/20 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Guest
            </button>
          </>
        }
        tabs={[
          { id: 'all', label: 'All Guests', badge: guests.length },
          { id: 'confirmed', label: 'Confirmed', icon: CheckCircle2, badge: confirmedGuests.length },
          { id: 'pending', label: 'Pending', icon: Clock, badge: pendingCount },
          { id: 'declined', label: 'Declined', icon: XCircle, badge: declinedCount },
          { id: 'waitlist', label: 'Waitlist', badge: waitlistCount },
          { id: 'music', label: 'Song Requests', icon: Music, badge: requests.length },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabRight={
          <Link
            href={`/dashboard/events/${eventId}/floor-plan`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold text-indigo-300 hover:text-white bg-indigo-500/10 border border-indigo-500/25 transition-colors"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Open Floor Plan ({unseatedConfirmed} unseated)
          </Link>
        }
      />

      {/* Compact KPI & Dietary Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#0b0b10] border border-white/10 rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            <span>Confirmed Headcount</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">{confirmedHeadcount}</span>
            <span className="text-xs text-zinc-500">/ {CAPACITY} seats</span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${capacityPct}%` }} />
          </div>
        </div>

        <div className="bg-[#0b0b10] border border-white/10 rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            <span>Awaiting &amp; Waitlist</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">{pendingCount}</span>
            <span className="text-xs text-zinc-500">pending • {waitlistCount} waitlist</span>
          </div>
          <p className="mt-2 text-[11px] text-zinc-500">Send gentle RSVP reminders from header</p>
        </div>

        <div className="bg-[#0b0b10] border border-white/10 rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            <span>Seating Assignment</span>
            <LayoutGrid className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white">{confirmedGuests.length - unseatedConfirmed}</span>
            <span className="text-xs text-zinc-500">seated • {unseatedConfirmed} unseated</span>
          </div>
          <p className="mt-2 text-[11px] text-zinc-500">Synced live with Floor Plan tables</p>
        </div>

        <div className="bg-[#0b0b10] border border-white/10 rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            <span>Catering &amp; Allergies</span>
            <Utensils className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {Object.entries(mealCounts).length === 0 ? (
              <span className="text-xs text-zinc-500">No confirmed meals yet</span>
            ) : (
              Object.entries(mealCounts).map(([meal, cnt]) => (
                <span key={meal} className={`px-2 py-0.5 rounded-md text-[10px] font-bold border capitalize ${MEAL_BADGES[meal] ?? MEAL_BADGES.standard}`}>
                  {meal}: {cnt}
                </span>
              ))
            )}
          </div>
          {allergyCount > 0 && (
            <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-amber-300">
              <AlertTriangle className="w-3 h-3" /> {allergyCount} dietary / allergy notes flagged
            </p>
          )}
        </div>
      </div>

      {activeTab === 'music' ? (
        <div className="bg-[#0b0b10] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-white flex items-center gap-2">
                <Music className="w-4 h-4 text-indigo-400" /> Client &amp; Guest Song Requests
              </h2>
              <p className="text-xs text-zinc-400">Synced with the DJ Booth crate and client portal</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['All', ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setMusicFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                    musicFilter === cat
                      ? 'bg-indigo-600/25 border-indigo-400/50 text-white'
                      : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddMusic} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-black/40 border border-white/10 rounded-xl p-3">
            <input
              type="text"
              value={newSong}
              onChange={(e) => setNewSong(e.target.value)}
              placeholder="Song title…"
              className="sm:col-span-4 bg-[#0b0b10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500/50"
            />
            <input
              type="text"
              value={newArtist}
              onChange={(e) => setNewArtist(e.target.value)}
              placeholder="Artist…"
              className="sm:col-span-4 bg-[#0b0b10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500/50"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as MusicRequest['category'])}
              className="sm:col-span-2 bg-[#0b0b10] border border-white/10 rounded-lg px-2.5 py-2 text-xs text-zinc-200 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button
              type="submit"
              className="sm:col-span-2 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
            >
              + Add Song
            </button>
          </form>

          <div className="divide-y divide-white/5">
            {filteredMusic.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-500">No song requests in this category.</div>
            ) : (
              filteredMusic.map((r) => (
                <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{r.song}</p>
                    <p className="text-xs text-zinc-400">
                      {r.artist} • Requested by <span className="text-zinc-300">{r.requested_by || 'Guest'}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={r.category}
                      onChange={(e) => void handleChangeMusicCategory(r.id, e.target.value as MusicRequest['category'])}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold border bg-black/40 focus:outline-none ${CATEGORY_STYLES[r.category] ?? ''}`}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c} className="bg-[#0b0b10] text-zinc-200">{c}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => void handleToggleVote(r)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                        r.has_voted
                          ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                          : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${r.has_voted ? 'fill-rose-400' : ''}`} />
                      {r.votes}
                    </button>
                    <button
                      onClick={() => void handleDeleteMusic(r.id)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Delete song request"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="bg-[#0b0b10] border border-white/10 rounded-2xl overflow-hidden">
          {/* Search & Filter Toolbar */}
          <div className="p-3.5 border-b border-white/10 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search guest, email, group, allergy, or table #…"
                className="w-full bg-black/50 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <select
              value={mealFilter}
              onChange={(e) => setMealFilter(e.target.value)}
              className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none"
            >
              <option value="all">All Meals</option>
              <option value="standard">Standard</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="gluten-free">Gluten-Free</option>
              <option value="kosher">Kosher</option>
              <option value="halal">Halal</option>
            </select>

            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none"
            >
              <option value="all">All Groups</option>
              {groups.map((grp) => (
                <option key={grp} value={grp}>{grp}</option>
              ))}
            </select>

            <select
              value={seatingFilter}
              onChange={(e) => setSeatingFilter(e.target.value as 'all' | 'seated' | 'unseated')}
              className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none"
            >
              <option value="all">All Seating</option>
              <option value="seated">Seated Only</option>
              <option value="unseated">Unseated Only</option>
            </select>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 && (
            <div className="px-4 py-2.5 bg-indigo-500/10 border-b border-indigo-500/25 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-200">
                {selectedIds.length} guest{selectedIds.length === 1 ? '' : 's'} selected
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => void handleBulkStatus('confirmed')}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold hover:bg-emerald-500/30"
                >
                  Mark Confirmed
                </button>
                <button
                  onClick={() => void handleBulkStatus('pending')}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-bold hover:bg-amber-500/30"
                >
                  Mark Pending
                </button>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={bulkTableInput}
                    onChange={(e) => setBulkTableInput(e.target.value)}
                    placeholder="Tbl #"
                    className="w-16 bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                  />
                  <button
                    onClick={() => void handleBulkAssignTable()}
                    className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500"
                  >
                    Assign Table
                  </button>
                </div>
                <button
                  onClick={() => setSelectedIds([])}
                  className="px-2 py-1 text-xs text-zinc-400 hover:text-white"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Guest Table */}
          {loading ? (
            <div className="py-12 text-center text-xs text-zinc-500">Loading event roster…</div>
          ) : filteredGuests.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-3">
              <Sparkles className="w-7 h-7 text-indigo-400 mx-auto" />
              <p className="text-sm font-bold text-white">No matching guests found</p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Add guests one-by-one or paste/upload a CSV or Excel sheet using Bulk Import CSV.
              </p>
              <div className="flex justify-center gap-2 pt-1">
                <button
                  onClick={() => setIsImportOpen(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white"
                >
                  Bulk Import CSV
                </button>
                <button
                  onClick={() => setIsAddOpen(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
                >
                  + Add Guest
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-black/30 text-[10px] font-black uppercase tracking-widest text-zinc-500">
                    <th className="py-2.5 pl-4 pr-2 w-8">
                      <button onClick={toggleSelectAll} className="text-zinc-400 hover:text-white" aria-label="Select all">
                        {allSelected ? <CheckSquare className="w-4 h-4 text-indigo-400" /> : <Square className="w-4 h-4" />}
                      </button>
                    </th>
                    <th className="py-2.5 px-3">Guest &amp; Contact</th>
                    <th className="py-2.5 px-3">RSVP Status</th>
                    <th className="py-2.5 px-3">Meal &amp; Notes</th>
                    <th className="py-2.5 px-3">+1 Companion</th>
                    <th className="py-2.5 px-3">Table #</th>
                    <th className="py-2.5 pl-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  {filteredGuests.map((guest) => {
                    const checked = selectedIds.includes(guest.id);
                    const hasAllergy = /allerg|celiac|nut|dairy|shellfish|soy/i.test(guest.notes ?? '');
                    return (
                      <tr key={guest.id} className={`hover:bg-white/[0.025] transition-colors ${checked ? 'bg-indigo-500/5' : ''}`}>
                        <td className="py-3 pl-4 pr-2">
                          <button onClick={() => toggleSelectOne(guest.id)} className="text-zinc-400 hover:text-white">
                            {checked ? <CheckSquare className="w-4 h-4 text-indigo-400" /> : <Square className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white">{guest.name}</span>
                            {guest.group_name && (
                              <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] text-zinc-400 font-semibold">
                                {guest.group_name}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">
                            {guest.email || 'No email'} {guest.phone ? `• ${guest.phone}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <select
                            value={guest.status}
                            onChange={(e) => void handleStatusChange(guest.id, e.target.value as Guest['status'])}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold border bg-black/40 focus:outline-none ${STATUS_STYLE[guest.status].cls}`}
                          >
                            <option value="confirmed" className="bg-[#0b0b10] text-emerald-400">Confirmed</option>
                            <option value="pending" className="bg-[#0b0b10] text-amber-400">Pending</option>
                            <option value="declined" className="bg-[#0b0b10] text-rose-400">Declined</option>
                            <option value="waitlist" className="bg-[#0b0b10] text-indigo-400">Waitlist</option>
                          </select>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border capitalize ${MEAL_BADGES[guest.meal] ?? MEAL_BADGES.standard}`}>
                            {guest.meal}
                          </span>
                          {guest.notes && (
                            <p className={`mt-1 text-[11px] truncate max-w-[200px] ${hasAllergy ? 'text-amber-300 font-semibold' : 'text-zinc-500'}`} title={guest.notes}>
                              {hasAllergy ? '⚠ ' : ''}{guest.notes}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 text-zinc-300">
                          {guest.plus_one ? (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[11px] font-semibold">
                              +1 {guest.plus_one_name ? `(${guest.plus_one_name})` : 'Confirmed'}
                            </span>
                          ) : (
                            <span className="text-zinc-600">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <input
                            type="number"
                            min={1}
                            max={999}
                            value={guest.table_number ?? ''}
                            onChange={(e) => void handleTableChange(guest.id, e.target.value)}
                            placeholder="—"
                            className="w-16 bg-black/50 border border-white/10 focus:border-indigo-500/50 rounded-lg px-2 py-1 text-xs text-center text-white focus:outline-none"
                          />
                        </td>
                        <td className="py-3 pl-3 pr-4 text-right">
                          <button
                            onClick={() => void handleDeleteGuest(guest.id, guest.name)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            title="Remove guest"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <AddGuestSlideOver
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAdded={handleAddSingleGuest}
      />

      <GuestImportModal
        open={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImport={handleBulkImport}
      />
    </div>
  );
}
