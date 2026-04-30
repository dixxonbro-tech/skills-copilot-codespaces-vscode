'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState, use } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { ArrowLeft, Plus, GripVertical, Clock, X, Save, ChevronDown, Users, UtensilsCrossed, Music, Camera, Truck, Mic2, Eye, Edit3, Check, Radio, AlertTriangle, Copy, Trash2 } from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

type VendorTag =
  | 'Caterer' | 'DJ' | 'Photographer' | 'Videographer'
  | 'Florist' | 'Venue Staff' | 'Coordinator' | 'Security'
  | 'Transportation' | 'All Staff';

interface TimelineItem {
  id: string;
  time: string;
  label: string;
  duration: number; // minutes
  vendors: VendorTag[];
  notes: string;
  status: 'pending' | 'in-progress' | 'done';
  isBreak?: boolean;
}

// ── Vendor tag config ─────────────────────────────────────────────────────────

const VENDOR_TAGS: { tag: VendorTag; icon: React.ElementType; color: string }[] = [
  { tag: 'All Staff',      icon: Users,          color: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'   },
  { tag: 'Caterer',        icon: UtensilsCrossed, color: 'bg-amber-500/20 text-amber-300 border-amber-500/30'     },
  { tag: 'DJ',             icon: Music,           color: 'bg-purple-500/20 text-purple-300 border-purple-500/30'  },
  { tag: 'Photographer',   icon: Camera,          color: 'bg-rose-500/20 text-rose-300 border-rose-500/30'        },
  { tag: 'Videographer',   icon: Camera,          color: 'bg-pink-500/20 text-pink-300 border-pink-500/30'        },
  { tag: 'Florist',        icon: LogoIcon,        color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'},
  { tag: 'Venue Staff',    icon: Users,           color: 'bg-blue-500/20 text-blue-300 border-blue-500/30'        },
  { tag: 'Coordinator',    icon: Mic2,            color: 'bg-sky-500/20 text-sky-300 border-sky-500/30'           },
  { tag: 'Transportation', icon: Truck,           color: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30'        },
];

function tagConfig(tag: VendorTag) {
  return VENDOR_TAGS.find((t) => t.tag === tag) ?? VENDOR_TAGS[0];
}

// ── Default timeline items ────────────────────────────────────────────────────

const DEFAULT_ITEMS: TimelineItem[] = [
  { id: '1', time: '11:00 AM', label: 'Vendor Load-In',        duration: 120, vendors: ['Caterer', 'Florist', 'Venue Staff'],         notes: 'All vendors check in at rear entrance. Florist setup starts in ceremony area.', status: 'pending' },
  { id: '2', time: '1:00 PM',  label: 'DJ Sound Check',        duration: 60,  vendors: ['DJ', 'Venue Staff'],                          notes: 'Full PA system check including wireless mics and ceremony speakers.',           status: 'pending' },
  { id: '3', time: '2:00 PM',  label: 'Photo / Video Arrival', duration: 30,  vendors: ['Photographer', 'Videographer'],               notes: 'Shoot venue details, florals, and bridal prep.',                               status: 'pending' },
  { id: '4', time: '3:30 PM',  label: 'Ceremony Begins',       duration: 45,  vendors: ['All Staff', 'Coordinator'],                   notes: 'DJ cues processional music. Coordinator signals cue via walkie.',              status: 'pending' },
  { id: '5', time: '4:15 PM',  label: 'Cocktail Hour Starts',  duration: 75,  vendors: ['Caterer', 'DJ', 'Photographer'],              notes: 'Passed apps begin. DJ plays cocktail set. Photos with wedding party.',        status: 'pending' },
  { id: '6', time: '5:30 PM',  label: 'Dinner Service',        duration: 90,  vendors: ['Caterer', 'Coordinator', 'Venue Staff'],      notes: 'Three-course plated dinner. Coordinator confirms seating with venue.',        status: 'pending' },
  { id: '7', time: '7:00 PM',  label: 'Grand Entrance',        duration: 15,  vendors: ['DJ', 'Photographer', 'Videographer'],         notes: 'DJ announces wedding party. Spotlight cue. Photo and video capture.',        status: 'pending' },
  { id: '8', time: '7:15 PM',  label: 'First Dance',           duration: 10,  vendors: ['DJ', 'Photographer', 'Videographer'],         notes: '"Can\'t Help Falling in Love" — confirmed with couple.',                   status: 'pending' },
  { id: '9', time: '7:30 PM',  label: 'Cake Cutting',          duration: 15,  vendors: ['Caterer', 'Photographer'],                    notes: 'Cake display at dessert station. Signal catering for plates.',               status: 'pending' },
  { id:'10', time: '8:00 PM',  label: 'Open Dancing',          duration: 150, vendors: ['DJ', 'Coordinator'],                          notes: 'Full dance floor opens. DJ takes requests. Coordinator monitors flow.',      status: 'pending' },
  { id:'11', time: '10:30 PM', label: 'Last Song Cue',         duration: 15,  vendors: ['DJ', 'All Staff'],                            notes: 'DJ announces last song. Venue staff prepare grand exit props.',             status: 'pending' },
  { id:'12', time: '11:00 PM', label: 'Grand Exit',            duration: 20,  vendors: ['All Staff', 'Photographer', 'Videographer'],  notes: 'Sparkler exit. Transportation on standby. Vendor strike begins at 11:30.',  status: 'pending' },
];

// ── Filter views ──────────────────────────────────────────────────────────────

type ViewFilter = 'All' | VendorTag;

// ── Item editor modal ─────────────────────────────────────────────────────────

function ItemEditor({
  item,
  onSave,
  onClose,
}: {
  item: TimelineItem;
  onSave: (updated: TimelineItem) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<TimelineItem>({ ...item });

  const toggleVendor = (v: VendorTag) => {
    setDraft((d) => ({
      ...d,
      vendors: d.vendors.includes(v)
        ? d.vendors.filter((x) => x !== v)
        : [...d.vendors, v],
    }));
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="w-full max-w-xl bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-black text-white uppercase tracking-widest">Edit Block</span>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Time</label>
            <input
              type="text"
              value={draft.time}
              onChange={(e) => setDraft({ ...draft, time: e.target.value })}
              className="mt-1 w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Duration (min)</label>
            <input
              type="number"
              value={draft.duration}
              onChange={(e) => setDraft({ ...draft, duration: Number(e.target.value) })}
              className="mt-1 w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50"
            />
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Label</label>
          <input
            type="text"
            value={draft.label}
            onChange={(e) => setDraft({ ...draft, label: e.target.value })}
            className="mt-1 w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2 block">Vendor / Staff Tags</label>
          <div className="flex flex-wrap gap-1.5">
            {VENDOR_TAGS.map(({ tag, icon: Icon, color }) => (
              <button
                key={tag}
                onClick={() => toggleVendor(tag)}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                  draft.vendors.includes(tag)
                    ? color
                    : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20'
                }`}
              >
                <Icon className="w-3 h-3" />
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Notes</label>
          <textarea
            value={draft.notes}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            rows={3}
            className="mt-1 w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50 resize-none"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl text-sm font-bold transition-all"
          >
            Cancel
          </button>
          <button
            onClick={() => { onSave(draft); onClose(); }}
            className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" /> Save Block
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function TimelineEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: eventId } = use(params);
  const [items, setItems] = useState<TimelineItem[]>(DEFAULT_ITEMS);
  const [activeFilter, setActiveFilter] = useState<ViewFilter>('All');
  const [editingItem, setEditingItem] = useState<TimelineItem | null>(null);
  const [saved, setSaved] = useState(false);

  const filtered = activeFilter === 'All'
    ? items
    : items.filter((item) => item.vendors.includes(activeFilter as VendorTag));

  const updateItem = (updated: TimelineItem) => {
    setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const deleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const addItem = () => {
    const newItem: TimelineItem = {
      id: Date.now().toString(),
      time: '12:00 PM',
      label: 'New Block',
      duration: 30,
      vendors: ['All Staff'],
      notes: '',
      status: 'pending',
    };
    setItems((prev) => [...prev, newItem]);
    setEditingItem(newItem);
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href={`/dashboard/events/${eventId}`}
            className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-zinc-400"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 rounded">
                Timeline Editor
              </span>
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 py-0.5 bg-white/5 border border-white/10 rounded">
                Draft Mode
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white">Smith-Johnson Wedding</h1>
            <p className="text-zinc-500 text-xs mt-0.5">Mastermind / Coordinator — full edit control</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/events/${eventId}/timeline`}
            className="flex items-center gap-2 px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-sm font-bold transition-all"
          >
            <Radio className="w-4 h-4" /> Live View
          </Link>
          <button
            onClick={handleSave}
            className={`flex items-center gap-2 px-4 py-2 text-white rounded-xl text-sm font-bold transition-all shadow-lg ${
              saved
                ? 'bg-emerald-600 shadow-emerald-500/20'
                : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/20'
            }`}
          >
            {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? 'Saved!' : 'Save Timeline'}
          </button>
        </div>
      </div>

      {/* View filter — vendor/staff type */}
      <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
        <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest shrink-0">View:</span>
        <button
          onClick={() => setActiveFilter('All')}
          className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
            activeFilter === 'All'
              ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
              : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
          }`}
        >
          All
        </button>
        {VENDOR_TAGS.map(({ tag, icon: Icon, color }) => (
          <button
            key={tag}
            onClick={() => setActiveFilter(tag)}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
              activeFilter === tag
                ? color
                : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
            }`}
          >
            <Icon className="w-3 h-3" />
            {tag}
          </button>
        ))}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Blocks',  value: items.length,      color: 'text-white'       },
          { label: 'Visible Blocks',value: filtered.length,   color: 'text-indigo-400'  },
          { label: 'Total Duration',value: `${Math.floor(items.reduce((a, b) => a + b.duration, 0) / 60)}h ${items.reduce((a, b) => a + b.duration, 0) % 60}m`, color: 'text-amber-400' },
          { label: 'Vendor Tags',   value: `${new Set(items.flatMap(i => i.vendors)).size} types`, color: 'text-emerald-400' },
        ].map((stat) => (
          <div key={stat.label} className="p-4 bg-white/5 border border-white/10 rounded-xl">
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{stat.label}</p>
            <p className={`text-xl font-black mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Timeline blocks */}
      <div className="space-y-3">
        <AnimatePresence>
          {filtered.map((item, idx) => {
            const firstTag = item.vendors[0];
            const cfg = firstTag ? tagConfig(firstTag) : VENDOR_TAGS[0];
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: idx * 0.03 }}
                className="group flex items-start gap-4 p-4 border border-white/10 rounded-2xl bg-white/5 hover:border-indigo-500/20 transition-all"
              >
                {/* Drag handle */}
                <div className="cursor-grab mt-1 text-zinc-700 hover:text-zinc-500 transition-colors">
                  <GripVertical className="w-4 h-4" />
                </div>

                {/* Time */}
                <div className="w-20 shrink-0">
                  <p className="text-sm font-black text-indigo-300 tabular-nums">{item.time}</p>
                  <p className="text-[9px] text-zinc-600 mt-0.5">{item.duration}m</p>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-white group-hover:text-indigo-200 transition-colors">
                    {item.label}
                  </h3>
                  {item.notes && (
                    <p className="text-[11px] text-zinc-500 mt-1 truncate">{item.notes}</p>
                  )}
                  {/* Vendor tags */}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {item.vendors.map((v) => {
                      const vc = tagConfig(v);
                      return (
                        <span
                          key={v}
                          className={`flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold border rounded ${vc.color}`}
                        >
                          <vc.icon className="w-2.5 h-2.5" />
                          {v}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={() => setEditingItem(item)}
                    className="p-2 hover:bg-indigo-500/20 text-zinc-500 hover:text-indigo-400 rounded-lg transition-all"
                    title="Edit block"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      const copy = { ...item, id: Date.now().toString(), label: `${item.label} (copy)` };
                      setItems((prev) => {
                        const idx2 = prev.findIndex((x) => x.id === item.id);
                        const next = [...prev];
                        next.splice(idx2 + 1, 0, copy);
                        return next;
                      });
                    }}
                    className="p-2 hover:bg-white/10 text-zinc-500 hover:text-zinc-300 rounded-lg transition-all"
                    title="Duplicate"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="p-2 hover:bg-red-500/20 text-zinc-500 hover:text-red-400 rounded-lg transition-all"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Add block */}
        <button
          onClick={addItem}
          className="w-full py-4 border border-dashed border-white/15 hover:border-indigo-500/40 text-zinc-600 hover:text-indigo-400 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Timeline Block
        </button>
      </div>

      {/* Edit modal */}
      <AnimatePresence>
        {editingItem && (
          <ItemEditor
            item={editingItem}
            onSave={updateItem}
            onClose={() => setEditingItem(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
