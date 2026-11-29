'use client';

import { useState } from 'react';
import { Bell, MessageSquare, Zap, Calendar, CreditCard, Users, CheckCircle2, AlertTriangle, Save, Eye } from 'lucide-react';
import { useAppStore } from '@/lib/store';

interface NotifPref {
  id: string;
  label: string;
  description: string;
  group: string;
  icon: React.ElementType;
  channels: { email: boolean; sms: boolean; inApp: boolean };
}

const DEFAULT_PREFS: NotifPref[] = [
  { id: 'rsvp_update',    group: 'Events & Day-Of', label: 'RSVP Updates',           description: 'Guest confirms, declines, or joins waitlist',      icon: Users,        channels: { email: true,  sms: false, inApp: true  } },
  { id: 'event_today',    group: 'Events & Day-Of', label: 'Day-of Event Briefing',   description: 'Auto-briefing sent at 7am on event date',          icon: Calendar,     channels: { email: true,  sms: true,  inApp: false } },
  { id: 'task_due',       group: 'Events & Day-Of', label: 'Task Reminders',          description: '24h before a task is due or overdue',              icon: CheckCircle2, channels: { email: true,  sms: false, inApp: true  } },
  { id: 'collab_message', group: 'Team & Vendors',  label: 'Collaboration Messages',  description: 'New messages in any Collab Station',               icon: MessageSquare,channels: { email: false, sms: false, inApp: true  } },
  { id: 'vendor_update',  group: 'Team & Vendors',  label: 'Vendor Updates',          description: 'Contract status changes or vendor replies',        icon: Zap,          channels: { email: true,  sms: false, inApp: true  } },
  { id: 'deposit_paid',   group: 'Finance & Leads', label: 'Deposit Confirmed',       description: 'Stripe payment received for an event deposit',     icon: CreditCard,   channels: { email: true,  sms: true,  inApp: true  } },
  { id: 'new_lead',       group: 'Finance & Leads', label: 'New CRM Lead',            description: 'Incoming inquiry from booking widget or calendar', icon: Bell,         channels: { email: true,  sms: true,  inApp: true  } },
  { id: 'system',         group: 'Security',        label: 'System & Security',       description: 'Login from new device or password change',         icon: AlertTriangle,channels: { email: true,  sms: true,  inApp: true  } },
];

type Channel = 'email' | 'sms' | 'inApp';

export default function NotificationsPage() {
  const { addToast } = useAppStore();
  const [prefs, setPrefs] = useState<NotifPref[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_PREFS;
    try {
      const stored = localStorage.getItem('upque_notif_prefs');
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<NotifPref>[];
        return DEFAULT_PREFS.map(d => {
          const match = parsed.find(p => p.id === d.id);
          return match?.channels ? { ...d, channels: match.channels } : d;
        });
      }
    } catch {}
    return DEFAULT_PREFS;
  });
  const [saved, setSaved] = useState(false);

  const toggle = (id: string, ch: Channel) => {
    setPrefs(prev => {
      const next = prev.map(p =>
        p.id === id ? { ...p, channels: { ...p.channels, [ch]: !p.channels[ch] } } : p
      );
      try { localStorage.setItem('upque_notif_prefs', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const handleSave = () => {
    try { localStorage.setItem('upque_notif_prefs', JSON.stringify(prefs)); } catch {}
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    addToast('✅ Notification matrix saved.', 'success');
  };

  const CHANNELS: { key: Channel; label: string; color: string }[] = [
    { key: 'email', label: 'Email',  color: 'text-indigo-400' },
    { key: 'sms',   label: 'SMS',    color: 'text-emerald-400' },
    { key: 'inApp', label: 'In-App', color: 'text-purple-400' },
  ];

  const groups = [...new Set(DEFAULT_PREFS.map(p => p.group))];

  return (
    <div className="max-w-5xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <h1 className="text-xl font-black text-white leading-tight">Notification Preferences</h1>
          <p className="text-xs text-zinc-500">Control what you get notified about across Email, SMS, and In-App channels.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-3 text-[11px] text-zinc-500 bg-white/[0.02] border border-white/[0.07] px-3 py-1.5 rounded-xl">
            <span className="flex items-center gap-1"><Eye className="w-3 h-3 text-emerald-400" /> Active</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-white/5 border border-white/10 inline-flex items-center justify-center"><span className="w-1 h-1 rounded-full bg-zinc-600" /></span> Muted</span>
          </div>
          <button
            onClick={handleSave}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              saved ? 'bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            {saved ? 'Saved!' : 'Save Preferences'}
          </button>
        </div>
      </div>

      {/* Role-Permissions-style Channel Matrix Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0b10]">
        <table className="w-full min-w-[500px]">
          <thead className="border-b border-white/10 bg-white/[0.03]">
            <tr>
              <th className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-500">Notification Trigger</th>
              {CHANNELS.map(ch => (
                <th key={ch.key} className={`px-4 py-2.5 text-center text-[10px] font-black uppercase tracking-widest w-24 ${ch.color}`}>
                  {ch.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map(group => (
              <>
                <tr key={`grp-${group}`} className="border-t border-white/5 bg-white/[0.02]">
                  <td colSpan={4} className="px-4 py-1 text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                    {group}
                  </td>
                </tr>
                {prefs.filter(p => p.group === group).map(pref => {
                  const Icon = pref.icon;
                  return (
                    <tr key={pref.id} className="border-t border-white/5 hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                            <Icon className="w-3.5 h-3.5 text-zinc-400" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-200">{pref.label}</p>
                            <p className="text-[10.5px] text-zinc-500">{pref.description}</p>
                          </div>
                        </div>
                      </td>
                      {CHANNELS.map(ch => {
                        const enabled = pref.channels[ch.key];
                        return (
                          <td key={ch.key} className="px-4 py-2 text-center">
                            <button
                              onClick={() => toggle(pref.id, ch.key)}
                              className={`w-6 h-6 rounded-md border flex items-center justify-center mx-auto transition-all ${
                                enabled
                                  ? 'bg-emerald-500/20 border-emerald-500/30 hover:bg-emerald-500/30'
                                  : 'bg-white/5 border-white/10 hover:bg-white/10'
                              }`}
                            >
                              {enabled
                                ? <Eye className="w-3 h-3 text-emerald-400" />
                                : <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
