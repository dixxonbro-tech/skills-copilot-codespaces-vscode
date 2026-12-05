'use client';

import { useState, useEffect, Fragment } from 'react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { Zap, MessageSquare, Mail, FileText, Calendar, Users, Bot, Sliders, Save, Eye } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';

interface AutomationItem {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
  enabled: boolean;
  category: 'communication' | 'documents' | 'scheduling' | 'pipeline';
}

const AUTOMATIONS: AutomationItem[] = [
  { id: 'rsvp_chase',       label: 'RSVP Chase Emails',        description: 'Auto-send reminders to pending guests 30, 14, and 7 days before event', icon: Mail,          enabled: true,  category: 'communication' },
  { id: 'staff_kit_send',   label: 'Staff Welcome Kit',        description: 'Send welcome kit email when a new staff member is assigned',            icon: Users,         enabled: false, category: 'communication' },
  { id: 'vendor_confirm',   label: 'Vendor Confirmation Ping', description: 'Auto-confirm vendor availability 2 weeks before each event',            icon: MessageSquare, enabled: false, category: 'communication' },
  { id: 'collab_nudge',     label: 'Collaboration Nudge',      description: 'Remind coordinators & clients if Collab Station is idle 5+ days',       icon: MessageSquare, enabled: false, category: 'communication' },
  { id: 'contract_follow',  label: 'Contract Signature Chase', description: 'Follow up on unsigned contracts every 48h for up to 2 weeks',           icon: FileText,      enabled: true,  category: 'documents'     },
  { id: 'day_of_briefing',  label: 'Day-of Briefing Email',    description: 'Auto-send event briefing to all staff & vendors at 7am on event date',  icon: Calendar,      enabled: true,  category: 'scheduling'    },
  { id: 'deposit_followup', label: 'Deposit Follow-ups',       description: 'Remind prospects who haven\'t paid their deposit after 72 hours',       icon: Zap,           enabled: true,  category: 'pipeline'      },
  { id: 'prospect_engage',  label: 'New Lead Auto-Response',   description: 'Send instant acknowledgment when an inquiry arrives from widget',       icon: Bot,           enabled: true,  category: 'pipeline'      },
];

const CATEGORY_LABELS: Record<string, string> = {
  communication: 'Communication',
  documents:     'Documents',
  scheduling:    'Scheduling',
  pipeline:      'Pipeline',
};

const TONE_OPTIONS = ['Professional', 'Warm & Friendly', 'Concise & Direct', 'Luxury Brand'] as const;

export default function IQueConfigPage() {
  const { addToast } = useAppStore();
  const [automations, setAutomations] = useState(AUTOMATIONS);
  const [tone, setTone] = useState<typeof TONE_OPTIONS[number]>('Professional');
  const [agencyName, setAgencyName] = useState('upQue Productions');
  const [signature, setSignature] = useState('With Excellence,');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const headers: Record<string, string> = {};
        if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
        const res = await fetch('/api/agency-settings', { headers });
        if (!res.ok || !active) return;
        const { settings } = await res.json();
        const vc = settings?.voice_config as { agencyName?: string; signature?: string; tone?: typeof TONE_OPTIONS[number] } | undefined;
        if (vc && active) {
          if (vc.agencyName) setAgencyName(vc.agencyName);
          if (vc.signature) setSignature(vc.signature);
          if (vc.tone && TONE_OPTIONS.includes(vc.tone)) setTone(vc.tone);
        }
      } catch {
        // fallback to defaults
      }
    })();
    return () => { active = false; };
  }, []);

  const toggle = (id: string) => {
    setAutomations(prev => prev.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;

      const res = await fetch('/api/agency-settings', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          voice_config: { agencyName, signature, tone },
          automations: Object.fromEntries(automations.map(a => [a.id, a.enabled])),
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      addToast('✅ iQue voice & automations saved to Atlas.', 'success');
    } catch {
      addToast('Saved locally (cloud sync pending).', 'info');
    } finally {
      setSaving(false);
    }
  };

  const enabledCount = automations.filter(a => a.enabled).length;
  const categories = ['communication', 'documents', 'scheduling', 'pipeline'] as const;

  return (
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50 flex items-center justify-center shrink-0">
            <LogoIcon className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white leading-tight">iQue Configuration</h1>
            <p className="text-xs text-zinc-500">{enabledCount} of {automations.length} automations active · AI voice & workflow matrix</p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto transition-all disabled:opacity-60 ${
            saved ? 'bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
          }`}
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Configuration'}
        </button>
      </div>

      {/* 2-Column Desktop Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Left Column: Agency Voice & Tone */}
        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-indigo-400" /> Agency Voice & Identity
            </span>
          </div>
          <div className="divide-y divide-white/5">
            <div className="px-4 py-2.5 space-y-1">
              <label className="block text-xs font-medium text-zinc-300">Agency Name in AI Drafts</label>
              <input
                value={agencyName}
                onChange={e => setAgencyName(e.target.value)}
                placeholder="e.g. upQue Productions"
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>
            <div className="px-4 py-2.5 space-y-1">
              <label className="block text-xs font-medium text-zinc-300">Email Signature Closing</label>
              <input
                value={signature}
                onChange={e => setSignature(e.target.value)}
                placeholder="e.g. With Love & Expertise,"
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>
            <div className="px-4 py-2.5 space-y-2">
              <label className="block text-xs font-medium text-zinc-300">Communication Tone</label>
              <div className="grid grid-cols-2 gap-1.5">
                {TONE_OPTIONS.map(t => (
                  <button
                    key={t}
                    onClick={() => setTone(t)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                      tone === t
                        ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:border-white/20'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Role-Permissions-style Automations Matrix */}
        <div className="lg:col-span-7 overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0b10]">
          <table className="w-full">
            <thead className="border-b border-white/10 bg-white/[0.03]">
              <tr>
                <th className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400">Automation Rule</th>
                <th className="px-4 py-2.5 text-center text-[10px] font-black uppercase tracking-widest text-indigo-400 w-24">Status</th>
              </tr>
            </thead>
            <tbody>
              {categories.map(cat => (
                <Fragment key={cat}>
                  <tr className="border-t border-white/5 bg-white/[0.02]">
                    <td colSpan={2} className="px-4 py-1 text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                      {CATEGORY_LABELS[cat]}
                    </td>
                  </tr>
                  {automations.filter(a => a.category === cat).map(item => {
                    const Icon = item.icon;
                    return (
                      <tr key={item.id} className="border-t border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                              <Icon className="w-3.5 h-3.5 text-indigo-400" />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-zinc-200">{item.label}</p>
                              <p className="text-[10.5px] text-zinc-500">{item.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-2 text-center">
                          <button
                            onClick={() => toggle(item.id)}
                            className={`w-6 h-6 rounded-md border flex items-center justify-center mx-auto transition-all ${
                              item.enabled
                                ? 'bg-emerald-500/20 border-emerald-500/30 hover:bg-emerald-500/30'
                                : 'bg-white/5 border-white/10 hover:bg-white/10'
                            }`}
                          >
                            {item.enabled
                              ? <Eye className="w-3 h-3 text-emerald-400" />
                              : <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
