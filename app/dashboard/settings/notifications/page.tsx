'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Mail, MessageSquare, Zap, Calendar, CreditCard, Users, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAppStore } from '@/lib/store';

interface NotifPref {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
  channels: { email: boolean; sms: boolean; inApp: boolean };
}

const DEFAULT_PREFS: NotifPref[] = [
  { id: 'rsvp_update',    label: 'RSVP Updates',          description: 'When a guest confirms, declines, or joins the waitlist', icon: Users,       channels: { email: true,  sms: false, inApp: true  } },
  { id: 'deposit_paid',   label: 'Deposit Confirmed',      description: 'When a Stripe payment is received for an event deposit', icon: CreditCard,  channels: { email: true,  sms: true,  inApp: true  } },
  { id: 'task_due',       label: 'Task Reminders',         description: '24h before a task is due or overdue',                   icon: CheckCircle2,channels: { email: true,  sms: false, inApp: true  } },
  { id: 'event_today',    label: 'Day-of Event Briefing',  description: 'Auto-briefing sent at 7am on the event date',           icon: Calendar,    channels: { email: true,  sms: true,  inApp: false } },
  { id: 'collab_message', label: 'Collaboration Messages', description: 'New messages in any Collab Station',                    icon: MessageSquare,channels: { email: false, sms: false, inApp: true  } },
  { id: 'vendor_update',  label: 'Vendor Updates',         description: 'Contract status changes or vendor replies',              icon: Zap,         channels: { email: true,  sms: false, inApp: true  } },
  { id: 'new_lead',       label: 'New CRM Lead',           description: 'Incoming inquiry from booking widget or calendar',       icon: Bell,        channels: { email: true,  sms: true,  inApp: true  } },
  { id: 'system',         label: 'System & Security',      description: 'Login from new device, password changes',                icon: AlertTriangle,channels: { email: true, sms: true,  inApp: true  } },
];

type Channel = 'email' | 'sms' | 'inApp';

export default function NotificationsPage() {
  const { addToast } = useAppStore();
  const [prefs, setPrefs] = useState<NotifPref[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_PREFS;
    try {
      const stored = localStorage.getItem('zyntune_notif_prefs');
      if (stored) return JSON.parse(stored) as NotifPref[];
    } catch {}
    return DEFAULT_PREFS;
  });
  const [saved, setSaved] = useState(false);

  const toggle = (id: string, ch: Channel) => {
    setPrefs(prev => {
      const next = prev.map(p =>
        p.id === id ? { ...p, channels: { ...p.channels, [ch]: !p.channels[ch] } } : p
      );
      try { localStorage.setItem('zyntune_notif_prefs', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const handleSave = () => {
    try { localStorage.setItem('zyntune_notif_prefs', JSON.stringify(prefs)); } catch {}
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    addToast('✅ Notification preferences saved.', 'success');
  };

  const CHANNELS: { key: Channel; label: string; icon: React.ElementType }[] = [
    { key: 'email', label: 'Email', icon: Mail },
    { key: 'sms',   label: 'SMS',   icon: MessageSquare },
    { key: 'inApp', label: 'In-App', icon: Bell },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-2xl font-black text-white">Notification Preferences</h1>
        <p className="text-sm text-zinc-500 mt-1">Control what you get notified about and how.</p>
      </div>

      {/* Channel legend */}
      <div className="flex items-center gap-6 p-4 rounded-xl bg-white/3 border border-white/10">
        {CHANNELS.map(({ key, label, icon: Icon }) => (
          <div key={key} className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-zinc-400" />
            <span className="text-xs font-bold text-zinc-400">{label}</span>
          </div>
        ))}
        <p className="ml-auto text-[11px] text-zinc-600">Toggle each channel per notification type below</p>
      </div>

      {/* Prefs table */}
      <div className="rounded-xl border border-white/10 overflow-hidden divide-y divide-white/5">
        {prefs.map((pref, i) => {
          const Icon = pref.icon;
          return (
            <motion.div key={pref.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="flex flex-col sm:flex-row items-start sm:items-center gap-3 px-4 sm:px-5 py-4 hover:bg-white/3 transition-colors">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-zinc-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white">{pref.label}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{pref.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 ml-0 sm:ml-6 shrink-0 self-end sm:self-auto">
                {CHANNELS.map(({ key, label }) => (
                  <div key={key} className="flex flex-col items-center gap-1">
                    <span className="text-[9px] text-zinc-600 uppercase tracking-widest font-bold">{label}</span>
                    <button
                      onClick={() => toggle(pref.id, key)}
                      className={`w-10 h-5 rounded-full transition-all relative ${pref.channels[key] ? 'bg-indigo-600' : 'bg-white/10'}`}
                    >
                      <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${pref.channels[key] ? 'left-5' : 'left-0.5'}`} />
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>

      <button onClick={handleSave}
        className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${saved ? 'bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'}`}>
        {saved ? '✅ Saved!' : 'Save Preferences'}
      </button>
    </div>
  );
}
