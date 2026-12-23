'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState, use } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { ArrowLeft, Plus, MessageSquare, FileText, Image, Users, Link as LinkIcon, X, Edit3, Save, Check, Paperclip, Calendar, Clock, Send, Bold, Italic, List, Heading2, Upload, Globe, Crown } from 'lucide-react';
import CrownSelector, { type CrownCandidate } from '@/components/ui/CrownSelector';
import { useAppStore } from '@/lib/store';

// ── Types ─────────────────────────────────────────────────────────────────────

type CollabTab = 'workspace' | 'crowning' | 'updates';

interface CollabSection {
  id: string;
  type: 'text' | 'checklist' | 'image' | 'link' | 'note';
  title: string;
  content: string;
  author: string;
  role: 'coordinator' | 'mastermind' | 'client' | 'vendor';
  updatedAt: string;
}

interface CollabComment {
  id: string;
  from: string;
  role: string;
  text: string;
  time: string;
}

// ── Mock data ─────────────────────────────────────────────────────────────────

const SECTIONS: CollabSection[] = [
  {
    id: '1', type: 'text', title: 'Event Brief',
    content: 'Smith-Johnson Wedding — Oct 15, 2026. Romantic garden aesthetic with dusty rose and sage palette. 150 guests. The couple wants an intimate, warm atmosphere with emphasis on candlelight and lush florals.',
    author: 'Alex Rivera', role: 'coordinator', updatedAt: '2 hours ago',
  },
  {
    id: '2', type: 'checklist', title: 'Key Milestones',
    content: '✅ Venue contract signed\n✅ Catering deposit paid\n⬜ Final headcount confirmed\n⬜ Day-of timeline approved by client\n⬜ Vendor contact sheet distributed\n⬜ Seating chart finalized',
    author: 'Jordan Lee', role: 'coordinator', updatedAt: '1 day ago',
  },
  {
    id: '3', type: 'note', title: 'Client Notes',
    content: 'Sarah specifically wants a "moment" during the cake cutting — ask photographer to set up a specific angle. Michael is allergic to shellfish — flag for catering. Grandmother needs accessible seating near the aisle.',
    author: 'Alex Rivera', role: 'coordinator', updatedAt: '3 days ago',
  },
  {
    id: '4', type: 'link', title: 'Shared Resources',
    content: 'Floor Plan v3.pdf | Catering Contract.docx | Vendor Contact Sheet | Photo Shot List | Seating Chart Draft v2',
    author: 'Jordan Lee', role: 'coordinator', updatedAt: '4 days ago',
  },
];

const COMMENTS: CollabComment[] = [
  { id: '1', from: 'Sarah Smith', role: 'Client', text: 'Can we confirm the florist for the ceremony arch? I attached a reference photo in the mood board.', time: '2h ago' },
  { id: '2', from: 'Alex Rivera', role: 'Coordinator', text: 'On it! Bloom Florals confirmed they can replicate that style. Will update the floral section here.', time: '1h ago' },
  { id: '3', from: 'Jordan Lee', role: 'Coordinator', text: 'Reminder: final headcount to venue by Oct 10. Sarah, please confirm with your RSVP tracker.', time: '45m ago' },
];

const CROWN_CANDIDATES: CrownCandidate[] = [
  { id: 'c1', name: 'Alex Rivera', role: 'Lead Coordinator', initials: 'AR', score: 96 },
  { id: 'c2', name: 'Jordan Lee', role: 'Day-of Assistant', initials: 'JL', score: 91 },
  { id: 'c3', name: 'Mia Torres', role: 'Floor Coordinator', initials: 'MT', score: 87 },
  { id: 'c4', name: 'Chris Nguyen', role: 'AV Technician', initials: 'CN', score: 82 },
  { id: 'c5', name: 'Priya Patel', role: 'Decor Specialist', initials: 'PP', score: 79 },
];

