'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Mail, Edit3, Send, Plus, X, Save, Eye } from 'lucide-react';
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
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <h1 className="text-xl font-black text-white leading-tight">Email & Resend Templates</h1>
          <p className="text-xs text-zinc-500">Manage automated transactional emails sent by iQue across client, staff, and vendor pipelines.</p>
        </div>
        <button
          onClick={() => addToast('New template modal ready.', 'info')}
          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" /> New Template
        </button>
      </div>

      {/* Role-Permissions-style Compact Templates Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0b10]">
        <table className="w-full min-w-[600px]">
          <thead className="border-b border-white/10 bg-white/[0.03]">
            <tr>
              <th className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400">Template & Trigger</th>
              <th className="px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400 w-24">Audience</th>
              <th className="px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400">Subject Preview</th>
              <th className="px-3 py-2.5 text-center text-[10px] font-black uppercase tracking-widest text-indigo-400 w-20">Active</th>
              <th className="px-4 py-2.5 text-right text-[10px] font-black uppercase tracking-widest text-zinc-400 w-28">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {templates.map(tpl => (
              <tr key={tpl.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                      <Mail className="w-3.5 h-3.5 text-zinc-400" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{tpl.name}</p>
                      <p className="text-[10.5px] text-zinc-500">{tpl.trigger}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <span className={`text-[9.5px] font-black uppercase px-2 py-0.5 rounded border ${CAT_COLORS[tpl.category]}`}>
                    {tpl.category}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  <p className="text-[11px] text-zinc-400 font-mono truncate max-w-[240px]">{tpl.subject}</p>
                </td>
                <td className="px-3 py-2.5 text-center">
                  <button
                    onClick={() => toggleActive(tpl.id)}
                    className={`w-6 h-6 rounded-md border flex items-center justify-center mx-auto transition-all ${
                      tpl.active
                        ? 'bg-emerald-500/20 border-emerald-500/30 hover:bg-emerald-500/30'
                        : 'bg-white/5 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {tpl.active
                      ? <Eye className="w-3 h-3 text-emerald-400" />
                      : <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />}
                  </button>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => addToast(`Test email sent for "${tpl.name}"`, 'success')}
                      className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-all"
                      title="Send test"
                    >
                      <Send className="w-3.5 h-3.5 text-zinc-400" />
                    </button>
                    <button
                      onClick={() => startEdit(tpl)}
                      className="p-1.5 bg-white/5 hover:bg-indigo-500/15 rounded-lg border border-white/10 hover:border-indigo-500/25 transition-all"
                      title="Edit template"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-zinc-300" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editing && draft && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40" onClick={cancelEdit} />
            <motion.div initial={{ opacity: 0, scale: 0.97, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 12 }}
              className="fixed inset-x-4 top-[8%] bottom-[8%] max-w-2xl mx-auto z-50 bg-[#0d0d12] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-white/[0.02]">
                <h2 className="text-xs font-black uppercase tracking-widest text-white">Edit Template — {editing.name}</h2>
                <button onClick={cancelEdit} className="p-1 bg-white/5 hover:bg-white/10 rounded-lg text-zinc-400"><X className="w-4 h-4" /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">Subject Line</label>
                  <input value={draft.subject} onChange={e => setDraft(d => d ? { ...d, subject: e.target.value } : d)}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">Body</label>
                  <textarea value={draft.body} onChange={e => setDraft(d => d ? { ...d, body: e.target.value } : d)}
                    rows={9}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500/50 resize-none leading-relaxed" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-zinc-500 mb-1.5">Insert Variable Token</p>
                  <div className="flex flex-wrap gap-1.5">
                    {VARS.map(v => (
                      <button key={v} onClick={() => insertVar(v)}
                        className="px-2 py-0.5 text-[10.5px] font-mono text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded hover:bg-indigo-500/20 transition-colors">
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="px-5 py-3 border-t border-white/10 flex gap-2.5">
                <button onClick={saveEdit} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all">
                  <Save className="w-3.5 h-3.5" /> Save Template
                </button>
                <button onClick={cancelEdit} className="py-2 px-4 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-xs font-bold border border-white/10 transition-all">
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
