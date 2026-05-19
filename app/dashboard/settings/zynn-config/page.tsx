'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { Zap, MessageSquare, Mail, FileText, Calendar, Users, Bot, Sliders, Save } from 'lucide-react';
import { useAppStore } from '@/lib/store';

interface AutomationItem {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
  enabled: boolean;
  category: 'communication' | 'documents' | 'scheduling' | 'pipeline';
}

const AUTOMATIONS: AutomationItem[] = [
  { id: 'rsvp_chase',       label: 'RSVP Chase Emails',        description: 'Auto-send reminder emails to pending guests 30 days, 14 days, and 7 days before event',   icon: Mail,        enabled: true,  category: 'communication' },
  { id: 'deposit_followup', label: 'Deposit Follow-ups',        description: 'Remind prospects who haven\'t paid their deposit after 72 hours',                          icon: Zap,         enabled: true,  category: 'pipeline' },
  { id: 'day_of_briefing',  label: 'Day-of Briefing Email',     description: 'Auto-send event briefing to all staff and vendors at 7am on the event date',              icon: Calendar,    enabled: true,  category: 'scheduling' },
  { id: 'staff_kit_send',   label: 'Staff Welcome Kit',         description: 'Send the welcome kit email when a new staff member is assigned to an event',              icon: Users,       enabled: false, category: 'communication' },
  { id: 'contract_follow',  label: 'Contract Signature Chase',  description: 'Follow up on unsigned contracts every 48 hours for up to 2 weeks',                        icon: FileText,    enabled: true,  category: 'documents' },
  { id: 'vendor_confirm',   label: 'Vendor Confirmation Ping',  description: 'Auto-confirm vendor availability 2 weeks before each event',                              icon: MessageSquare,enabled: false, category: 'communication' },
  { id: 'prospect_engage',  label: 'New Lead Auto-Response',    description: 'Send an instant acknowledgment email when a new inquiry arrives from the booking widget',  icon: Bot,         enabled: true,  category: 'pipeline' },
  { id: 'collab_nudge',     label: 'Collaboration Nudge',       description: 'Remind coordinators and clients if Collab Station has been idle for 5+ days',             icon: MessageSquare,enabled: false, category: 'communication' },
];

const CATEGORY_LABELS: Record<string, string> = {
  communication: '📬 Communication',
  documents:     '📄 Documents',
  scheduling:    '📅 Scheduling',
  pipeline:      '🔄 Pipeline',
};

const TONE_OPTIONS = ['Professional', 'Warm & Friendly', 'Concise & Direct', 'Luxury Brand'] as const;

export default function ZynnConfigPage() {
  const { addToast } = useAppStore();
  const [automations, setAutomations] = useState(AUTOMATIONS);
  const [tone, setTone] = useState<typeof TONE_OPTIONS[number]>('Professional');
  const [agencyName, setAgencyName] = useState('');
  const [signature, setSignature] = useState('');
  const [saved, setSaved] = useState(false);

  const toggle = (id: string) => {
    setAutomations(prev => prev.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a));
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    addToast('✅ Zynn AI configuration saved.', 'success');
  };

  const grouped = AUTOMATIONS.reduce((acc, a) => {
    if (!acc[a.category]) acc[a.category] = [];
    acc[a.category].push(a);
    return acc;
  }, {} as Record<string, AutomationItem[]>);

  const enabledCount = automations.filter(a => a.enabled).length;

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-20">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <LogoIcon className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-white">Zynn AI Configuration</h1>
          <p className="text-sm text-zinc-500">{enabledCount} of {AUTOMATIONS.length} automations active</p>
        </div>
      </div>

      {/* Agency Voice */}
      <div className="p-6 rounded-2xl border border-white/10 bg-white/3 space-y-5">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <h2 className="text-sm font-black text-white">Agency Voice & Identity</h2>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-1.5">Agency Name (used in all AI-generated content)</label>
            <input value={agencyName} onChange={e => setAgencyName(e.target.value)} placeholder="e.g. Zyntune Productions"
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-1.5">Email Signature Closing</label>
            <input value={signature} onChange={e => setSignature(e.target.value)} placeholder="e.g. With Love & Expertise,"
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-2">Communication Tone</label>
            <div className="flex flex-wrap gap-2">
              {TONE_OPTIONS.map(t => (
                <button key={t} onClick={() => setTone(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${tone === t ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'bg-white/5 border-white/10 text-zinc-400 hover:border-white/20'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Automations */}
      {(Object.entries(grouped) as [string, AutomationItem[]][]).map(([cat, items]) => (
        <div key={cat}>
          <h2 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-3">{CATEGORY_LABELS[cat]}</h2>
          <div className="space-y-2">
            {items.map((item, i) => {
              const Icon = item.icon;
              const current = automations.find(a => a.id === item.id)!;
              return (
                <motion.div key={item.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                  className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-white/3 hover:bg-white/4 transition-colors">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4 text-indigo-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{item.label}</p>
                      <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">{item.description}</p>
                    </div>
                  </div>
                  <button onClick={() => toggle(item.id)} className={`w-11 h-6 rounded-full transition-all relative shrink-0 ml-4 ${current.enabled ? 'bg-indigo-600' : 'bg-white/10'}`}>
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${current.enabled ? 'left-6' : 'left-1'}`} />
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      ))}

      <button onClick={handleSave}
        className={`px-6 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${saved ? 'bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'}`}>
        <Save className="w-4 h-4" />{saved ? 'Saved!' : 'Save Configuration'}
      </button>
    </div>
  );
}
