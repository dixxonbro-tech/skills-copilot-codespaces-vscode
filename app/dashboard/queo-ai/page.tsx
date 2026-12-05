'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, CheckCircle2, Zap, Bot, Plus, Cloud, Trash2, Play, Pause, Send, Mail, Clock, Users, Bell, X, Sparkles, MessageSquare } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';

// ─── Types ────────────────────────────────────────────────────────────────────

type TriggerType = 'days_before' | 'rsvp_missing' | 'payment_received' | 'event_created' | 'vendor_confirmed';
type ActionType  = 'send_email' | 'send_sms' | 'create_task' | 'notify_coordinator';

interface CommRule {
  id: string;
  name: string;
  trigger: TriggerType;
  triggerValue?: number;
  action: ActionType;
  template: string;
  active: boolean;
  lastRan?: string;
  runCount: number;
}

const TRIGGER_LABELS: Record<TriggerType, { label: string; icon: React.ElementType; color: string }> = {
  days_before:        { label: 'N days before event',    icon: Clock,    color: 'text-blue-400'    },
  rsvp_missing:       { label: 'RSVP not received',      icon: Users,    color: 'text-amber-400'   },
  payment_received:   { label: 'Payment received',       icon: Zap,      color: 'text-emerald-400' },
  event_created:      { label: 'New event created',      icon: Bell,     color: 'text-purple-400'  },
  vendor_confirmed:   { label: 'Vendor confirmed',       icon: CheckCircle2, color: 'text-teal-400' },
};

const ACTION_LABELS: Record<ActionType, { label: string; icon: React.ElementType }> = {
  send_email:           { label: 'Send Email',           icon: Mail    },
  send_sms:             { label: 'Send SMS',             icon: Send    },
  create_task:          { label: 'Create Task',          icon: CheckCircle2 },
  notify_coordinator:   { label: 'Notify Coordinator',  icon: Bell    },
};

const INITIAL_RULES: CommRule[] = [
  { id: 'r1', name: 'RSVP Deadline Reminder',     trigger: 'days_before',      triggerValue: 30, action: 'send_email',         template: 'Hi {name}, your RSVP for {event} is due in 30 days. Please confirm your attendance.',      active: true,  lastRan: '2h ago',  runCount: 24 },
  { id: 'r2', name: 'Welcome Email',               trigger: 'event_created',                      action: 'send_email',         template: 'Welcome {client}! upQue is now set up for {event}. Your coordinator will reach out within 24hrs.', active: true,  lastRan: 'Today',   runCount: 6  },
  { id: 'r3', name: 'Post-Event Thank You',        trigger: 'days_before',      triggerValue: -1, action: 'send_email',         template: 'Thank you for trusting us with {event}. We\'d love your feedback! {review_link}',           active: true,  lastRan: 'Yesterday',runCount: 11 },
  { id: 'r4', name: 'Missing RSVP Chase',          trigger: 'rsvp_missing',                       action: 'send_sms',           template: 'Hi {name}, quick reminder — we\'re still waiting on your RSVP for {event}. Click to confirm.',active: false, lastRan: '3d ago',  runCount: 58 },
  { id: 'r5', name: 'Payment Confirmation',        trigger: 'payment_received',                   action: 'send_email',         template: 'We\'ve received your payment of {amount}. Your {event} is confirmed!',                       active: true,  lastRan: '1d ago',  runCount: 9  },
  { id: 'r6', name: 'Vendor Intake Task',          trigger: 'vendor_confirmed',                   action: 'create_task',        template: 'Send contract & onboarding docs to {vendor_name}',                                          active: true,  lastRan: '5h ago',  runCount: 17 },
];

// ─── New Rule Form ─────────────────────────────────────────────────────────────

