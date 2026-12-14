'use client';

/**
 * GlobalSearch — command-palette style search across Events, Tasks, Vendors, CRM.
 * Opens with ⌘K / Ctrl+K or by clicking the search bar.
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  Search, X, Calendar, ClipboardList, Package, Users,
  ArrowRight, Loader2, Command,
} from 'lucide-react';
import { getSupabase } from '@/lib/supabase';

// ── Result types ───────────────────────────────────────────────────────────────

type ResultCategory = 'event' | 'task' | 'vendor' | 'crm';

interface SearchResult {
  id: string;
  category: ResultCategory;
  title: string;
  subtitle: string;
  href: string;
}

// ── Category config ────────────────────────────────────────────────────────────

const CATEGORY_META: Record<ResultCategory, {
  label: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
}> = {
  event:  { label: 'Events',  icon: <Calendar className="w-3.5 h-3.5" />,    color: 'text-indigo-400',  bg: 'bg-indigo-500/10'  },
  task:   { label: 'Tasks',   icon: <ClipboardList className="w-3.5 h-3.5" />, color: 'text-blue-400',    bg: 'bg-blue-500/10'    },
  vendor: { label: 'Vendors', icon: <Package className="w-3.5 h-3.5" />,      color: 'text-amber-400',   bg: 'bg-amber-500/10'   },
  crm:    { label: 'CRM',     icon: <Users className="w-3.5 h-3.5" />,        color: 'text-rose-400',    bg: 'bg-rose-500/10'    },
};

// ── Quick nav shortcuts (no query required) ────────────────────────────────────

const QUICK_LINKS = [
  { label: 'Events',    href: '/dashboard/events',     icon: <Calendar className="w-4 h-4" />,     color: 'text-indigo-400' },
  { label: 'Tasks',     href: '/dashboard/events',     icon: <ClipboardList className="w-4 h-4" />, color: 'text-blue-400'   },
  { label: 'Vendors',   href: '/dashboard/vendors',    icon: <Package className="w-4 h-4" />,       color: 'text-amber-400'  },
  { label: 'CRM',       href: '/dashboard/crm',        icon: <Users className="w-4 h-4" />,         color: 'text-rose-400'   },
  { label: 'Analytics', href: '/dashboard/analytics',  icon: <Search className="w-4 h-4" />,        color: 'text-emerald-400'},
];

// ── Highlight matching text ────────────────────────────────────────────────────

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-indigo-500/30 text-indigo-200 rounded px-0.5">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

interface GlobalSearchProps {
  /** If true the search bar trigger is shown in the header (already mounted in layout) */
  children?: React.ReactNode;
}