const ROLE_BADGE: Record<CollabSection['role'], { color: string; label: string }> = {
  coordinator: { color: 'bg-blue-500/20 border-blue-500/30 text-blue-300', label: 'Coordinator' },
  mastermind: { color: 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300', label: 'Mastermind' },
  client: { color: 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300', label: 'Client' },
  vendor: { color: 'bg-amber-500/20 border-amber-500/30 text-amber-300', label: 'Vendor' },
};

// ── Section block ─────────────────────────────────────────────────────────────

function SectionBlock({ section, onEdit }: {
  section: CollabSection;
  onEdit: (id: string, content: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(section.content);
  const rb = ROLE_BADGE[section.role];

  const sectionIcon =
    section.type === 'checklist' ? List :
    section.type === 'image' ? Image :
    section.type === 'link' ? LinkIcon :
    section.type === 'note' ? LogoIcon :
    FileText;

  const SIcon = sectionIcon;

  return (
    <motion.div layout className="p-5 border border-white/10 rounded-2xl bg-white/5 group hover:border-white/20 transition-all">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center">
            <SIcon className="w-3.5 h-3.5 text-zinc-400" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">{section.title}</h4>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border ${rb.color}`}>
                {rb.label}
              </span>
              <span className="text-[9px] text-zinc-600">{section.author} · {section.updatedAt}</span>
            </div>
          </div>
        </div>
        <button
          onClick={() => setEditing(!editing)}
          className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 hover:bg-white/10 rounded-lg text-zinc-500 hover:text-white"
        >
          <Edit3 className="w-3.5 h-3.5" />
        </button>
      </div>

      {editing ? (
        <div>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={5}
            className="w-full bg-black/40 border border-indigo-500/30 rounded-xl px-3 py-2 text-sm text-zinc-200 focus:outline-none resize-none"
          />
          <div className="flex gap-2 mt-2">
            <button
              onClick={() => { onEdit(section.id, draft); setEditing(false); }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition-all"
            >
              <Check className="w-3 h-3" /> Save
            </button>
            <button
              onClick={() => { setDraft(section.content); setEditing(false); }}
              className="px-3 py-1.5 bg-white/5 border border-white/10 text-zinc-400 rounded-lg text-[10px] font-bold transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-zinc-400 leading-relaxed whitespace-pre-line">{section.content}</p>
      )}
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function CollaborationStationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: eventId } = use(params);
  const { role, addToast, openTaskModal } = useAppStore();
  const [sections, setSections] = useState<CollabSection[]>(SECTIONS);
  const [comments, setComments] = useState<CollabComment[]>(COMMENTS);
  const [newComment, setNewComment] = useState('');
  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<CollabTab>('workspace');

  const isCoordinatorOrAbove = role === 'Coordinator' || role === 'Mastermind';

  const editSection = (id: string, content: string) => {
    setSections((prev) =>
      prev.map((s) => s.id === id ? { ...s, content, updatedAt: 'Just now' } : s)
    );
  };

  const sendComment = () => {
    if (!newComment.trim()) return;
    setComments((prev) => [...prev, {
      id: Date.now().toString(),
      from: 'You',
      role: role,
      text: newComment.trim(),
      time: 'Just now',
    }]);
    setNewComment('');
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const tabs: { id: CollabTab; label: string; icon: React.ElementType; show: boolean }[] = [
    { id: 'workspace', label: 'Workspace', icon: FileText, show: true },
    { id: 'crowning', label: 'The Crowning', icon: Crown, show: isCoordinatorOrAbove },
    { id: 'updates', label: 'Updates', icon: MessageSquare, show: true },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/events/${eventId}`}
            className="p-2 bg-[#0b0b10] hover:bg-white/5 border border-white/10 rounded-xl transition-colors text-zinc-400"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[10px] font-black text-purple-400 uppercase tracking-widest px-2 py-0.5 bg-purple-500/10 border border-purple-500/20 rounded">
                Collaboration Station
              </span>
              {isCoordinatorOrAbove && (
                <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 rounded flex items-center gap-1">
                  <Crown className="w-2.5 h-2.5" /> Role Placer
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">Event Collaboration</h1>
            <p className="text-zinc-400 text-xs mt-0.5">Shared workspace — Coordinators, Mastermind &amp; Client</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0b0b10] border border-white/10 rounded-xl">
            <div className="flex -space-x-1.5">
              {['AR', 'JL', 'SS'].map((initials, i) => (
                <div key={i} className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[9px] font-black text-white border border-zinc-900">
                  {initials}
                </div>
              ))}
            </div>
            <span className="text-[10px] font-bold text-zinc-400">3 active</span>
          </div>
          <button
            onClick={handleSave}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-white rounded-lg text-xs font-bold transition-all shadow-lg ${
              saved ? 'bg-emerald-600 shadow-emerald-500/20' : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/20'
            }`}
          >
            {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            {saved ? 'Saved!' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-[#0b0b10] border border-white/10 p-1.5 rounded-xl flex items-center gap-1 overflow-x-auto no-scrollbar">
        {tabs.filter(t => t.show).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap transition-all ${
              tab === id
                ? id === 'crowning'
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-indigo-600/25 border-indigo-400/50 text-white'
                : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {/* ── Workspace Tab ────────────────────────────────────────── */}
          {tab === 'workspace' && (
            <>
              {/* Access note */}
              <div className="flex items-center gap-3 p-4 border border-white/10 rounded-xl bg-white/5 mb-6">
                <LogoIcon className="w-4 h-4 text-indigo-400 shrink-0" />
                <p className="text-xs text-zinc-400">
                  <span className="text-indigo-300 font-bold">This Collaboration Station</span> serves as the central event page.
                  Coordinators &amp; Masterminds access it from their dashboard.
                  Clients find it under <span className="text-emerald-300 font-bold">&quot;Collaboration Hub&quot;</span> in their account portal.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main content */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Event Sections</h2>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => openTaskModal(null, 'Todo')}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-400 rounded-xl text-[10px] font-bold transition-all"
                      >
                        <Check className="w-3 h-3" /> Add Task
                      </button>
                      <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-300 rounded-xl text-[10px] font-bold transition-all">
                        <Plus className="w-3 h-3" /> Add Section
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {sections.map((section) => (
                      <SectionBlock key={section.id} section={section} onEdit={editSection} />
                    ))}
                  </AnimatePresence>

                  {/* Upload zone */}
                  <button className="w-full flex items-center justify-center gap-2 p-4 border border-dashed border-white/15 hover:border-indigo-500/40 text-zinc-600 hover:text-indigo-400 rounded-2xl text-sm font-bold transition-all">
                    <Upload className="w-4 h-4" /> Upload Files or Images
                  </button>
                </div>

                {/* Comments sidebar */}
                <div className="space-y-4">
                  <div className="p-5 border border-white/10 rounded-2xl bg-white/5 flex flex-col h-full">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-purple-400" /> Comments &amp; Updates
                    </h3>
                    <div className="flex-1 space-y-3 mb-4 max-h-80 overflow-y-auto">
                      {comments.map((c, i) => (
                        <motion.div key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                          className="p-3 bg-black/20 rounded-xl border border-white/5">
                          <div className="flex items-center gap-2 mb-1.5">
                            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[9px] font-black text-white">
                              {c.from[0]}
                            </div>
                            <span className="text-[10px] font-bold text-white">{c.from}</span>
                            <span className="text-[9px] text-zinc-600 ml-auto">{c.time}</span>
                          </div>
                          <p className="text-xs text-zinc-400 leading-relaxed">{c.text}</p>
                        </motion.div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 p-2.5 bg-black/40 border border-white/10 rounded-xl">
                      <input
                        type="text"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && sendComment()}
                        placeholder="Add a comment..."
                        className="flex-1 bg-transparent text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none"
                      />
                      <button onClick={sendComment} className="p-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-all">
                        <Send className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Event quick info */}
                  <div className="p-4 border border-white/10 rounded-2xl bg-white/5 space-y-3">
                    <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Event Details</h3>
                    {[
                      { icon: Calendar, label: 'Oct 15, 2026 · 4:00 PM' },
                      { icon: Users, label: '150 Guests' },
                      { icon: Clock, label: '7 Hours Duration' },
                    ].map(({ icon: Icon, label }) => (
                      <div key={label} className="flex items-center gap-2 text-xs text-zinc-400">
                        <Icon className="w-3.5 h-3.5 text-zinc-600" /> {label}
                      </div>
                    ))}
                    <div className="pt-2 border-t border-white/5">
                      <Link
                        href={`/dashboard/events/${eventId}/portal`}
                        className="flex items-center justify-between text-xs text-indigo-400 hover:text-indigo-300 font-bold transition-colors"
                      >
                        Client Portal View <Users className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ── Crowning Tab (Coordinator/Mastermind only) ────────── */}
          {tab === 'crowning' && isCoordinatorOrAbove && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 p-4 border border-amber-500/20 rounded-xl bg-amber-500/5">
                <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                <p className="text-xs text-zinc-400">
                  <span className="text-amber-300 font-bold">The Crowning</span> — As coordinator, you are the role placer. Evaluate candidates by fit score
                  and crown your top picks for this event. The Crown analyzes availability, skill match, and past performance.
                </p>
              </div>

              <div className="p-6 border border-white/10 rounded-2xl bg-white/5">
                <CrownSelector
                  candidates={CROWN_CANDIDATES}
                  eventName="Smith-Johnson Wedding"
                  onComplete={(selected) => {
                    addToast(`${selected.length} roles crowned for Smith-Johnson Wedding!`, 'success');
                  }}
                />
              </div>
            </div>
          )}

          {/* ── Updates Tab ──────────────────────────────────────── */}
          {tab === 'updates' && (
            <div className="space-y-4 max-w-2xl">
              <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">All Activity</h2>
              {comments.map((c, i) => (
                <motion.div key={c.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                  className="p-4 bg-white/5 border border-white/10 rounded-2xl">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[10px] font-black text-white">
                      {c.from[0]}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white">{c.from}</span>
                      <span className="text-[9px] text-zinc-600 ml-2">{c.role} · {c.time}</span>
                    </div>
                  </div>
                  <p className="text-sm text-zinc-300 leading-relaxed">{c.text}</p>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