function NewRuleForm({ onSave, onCancel }: { onSave: (r: CommRule) => void; onCancel: () => void }) {
  const [name, setName]       = useState('');
  const [trigger, setTrigger] = useState<TriggerType>('days_before');
  const [trigVal, setTrigVal] = useState(14);
  const [action, setAction]   = useState<ActionType>('send_email');
  const [tmpl, setTmpl]       = useState('');

  const selectCls = 'bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50 w-full';

  const save = () => {
    if (!name.trim() || !tmpl.trim()) return;
    onSave({
      id: `r${Date.now()}`, name, trigger, triggerValue: trigger === 'days_before' ? trigVal : undefined,
      action, template: tmpl, active: true, runCount: 0,
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
      className="p-5 border border-indigo-500/30 rounded-2xl bg-indigo-500/5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-indigo-300 uppercase tracking-widest">New Automation Rule</h3>
        <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-lg transition-colors text-zinc-500"><X className="w-4 h-4" /></button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Rule Name</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. 2-Week RSVP Nudge"
            className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50 w-full placeholder:text-zinc-700" />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Action</label>
          <select value={action} onChange={e => setAction(e.target.value as ActionType)} className={selectCls}>
            {(Object.entries(ACTION_LABELS) as [ActionType, { label: string }][]).map(([k, v]) => (
              <option key={k} value={k} className="bg-zinc-900">{v.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Trigger</label>
          <select value={trigger} onChange={e => setTrigger(e.target.value as TriggerType)} className={selectCls}>
            {(Object.entries(TRIGGER_LABELS) as [TriggerType, { label: string }][]).map(([k, v]) => (
              <option key={k} value={k} className="bg-zinc-900">{v.label}</option>
            ))}
          </select>
        </div>
        {trigger === 'days_before' && (
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Days</label>
            <input type="number" value={trigVal} onChange={e => setTrigVal(Number(e.target.value))}
              className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50 w-full" />
          </div>
        )}
      </div>

      <div>
        <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Message Template</label>
        <textarea value={tmpl} onChange={e => setTmpl(e.target.value)} rows={3}
          placeholder="Use {name}, {event}, {date}, {amount} as dynamic variables…"
          className="bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50 w-full resize-none placeholder:text-zinc-700" />
        <p className="text-[10px] text-zinc-600 mt-1">Variables: {'{name}'} {'{event}'} {'{date}'} {'{amount}'} {'{vendor_name}'} {'{review_link}'}</p>
      </div>

      <div className="flex justify-end gap-3">
        <button onClick={onCancel} className="px-4 py-2 text-sm text-zinc-400 hover:text-white border border-white/10 hover:bg-white/5 rounded-xl transition-all font-medium">Cancel</button>
        <button onClick={save} disabled={!name.trim() || !tmpl.trim()}
          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-sm font-bold transition-all">
          Save Rule
        </button>
      </div>
    </motion.div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function IQuePage() {
  const { addToast, openTaskModal } = useAppStore();
  const [rules, setRules]       = useState<CommRule[]>(INITIAL_RULES);
  const [showForm, setShowForm] = useState(false);
  const [kbDocs, setKbDocs]     = useState<Array<{ id: string; title: string; category?: string; text: string }>>([]);
  const [readiness, setReadiness] = useState<{
    geminiConfigured: boolean;
    mongoConfigured: boolean;
    appwriteConfigured: boolean;
    resendConfigured: boolean;
    model: string;
    embeddingModel: string;
  } | null>(null);
  const [showKbForm, setShowKbForm] = useState(false);
  const [kbTitle, setKbTitle] = useState('');
  const [kbCategory, setKbCategory] = useState<'platform' | 'guidelines' | 'faq' | 'playbook'>('guidelines');
  const [kbContent, setKbContent] = useState('');
  const [kbBusy, setKbBusy] = useState(false);

  const loadKnowledge = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = {};
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
      const res = await fetch('/api/ai/knowledge', { headers });
      if (!res.ok) return;
      const data = await res.json();
      setReadiness(data.readiness ?? null);
      setKbDocs(Array.isArray(data.documents) ? data.documents : []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadKnowledge();
    });
  }, [loadKnowledge]);

  const handleSeedDefaults = async () => {
    setKbBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
      const res = await fetch('/api/ai/knowledge', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'seed-defaults' }),
      });
      if (!res.ok) throw new Error('Seed failed');
      const data = await res.json();
      addToast(`✅ Seeded ${data.seeded ?? 4} Event Expert docs to MongoDB Atlas.`, 'success');
      await loadKnowledge();
    } catch {
      addToast('Failed to seed knowledge base.', 'error');
    } finally {
      setKbBusy(false);
    }
  };

  const handleSaveKbDoc = async () => {
    if (!kbTitle.trim() || kbContent.trim().length < 10) {
      addToast('Enter a title and at least 10 characters of content.', 'error');
      return;
    }
    setKbBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
      const res = await fetch('/api/ai/knowledge', {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: kbTitle, category: kbCategory, content: kbContent }),
      });
      if (!res.ok) throw new Error('Save failed');
      setKbTitle('');
      setKbContent('');
      setShowKbForm(false);
      addToast('✅ Knowledge doc saved to MongoDB Atlas.', 'success');
      await loadKnowledge();
    } catch {
      addToast('Could not save knowledge document.', 'error');
    } finally {
      setKbBusy(false);
    }
  };

  const toggleRule = (id: string) => {
    setRules(prev => prev.map(r => r.id === id ? { ...r, active: !r.active } : r));
    const r = rules.find(r => r.id === id);
    addToast(`Rule "${r?.name}" ${r?.active ? 'paused' : 'activated'}.`, 'info');
  };

  const deleteRule = (id: string) => {
    setRules(prev => prev.filter(r => r.id !== id));
    addToast('Automation rule deleted.', 'warning');
  };

  const addRule = (rule: CommRule) => {
    setRules(prev => [rule, ...prev]);
    setShowForm(false);
    addToast(`Rule "${rule.name}" created and activated.`, 'success');
  };



  const activeCount = rules.filter(r => r.active).length;
  const totalRuns   = rules.reduce((s, r) => s + r.runCount, 0);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <LogoIcon className="w-5 h-5 text-white" />
          </div>
          iQue
        </h1>
        <p className="text-zinc-400 mt-2">Central intelligence engine — automations, drafting, and event Q&A.</p>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Active Rules',    value: activeCount,  color: 'text-indigo-400'  },
          { label: 'Total Automated', value: totalRuns,    color: 'text-emerald-400' },
          { label: 'Rules Paused',    value: rules.length - activeCount, color: 'text-amber-400' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
            className="p-4 border border-white/10 rounded-2xl bg-white/5 text-center">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Automation Rules */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-indigo-400" />
            Automation Rules
          </h2>
          <button onClick={() => setShowForm(s => !s)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
            <Plus className="w-4 h-4" /> New Rule
          </button>
        </div>

        <AnimatePresence>
          {showForm && <NewRuleForm onSave={addRule} onCancel={() => setShowForm(false)} />}
        </AnimatePresence>

        <div className="space-y-3 mt-4">
          {rules.map((rule, i) => {
            const trig   = TRIGGER_LABELS[rule.trigger];
            const act    = ACTION_LABELS[rule.action];
            const TrigIcon = trig.icon;
            const ActIcon  = act.icon;
            return (
              <motion.div key={rule.id}
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                className={`p-4 rounded-2xl border transition-all ${
                  rule.active
                    ? 'border-white/10 bg-white/5'
                    : 'border-white/5 bg-black/20 opacity-60'
                }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${rule.active ? 'bg-indigo-500/15' : 'bg-zinc-800'}`}>
                      <TrigIcon className={`w-4 h-4 ${rule.active ? trig.color : 'text-zinc-600'}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{rule.name}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className={`text-[10px] font-bold ${trig.color}`}>
                          {trig.label}{rule.triggerValue ? ` (${rule.triggerValue}d)` : ''}
                        </span>
                        <span className="text-zinc-700">→</span>
                        <div className="flex items-center gap-1 text-[10px] text-zinc-400 font-bold">
                          <ActIcon className="w-3 h-3" /> {act.label}
                        </div>
                        {rule.lastRan && <span className="text-[9px] text-zinc-600">· ran {rule.lastRan} · {rule.runCount}×</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => toggleRule(rule.id)} title={rule.active ? 'Pause' : 'Activate'}
                      className={`p-2 rounded-lg border transition-all ${
                        rule.active
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                          : 'bg-white/5 border-white/10 text-zinc-500 hover:bg-white/10'
                      }`}>
                      {rule.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={() => deleteRule(rule.id)}
                      className="p-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 rounded-lg transition-all">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {rule.active && (
                  <div className="mt-3 pt-3 border-t border-white/5">
                    <p className="text-[11px] text-zinc-500 italic leading-relaxed truncate">&ldquo;{rule.template.slice(0, 120)}{rule.template.length > 120 ? '…' : ''}&rdquo;</p>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Chat with iQue — Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent p-6"
      >
        {/* Decorative glow blobs */}
        <div className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-purple-500/10 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row items-center gap-6">
          {/* Visual: floating button replica */}
          <div className="shrink-0 relative">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-[0_0_32px_rgba(99,102,241,0.45)]">
              <LogoIcon className="w-10 h-10 text-white" />
            </div>
            {/* Pulse ring */}
            <span className="absolute inset-0 rounded-full animate-ping bg-indigo-500/20" />
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 mb-3">
              <Sparkles className="w-3 h-3 text-indigo-400" />
              <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest">AI Assistant</span>
            </div>
            <h2 className="text-2xl font-bold text-white">Chat with iQue</h2>
            <p className="mt-2 text-zinc-400 text-sm leading-relaxed max-w-lg">
              Use the <span className="font-semibold text-indigo-300">iQue button</span> in the{' '}
              <span className="font-semibold text-white">bottom-right corner</span> of any dashboard page to start a conversation —
              draft contracts, answer event questions, analyze finances, and more.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 justify-center sm:justify-start">
              {['Draft contracts', 'Analyze budgets', 'Write emails', 'Answer event Q&A'].map(tag => (
                <span key={tag} className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-400 font-medium">{tag}</span>
              ))}
            </div>
          </div>

          {/* Arrow hint */}
          <div className="hidden xl:flex flex-col items-center gap-1 text-zinc-600 shrink-0 pr-2">
            <MessageSquare className="w-5 h-5 text-indigo-500/50" />
            <span className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold">Bottom right</span>
          </div>
        </div>
      </motion.div>

      {/* Generative Drafting */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-purple-500/20 transition-colors" />
        <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
          <FileText className="w-5 h-5 text-purple-400" /> Generative Drafting
        </h2>
        <p className="text-zinc-400 text-sm mb-5">Auto-creates contracts, itemized invoices, and event briefs from client parameters. Open iQue (bottom right) and send one of these prompts instantly.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { label: 'Draft New Contract',  sub: 'From client parameters', color: 'purple' },
            { label: 'Generate Invoice',    sub: 'Itemized breakdown',      color: 'indigo' },
            { label: 'Create Event Brief',  sub: 'Vendor-ready PDF',        color: 'blue'   },
            { label: 'Create Task',         sub: 'Internal coordination',   color: 'emerald', isTask: true },
          ].map(btn => (
            <button key={btn.label}
              onClick={() => btn.isTask ? openTaskModal() : addToast('Open the iQue chat (bottom right) to generate this draft.', 'info')}
              className={`flex items-center justify-between p-4 bg-${btn.color}-500/10 hover:bg-${btn.color}-500/20 rounded-xl border border-${btn.color}-500/20 transition-colors group/btn`}>
              <div className="flex items-center gap-3">
                {btn.isTask ? <CheckCircle2 className={`w-4 h-4 text-${btn.color}-400`} /> : <FileText className={`w-4 h-4 text-${btn.color}-400`} />}
                <div className="text-left">
                  <span className={`block text-sm font-semibold text-${btn.color}-100`}>{btn.label}</span>
                  <span className={`text-xs text-${btn.color}-300/70`}>{btn.sub}</span>
                </div>
              </div>
              <Zap className={`w-4 h-4 text-${btn.color}-400 opacity-0 group-hover/btn:opacity-100 transition-opacity`} />
            </button>
          ))}
        </div>
      </motion.div>

      {/* Knowledge Base & External Readiness */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
        className="p-6 border border-indigo-500/30 rounded-2xl bg-gradient-to-br from-indigo-500/5 to-purple-500/5 backdrop-blur-md relative overflow-hidden space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <Bot className="w-6 h-6 text-indigo-400" /> iQue Knowledge Base & AI Stack
            </h2>
            <p className="text-zinc-400 text-sm mt-1">
              Grounds iQue in upQue playbooks, company SOPs, and MongoDB Atlas Vector Search ({kbDocs.length} synced docs).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handleSeedDefaults} disabled={kbBusy}
              className="flex items-center gap-1.5 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 rounded-xl text-xs font-bold transition-all disabled:opacity-50">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Seed Event Expert Playbooks
            </button>
            <button onClick={() => setShowKbForm(s => !s)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-500/20">
              <Plus className="w-4 h-4" /> Update Knowledge
            </button>
          </div>
        </div>

        {/* External Integrations Readiness Strip */}
        {readiness && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label: 'Gemini LLM', val: readiness.geminiConfigured ? readiness.model : 'Needs GEMINI_API_KEY', ok: readiness.geminiConfigured },
              { label: 'Atlas Vector RAG', val: readiness.mongoConfigured ? readiness.embeddingModel : 'Offline', ok: readiness.mongoConfigured },
              { label: 'Appwrite Auth/CDN', val: readiness.appwriteConfigured ? 'Connected' : 'Pending', ok: readiness.appwriteConfigured },
              { label: 'Resend Dispatch', val: readiness.resendConfigured ? 'Connected' : 'Needs RESEND_API_KEY', ok: readiness.resendConfigured },
            ].map(item => (
              <div key={item.label} className="px-3 py-2 rounded-xl border border-white/10 bg-black/40 flex flex-col gap-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">{item.label}</span>
                  <span className={`w-2 h-2 rounded-full ${item.ok ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                </div>
                <span className={`text-xs font-semibold truncate ${item.ok ? 'text-emerald-300' : 'text-amber-300'}`}>{item.val}</span>
              </div>
            ))}
          </div>
        )}

        {/* Inline Add Knowledge Doc Form */}
        {showKbForm && (
          <div className="p-4 rounded-xl border border-indigo-500/30 bg-black/40 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={kbTitle} onChange={e => setKbTitle(e.target.value)} placeholder="Document title (e.g. Rain Plan SOP)"
                className="sm:col-span-2 bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
              <select value={kbCategory} onChange={e => setKbCategory(e.target.value as 'platform' | 'guidelines' | 'faq' | 'playbook')}
                className="bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/50">
                <option value="guidelines">Company Guidelines</option>
                <option value="playbook">Event Playbook</option>
                <option value="faq">FAQ Repository</option>
                <option value="platform">Platform Rule</option>
              </select>
            </div>
            <textarea value={kbContent} onChange={e => setKbContent(e.target.value)} rows={3}
              placeholder="Paste pricing rules, venue load-in notes, contract policies, or vendor SOPs…"
              className="w-full bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 resize-none" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowKbForm(false)} className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white border border-white/10 rounded-lg">Cancel</button>
              <button onClick={handleSaveKbDoc} disabled={kbBusy}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg disabled:opacity-50">
                {kbBusy ? 'Saving…' : 'Save to Atlas'}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {kbDocs.length > 0 ? kbDocs.slice(0, 6).map(doc => (
            <div key={doc.id} className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-1.5 hover:border-white/10 transition-all">
              <div className="flex items-center justify-between gap-2 text-indigo-300">
                <span className="text-xs font-bold uppercase tracking-wider truncate">{doc.title || 'Knowledge Doc'}</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/20 shrink-0">
                  {doc.category || 'sop'}
                </span>
              </div>
              <p className="text-xs text-zinc-400 line-clamp-3 leading-relaxed">{doc.text}</p>
            </div>
          )) : [
            { icon: FileText, label: 'Company Guidelines',  sub: 'SOPs, brand tone, mission',           stat: 'Ready to seed',   color: 'text-indigo-300' },
            { icon: MessageSquare, label: 'FAQ Repository', sub: 'Common questions & pricing logic',    stat: 'Ready to seed',   color: 'text-purple-300' },
            { icon: Cloud, label: 'External Context',       sub: 'upQue platform & Atlas Vector RAG',   stat: '4 Core Playbooks', color: 'text-amber-300'  },
          ].map(kb => (
            <div key={kb.label} className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-2 hover:border-white/10 transition-all cursor-pointer"
              onClick={handleSeedDefaults}>
              <div className={`flex items-center gap-2 ${kb.color}`}>
                <kb.icon className="w-4 h-4" />
                <span className="text-sm font-bold uppercase tracking-wider">{kb.label}</span>
              </div>
              <p className="text-xs text-zinc-500">{kb.sub}</p>
              <p className="text-xs font-medium text-zinc-300">{kb.stat}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
