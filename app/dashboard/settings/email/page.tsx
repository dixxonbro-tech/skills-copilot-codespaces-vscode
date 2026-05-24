'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Edit3, Send, Plus, ChevronDown, CheckCircle2, X, Save, Eye } from 'lucide-react';
import { useAppStore } from '@/lib/store';

interface EmailTemplate {
  id: string;
  name: string;
  trigger: string;
  subject: string;
  body: string;
  active: boolean;
  category: 'client' | 'staff' | 'vendor';
}

const DEFAULT_TEMPLATES: EmailTemplate[] = [
  {
    id: 'et1', name: 'New Inquiry Response', trigger: 'On new CRM lead', active: true, category: 'client',
    subject: 'Thank you for reaching out, {{client_name}}!',
    body: `Hi {{client_name}},\n\nThank you so much for your inquiry about {{event_name}} on {{event_date}}. We are thrilled at the possibility of working with you!\n\nI'd love to schedule a quick call to learn more about your vision. Please click the link below to view my availability.\n\nLooking forward to connecting,\n{{coordinator_name}}\n{{company_name}}`,
  },
  {
    id: 'et2', name: 'Contract Sent', trigger: 'On contract send', active: true, category: 'client',
    subject: 'Your {{company_name}} Agreement is Ready to Sign',
    body: `Hi {{client_name}},\n\nYour event agreement for {{event_name}} is ready for your review and signature.\n\nPlease sign at your earliest convenience so we can officially confirm your date.\n\n{{coordinator_name}}`,
  },
  {
    id: 'et3', name: 'Deposit Confirmation', trigger: 'On deposit paid (Stripe)', active: true, category: 'client',
    subject: 'Deposit Received — {{event_name}} is Confirmed! 🎉',
    body: `Hi {{client_name}},\n\nWe received your deposit of {{budget_total}} — your event on {{event_date}} at {{venue}} is officially on our books!\n\nYour client portal is now active. You can view your timeline, guest list, and budget at any time.\n\nExcited to create something incredible for you,\n{{coordinator_name}}`,
  },
  {
    id: 'et4', name: 'RSVP Reminder', trigger: 'Auto: 30/14/7 days before event', active: true, category: 'client',
    subject: 'Friendly Reminder: RSVP for {{event_name}}',
    body: `Hi there,\n\nThis is a friendly reminder to RSVP for {{event_name}} on {{event_date}}.\n\nPlease confirm your attendance by clicking the link in your invitation. We'd love to have your response by {{date}}.\n\nThank you,\n{{coordinator_name}}`,
  },
  {
    id: 'et5', name: 'Staff Welcome Kit', trigger: 'On staff assignment', active: false, category: 'staff',
    subject: 'Welcome to the Team — {{event_name}}',
    body: `Hi {{staff_name}},\n\nYou've been assigned to {{event_name}} on {{event_date}} at {{venue}}.\n\nPlease review the attached cue sheet and timeline. Your portal link for this event is below.\n\n{{coordinator_name}}`,
  },
  {
    id: 'et6', name: 'Vendor Confirmation', trigger: 'On vendor booking', active: true, category: 'vendor',
    subject: 'Booking Confirmed — {{event_name}}',
    body: `Hi,\n\nWe are pleased to confirm your services for {{event_name}} on {{event_date}} at {{venue}}.\n\nA unique vendor portal link is attached with your timeline and load-in details.\n\n{{coordinator_name}}\n{{company_name}}`,
  },
];

const VARS = ['{{client_name}}', '{{coordinator_name}}', '{{company_name}}', '{{event_name}}', '{{event_date}}', '{{venue}}', '{{budget_total}}', '{{staff_name}}', '{{date}}'];

const CAT_COLORS = {
  client: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
  staff:  'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  vendor: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
};