export default function GlobalSearch({ children }: GlobalSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── ⌘K / Ctrl+K shortcut ───────────────────────────────────────────────────
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(v => !v);
      }
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Focus input when opened
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setQuery('');
      setResults([]);
      setSelected(0);
    });
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [open]);

  // ── Search across all data sources ─────────────────────────────────────────
  const runSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setLoading(false); return; }
    setLoading(true);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();

      const term = q.trim().toLowerCase();

      if (!session) {
        // Unauthenticated — search mock data from the store
        setResults(getMockResults(term));
        return;
      }

      const token = session.access_token;
      const headers = { Authorization: `Bearer ${token}` };

      // Fire all searches in parallel
      const [eventsRes, vendorsRes, tasksRes, crmRes] = await Promise.allSettled([
        fetch(`/api/events?q=${encodeURIComponent(q)}`, { headers }),
        fetch(`/api/vendors?q=${encodeURIComponent(q)}`, { headers }),
        fetch(`/api/tasks?q=${encodeURIComponent(q)}`, { headers }),
        fetch(`/api/crm?q=${encodeURIComponent(q)}`, { headers }),
      ]);

      const combined: SearchResult[] = [];

      // Events
      if (eventsRes.status === 'fulfilled' && eventsRes.value.ok) {
        const { events = [] } = await eventsRes.value.json();
        (events as Array<{ id: string; name: string; event_type?: string; date?: string; client_name?: string }>)
          .filter(e => matchesAny(term, e.name, e.client_name ?? '', e.event_type ?? ''))
          .slice(0, 4)
          .forEach(e => combined.push({
            id: e.id, category: 'event',
            title: e.name,
            subtitle: [e.event_type, e.client_name].filter(Boolean).join(' · '),
            href: `/dashboard/events/${e.id}/portal`,
          }));
      }

      // Vendors
      if (vendorsRes.status === 'fulfilled' && vendorsRes.value.ok) {
        const { vendors = [] } = await vendorsRes.value.json();
        (vendors as Array<{ id: string; name: string; category?: string; email?: string }>)
          .filter(v => matchesAny(term, v.name, v.category ?? '', v.email ?? ''))
          .slice(0, 3)
          .forEach(v => combined.push({
            id: v.id, category: 'vendor',
            title: v.name,
            subtitle: [v.category, v.email].filter(Boolean).join(' · '),
            href: `/dashboard/vendors`,
          }));
      }

      // Tasks
      if (tasksRes.status === 'fulfilled' && tasksRes.value.ok) {
        const { tasks = [] } = await tasksRes.value.json();
        (tasks as Array<{ id: string; title: string; status?: string; event_id?: string }>)
          .filter(t => matchesAny(term, t.title, t.status ?? ''))
          .slice(0, 3)
          .forEach(t => combined.push({
            id: t.id, category: 'task',
            title: t.title,
            subtitle: t.status ?? '',
            href: t.event_id ? `/dashboard/events/${t.event_id}/timeline` : `/dashboard/events`,
          }));
      }

      // CRM
      if (crmRes.status === 'fulfilled' && crmRes.value.ok) {
        const { contacts = [] } = await crmRes.value.json();
        (contacts as Array<{ id: string; name: string; company?: string; email?: string; stage?: string }>)
          .filter(c => matchesAny(term, c.name, c.company ?? '', c.email ?? ''))
          .slice(0, 3)
          .forEach(c => combined.push({
            id: c.id, category: 'crm',
            title: c.name,
            subtitle: [c.company, c.stage].filter(Boolean).join(' · '),
            href: `/dashboard/crm`,
          }));
      }

      // If all API calls failed or returned empty, fall back to mock search
      setResults(combined.length > 0 ? combined : getMockResults(term));
    } catch (err) {
      console.error('[GlobalSearch]', err);
      setResults(getMockResults(query.trim().toLowerCase()));
    } finally {
      setLoading(false);
    }
  }, [query]);

  // Debounce search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    let cancelled = false;
    if (!query.trim()) {
      void Promise.resolve().then(() => {
        if (!cancelled) {
          setResults([]);
          setLoading(false);
        }
      });
      return () => { cancelled = true; };
    }
    void Promise.resolve().then(() => {
      if (!cancelled) setLoading(true);
    });
    debounceRef.current = setTimeout(() => runSearch(query), 280);
    return () => {
      cancelled = true;
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, runSearch]);

  // ── Keyboard navigation ─────────────────────────────────────────────────────
  function onKeyDown(e: React.KeyboardEvent) {
    const count = results.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(s => (s + 1) % count); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setSelected(s => (s - 1 + count) % count); }
    if (e.key === 'Enter' && results[selected]) navigate(results[selected].href);
  }

  function navigate(href: string) {
    setOpen(false);
    router.push(href);
  }

  // ── Group results by category ───────────────────────────────────────────────
  const grouped = useMemo(() => {
    const map = new Map<ResultCategory, SearchResult[]>();
    for (const r of results) {
      if (!map.has(r.category)) map.set(r.category, []);
      map.get(r.category)!.push(r);
    }
    return map;
  }, [results]);

  // Flat index for keyboard nav
  const flatResults = useMemo(() => results, [results]);

  let flatIdx = 0;

  return (
    <>
      {/* ── Trigger ─────────────────────────────────────────────────────────── */}
      <button
        id="global-search-trigger"
        onClick={() => setOpen(true)}
        className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors cursor-text group"
        aria-label="Open global search"
      >
        <Search className="w-4 h-4 text-zinc-400" />
        <span className="text-sm text-zinc-500 w-32 text-left">Search…</span>
        <kbd className="hidden xl:flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-bold text-zinc-600">
          <Command className="w-2.5 h-2.5" />K
        </kbd>
      </button>

      {children}

      {/* ── Modal ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.div
              key="search-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />

            {/* Panel */}
            <motion.div
              key="search-panel"
              initial={{ opacity: 0, scale: 0.97, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -12 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-[12vh] left-1/2 -translate-x-1/2 z-[101] w-full max-w-xl px-4"
            >
              <div className="rounded-2xl border border-white/10 bg-[#0d0d12]/98 backdrop-blur-2xl shadow-2xl shadow-black/70 overflow-hidden">

                {/* Input row */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.08]">
                  {loading
                    ? <Loader2 className="w-4 h-4 text-zinc-500 shrink-0 animate-spin" />
                    : <Search className="w-4 h-4 text-zinc-500 shrink-0" />
                  }
                  <input
                    ref={inputRef}
                    id="global-search-input"
                    type="text"
                    value={query}
                    onChange={e => { setQuery(e.target.value); setSelected(0); }}
                    onKeyDown={onKeyDown}
                    placeholder="Search events, tasks, vendors, contacts…"
                    className="flex-1 bg-transparent border-none outline-none text-[15px] text-white placeholder:text-zinc-600 caret-indigo-400"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  {query && (
                    <button onClick={() => setQuery('')} className="text-zinc-600 hover:text-zinc-400 transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <kbd className="hidden sm:flex shrink-0 items-center gap-0.5 px-1.5 py-1 rounded bg-white/5 border border-white/10 text-[10px] font-bold text-zinc-600 cursor-pointer" onClick={() => setOpen(false)}>
                    ESC
                  </kbd>
                </div>

                {/* Results / empty states */}
                <div className="max-h-[60vh] overflow-y-auto overscroll-contain">
                  {!query.trim() ? (
                    /* Quick links */
                    <div className="p-3">
                      <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest px-2 mb-2">Quick Navigate</p>
                      <div className="space-y-0.5">
                        {QUICK_LINKS.map(link => (
                          <button
                            key={link.href}
                            onClick={() => navigate(link.href)}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.05] transition-colors text-left group"
                          >
                            <span className={`${link.color}`}>{link.icon}</span>
                            <span className="text-[14px] text-zinc-300 group-hover:text-white transition-colors">{link.label}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-zinc-700 ml-auto group-hover:text-zinc-400 transition-colors" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : results.length === 0 && !loading ? (
                    /* No results */
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
                        <Search className="w-5 h-5 text-zinc-600" />
                      </div>
                      <p className="text-sm font-semibold text-zinc-400">No results for <span className="text-white">&ldquo;{query}&rdquo;</span></p>
                      <p className="text-xs text-zinc-600 mt-1">Try a different search term</p>
                    </div>
                  ) : (
                    /* Grouped results */
                    <div className="p-2">
                      {Array.from(grouped.entries()).map(([category, items]) => {
                        const meta = CATEGORY_META[category];
                        return (
                          <div key={category} className="mb-1">
                            {/* Category header */}
                            <div className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest ${meta.color}`}>
                              {meta.icon}
                              {meta.label}
                            </div>
                            {/* Results */}
                            {items.map(result => {
                              const isSelected = flatIdx === selected;
                              const currentIdx = flatIdx++;
                              return (
                                <button
                                  key={result.id}
                                  onClick={() => navigate(result.href)}
                                  onMouseEnter={() => setSelected(currentIdx)}
                                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left group ${
                                    isSelected ? 'bg-white/[0.08] border border-white/10' : 'hover:bg-white/[0.04]'
                                  }`}
                                >
                                  <div className={`w-7 h-7 rounded-lg ${meta.bg} flex items-center justify-center shrink-0 ${meta.color}`}>
                                    {meta.icon}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[13px] font-semibold text-white truncate">
                                      <Highlight text={result.title} query={query} />
                                    </p>
                                    {result.subtitle && (
                                      <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                                        <Highlight text={result.subtitle} query={query} />
                                      </p>
                                    )}
                                  </div>
                                  <ArrowRight className={`w-3.5 h-3.5 shrink-0 transition-colors ${isSelected ? 'text-zinc-400' : 'text-zinc-700'}`} />
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-4 py-2.5 border-t border-white/[0.06] bg-black/20">
                  <div className="flex items-center gap-3 text-[10px] text-zinc-600">
                    <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-white/5 border border-white/10">↑↓</kbd> Navigate</span>
                    <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-white/5 border border-white/10">↵</kbd> Open</span>
                  </div>
                  {results.length > 0 && (
                    <span className="text-[10px] text-zinc-600">{results.length} result{results.length !== 1 ? 's' : ''}</span>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

// ── Mock data search (dev / unauthenticated) ───────────────────────────────────

function matchesAny(term: string, ...fields: string[]) {
  return fields.some(f => f.toLowerCase().includes(term));
}

const MOCK_EVENTS = [
  { id: '1', name: 'Smith-Johnson Wedding', event_type: 'Wedding', client_name: 'Sarah Johnson' },
  { id: '2', name: 'TechCorp Annual Summit', event_type: 'Corporate', client_name: 'TechCorp Inc' },
  { id: '3', name: 'Summer Vibes Festival',  event_type: 'Concert',  client_name: 'Live Nation' },
  { id: '4', name: 'Davis Anniversary Gala', event_type: 'Gala',     client_name: 'Robert Davis' },
];

const MOCK_VENDORS = [
  { id: 'v1', name: 'Elite Catering Co',   category: 'Catering',     email: 'contact@elitecatering.com' },
  { id: 'v2', name: 'Bloom Florals',        category: 'Florist',      email: 'hello@bloomflorals.com'    },
  { id: 'v3', name: 'Sound Waves AV',       category: 'Audio/Visual', email: 'info@soundwavesav.com'     },
  { id: 'v4', name: 'Grand Estate Venue',   category: 'Venue',        email: 'events@grandestate.com'    },
];

const MOCK_TASKS = [
  { id: 't1', title: 'Confirm seating chart',          status: 'In Progress' },
  { id: 't2', title: 'Review catering menu',           status: 'To Do'       },
  { id: 't3', title: 'Send invitations batch 2',       status: 'Complete'    },
  { id: 't4', title: 'Finalize AV equipment list',     status: 'In Progress' },
];

const MOCK_CRM = [
  { id: 'c1', name: 'Emma Richardson', company: 'Richardson Events', stage: 'Qualified' },
  { id: 'c2', name: 'Marcus Chen',     company: 'Chen Corp',         stage: 'Proposal'  },
  { id: 'c3', name: 'Olivia Parker',   company: '',                  stage: 'New Lead'  },
];

function getMockResults(term: string): SearchResult[] {
  const results: SearchResult[] = [];

  MOCK_EVENTS.filter(e => matchesAny(term, e.name, e.event_type, e.client_name)).forEach(e =>
    results.push({ id: e.id, category: 'event', title: e.name, subtitle: `${e.event_type} · ${e.client_name}`, href: `/dashboard/events/${e.id}/portal` })
  );

  MOCK_VENDORS.filter(v => matchesAny(term, v.name, v.category, v.email)).forEach(v =>
    results.push({ id: v.id, category: 'vendor', title: v.name, subtitle: v.category, href: `/dashboard/vendors` })
  );

  MOCK_TASKS.filter(t => matchesAny(term, t.title, t.status)).forEach(t =>
    results.push({ id: t.id, category: 'task', title: t.title, subtitle: t.status, href: `/dashboard/events` })
  );

  MOCK_CRM.filter(c => matchesAny(term, c.name, c.company, c.stage)).forEach(c =>
    results.push({ id: c.id, category: 'crm', title: c.name, subtitle: [c.company, c.stage].filter(Boolean).join(' · '), href: `/dashboard/crm` })
  );

  return results;
}