export default function EmailTemplatesPage() {
  const { addToast } = useAppStore();
  const [templates, setTemplates] = useState(DEFAULT_TEMPLATES);
  const [editing, setEditing] = useState<EmailTemplate | null>(null);
  const [draft, setDraft] = useState<EmailTemplate | null>(null);

  const startEdit = (t: EmailTemplate) => { setEditing(t); setDraft({ ...t }); };
  const cancelEdit = () => { setEditing(null); setDraft(null); };

  const saveEdit = () => {
    if (!draft) return;
    setTemplates(prev => prev.map(t => t.id === draft.id ? draft : t));
    addToast(`✅ "${draft.name}" saved.`, 'success');
    cancelEdit();
  };

  const toggleActive = (id: string) => {
    setTemplates(prev => prev.map(t => t.id === id ? { ...t, active: !t.active } : t));
  };

  const insertVar = (v: string) => {
    if (!draft) return;
    setDraft(prev => prev ? { ...prev, body: prev.body + v } : prev);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Email Templates</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage automated emails sent by Zynn AI on your behalf.</p>
        </div>
        <button onClick={() => addToast('New template form coming soon.', 'info')}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
          <Plus className="w-4 h-4" /> New Template
        </button>
      </div>

      {/* Template list */}
      <div className="space-y-3">
        {templates.map((tpl, i) => (
          <motion.div key={tpl.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
            className="rounded-2xl border border-white/10 bg-white/3 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4 text-zinc-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-white">{tpl.name}</p>
                    <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${CAT_COLORS[tpl.category]}`}>{tpl.category}</span>
                    {!tpl.active && <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded border text-zinc-500 bg-zinc-800 border-zinc-700">Inactive</span>}
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">{tpl.trigger}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => toggleActive(tpl.id)}
                  className={`w-10 h-5 rounded-full transition-all relative ${tpl.active ? 'bg-indigo-600' : 'bg-white/10'}`}>
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${tpl.active ? 'left-5' : 'left-0.5'}`} />
                </button>
                <button onClick={() => addToast(`Test email sent for "${tpl.name}"`, 'success')}
                  className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-all" title="Send test">
                  <Send className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                <button onClick={() => startEdit(tpl)}
                  className="p-1.5 bg-white/5 hover:bg-indigo-500/10 rounded-lg border border-white/10 hover:border-indigo-500/20 transition-all" title="Edit">
                  <Edit3 className="w-3.5 h-3.5 text-zinc-400 hover:text-indigo-400" />
                </button>
              </div>
            </div>

            {/* Inline subject preview */}
            <div className="px-5 pb-3">
              <p className="text-[11px] text-zinc-600 font-mono">Subject: {tpl.subject}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editing && draft && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" onClick={cancelEdit} />
            <motion.div initial={{ opacity: 0, scale: 0.97, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 12 }}
              className="fixed inset-x-4 top-[5%] bottom-[5%] max-w-3xl mx-auto z-50 bg-[#0f0f0f] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                <h2 className="text-sm font-black text-white">Edit — {editing.name}</h2>
                <button onClick={cancelEdit} className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-zinc-400"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5">Subject Line</label>
                  <input value={draft.subject} onChange={e => setDraft(d => d ? { ...d, subject: e.target.value } : d)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500/50" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1.5">Body</label>
                  <textarea value={draft.body} onChange={e => setDraft(d => d ? { ...d, body: e.target.value } : d)}
                    rows={12}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white font-mono focus:outline-none focus:border-indigo-500/50 resize-none leading-relaxed" />
                </div>
                <div>
                  <p className="text-xs font-bold text-zinc-500 mb-2">Insert Variable Token</p>
                  <div className="flex flex-wrap gap-1.5">
                    {VARS.map(v => (
                      <button key={v} onClick={() => insertVar(v)}
                        className="px-2 py-1 text-[11px] font-mono text-purple-300 bg-purple-500/10 border border-purple-500/20 rounded hover:bg-purple-500/20 transition-colors">
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-white/10 flex gap-3">
                <button onClick={saveEdit} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all">
                  <Save className="w-4 h-4" /> Save Template
                </button>
                <button onClick={cancelEdit} className="py-2.5 px-4 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-sm font-medium border border-white/10 transition-all">
                  Cancel
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
