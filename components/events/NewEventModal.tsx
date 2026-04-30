'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, MapPin, DollarSign, Users, Loader2, CheckCircle2, Clock, ChevronDown, FileText } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';

type EventType = 'Wedding' | 'Corporate' | 'Concert' | 'Private Party' | 'Birthday' | 'Conference';

interface EventTypeOption {
  type: EventType;
  emoji: string;
  color: string;
  bg: string;
  border: string;
}

const EVENT_TYPES: EventTypeOption[] = [
  { type: 'Wedding',      emoji: '💍', color: 'text-rose-400',    bg: 'bg-rose-500/10',    border: 'border-rose-500/30' },
  { type: 'Corporate',    emoji: '🏢', color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/30' },
  { type: 'Concert',      emoji: '🎤', color: 'text-purple-400',  bg: 'bg-purple-500/10',  border: 'border-purple-500/30' },
  { type: 'Private Party',emoji: '🎉', color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30' },
  { type: 'Birthday',     emoji: '🎂', color: 'text-pink-400',    bg: 'bg-pink-500/10',    border: 'border-pink-500/30' },
  { type: 'Conference',   emoji: '📋', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

type Step = 'type' | 'details' | 'budget' | 'confirm';

export default function NewEventModal({ open, onClose }: Props) {
  const router = useRouter();
  const { addToast, setActiveEventId } = useAppStore();

  const [step, setStep]               = useState<Step>('type');
  const [eventType, setEventType]     = useState<EventType | null>(null);
  const [clientName, setClientName]   = useState('');
  const [eventName, setEventName]     = useState('');
  const [date, setDate]               = useState('');
  const [time, setTime]               = useState('');
  const [venue, setVenue]             = useState('');
  const [guestCount, setGuestCount]   = useState('');
  const [budget, setBudget]           = useState('');
  const [notes, setNotes]             = useState('');
  const [isCreating, setIsCreating]   = useState(false);
  const [isCreated, setIsCreated]     = useState(false);

  const selectedType = EVENT_TYPES.find(t => t.type === eventType);

  const handleCreate = async () => {
    setIsCreating(true);
    await new Promise(r => setTimeout(r, 2000));
    const newId = `event_${Date.now()}`;
    setActiveEventId(newId);
    setIsCreated(true);
    addToast(`✅ ${eventName || eventType} created! Zynn is generating your task list…`, 'success');
    await new Promise(r => setTimeout(r, 1200));
    router.push('/dashboard/events/1');
    onClose();
    // reset
    setStep('type'); setEventType(null); setClientName(''); setEventName('');
    setDate(''); setTime(''); setVenue(''); setGuestCount('');
    setBudget(''); setNotes(''); setIsCreating(false); setIsCreated(false);
  };

  const canAdvanceDetails = clientName.trim() && date && time;
  const canAdvanceBudget  = budget.trim();

  const inputCls = 'w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/20 transition-all';
  const labelCls = 'block text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2';

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="w-full max-w-xl bg-[#111] border border-white/10 rounded-2xl shadow-2xl shadow-black/60 pointer-events-auto overflow-hidden">
              
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-white uppercase tracking-widest">New Event</h2>
                    <p className="text-[10px] text-zinc-500 capitalize">{step === 'type' ? 'Select event type' : step === 'details' ? 'Event details' : step === 'budget' ? 'Budget & scope' : 'Review & create'}</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg transition-colors text-zinc-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Progress Bar */}
              <div className="flex gap-1 px-6 pt-4">
                {(['type','details','budget','confirm'] as Step[]).map((s, i) => (
                  <div key={s} className={`flex-1 h-1 rounded-full transition-all duration-500 ${
                    i <= (['type','details','budget','confirm'] as Step[]).indexOf(step)
                      ? 'bg-indigo-500'
                      : 'bg-white/10'
                  }`} />
                ))}
              </div>

              {/* Body */}
              <div className="px-6 py-5">

                {/* STEP 1: Type */}
                {step === 'type' && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                    <p className="text-xs text-zinc-400 mb-4">What kind of event are you creating?</p>
                    <div className="grid grid-cols-3 gap-3">
                      {EVENT_TYPES.map(opt => (
                        <button
                          key={opt.type}
                          onClick={() => { setEventType(opt.type); setStep('details'); }}
                          className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all hover:scale-105 ${
                            eventType === opt.type
                              ? `${opt.bg} ${opt.border} ring-1 ring-inset ring-white/10`
                              : 'border-white/10 bg-white/5 hover:bg-white/10'
                          }`}
                        >
                          <span className="text-2xl">{opt.emoji}</span>
                          <span className={`text-xs font-bold ${opt.color}`}>{opt.type}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* STEP 2: Details */}
                {step === 'details' && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    {selectedType && (
                      <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${selectedType.bg} border ${selectedType.border} mb-2`}>
                        <span>{selectedType.emoji}</span>
                        <span className={`text-xs font-bold ${selectedType.color}`}>{selectedType.type}</span>
                        <button onClick={() => setStep('type')} className="ml-auto text-[10px] text-zinc-500 hover:text-white">change</button>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>Client / Host Name</label>
                        <input value={clientName} onChange={e => setClientName(e.target.value)} placeholder="e.g. Sarah Johnson" className={inputCls} />
                      </div>
                      <div>
                        <label className={labelCls}>Event Name</label>
                        <input value={eventName} onChange={e => setEventName(e.target.value)} placeholder="e.g. Johnson Wedding" className={inputCls} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}><Calendar className="w-3 h-3 inline mr-1" />Event Date</label>
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} />
                      </div>
                      <div>
                        <label className={labelCls}><Clock className="w-3 h-3 inline mr-1" />Start Time</label>
                        <input type="time" value={time} onChange={e => setTime(e.target.value)} className={inputCls} />
                      </div>
                    </div>
                    <div>
                      <label className={labelCls}><MapPin className="w-3 h-3 inline mr-1" />Venue / Location</label>
                      <input value={venue} onChange={e => setVenue(e.target.value)} placeholder="e.g. The Grand Estate, New York" className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}><Users className="w-3 h-3 inline mr-1" />Expected Guest Count</label>
                      <input type="number" value={guestCount} onChange={e => setGuestCount(e.target.value)} placeholder="e.g. 150" className={inputCls} />
                    </div>
                  </motion.div>
                )}

                {/* STEP 3: Budget */}
                {step === 'budget' && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    <div>
                      <label className={labelCls}><DollarSign className="w-3 h-3 inline mr-1" />Total Event Budget</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 font-bold">$</span>
                        <input type="number" value={budget} onChange={e => setBudget(e.target.value)} placeholder="45,000" className={`${inputCls} pl-8`} />
                      </div>
                    </div>
                    <div>
                      <label className={labelCls}><FileText className="w-3 h-3 inline mr-1" />Notes for Zynn AI</label>
                      <textarea
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        rows={4}
                        placeholder="Describe the vibe, special requirements, dietary restrictions, music preferences, or anything Zynn should know…"
                        className={`${inputCls} resize-none`}
                      />
                    </div>
                    <div className="p-3 bg-indigo-500/5 border border-indigo-500/20 rounded-xl flex items-start gap-2">
                      <LogoIcon className="w-3.5 h-3.5 text-indigo-400 mt-0.5 shrink-0" />
                      <p className="text-[10px] text-zinc-400 leading-relaxed">
                        Zynn will use these notes to pre-populate your task list, draft the initial client welcome email, and configure vendor recommendations based on your budget and event type.
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* STEP 4: Confirm */}
                {step === 'confirm' && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                    <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-3">
                      {[
                        { label: 'Event Type', value: `${selectedType?.emoji} ${eventType}` },
                        { label: 'Client', value: clientName || '—' },
                        { label: 'Event Name', value: eventName || `${clientName} ${eventType}` },
                        { label: 'Date & Time', value: date && time ? `${new Date(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} at ${time}` : '—' },
                        { label: 'Venue', value: venue || '—' },
                        { label: 'Guest Count', value: guestCount ? `${Number(guestCount).toLocaleString()} guests` : '—' },
                        { label: 'Budget', value: budget ? `$${Number(budget).toLocaleString()}` : '—' },
                      ].map(row => (
                        <div key={row.label} className="flex justify-between items-baseline">
                          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{row.label}</span>
                          <span className="text-sm font-semibold text-white">{row.value}</span>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl flex items-start gap-2">
                      <LogoIcon className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                      <p className="text-[10px] text-zinc-400 leading-relaxed">
                        On creation, Zynn will: generate a day-of timeline template, draft a client welcome email, create your opening task list, and flag any budget risks based on event type benchmarks.
                      </p>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 pb-5 flex items-center justify-between gap-3">
                {step !== 'type' && !isCreated && (
                  <button
                    onClick={() => {
                      const prev: Record<Step, Step> = { type: 'type', details: 'type', budget: 'details', confirm: 'budget' };
                      setStep(prev[step]);
                    }}
                    className="px-4 py-2 text-sm text-zinc-400 hover:text-white border border-white/10 hover:bg-white/5 rounded-xl transition-all font-medium"
                  >
                    ← Back
                  </button>
                )}
                <div className="flex-1" />

                {step === 'details' && (
                  <button
                    disabled={!canAdvanceDetails}
                    onClick={() => setStep('budget')}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
                  >
                    Continue →
                  </button>
                )}
                {step === 'budget' && (
                  <button
                    disabled={!canAdvanceBudget}
                    onClick={() => setStep('confirm')}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
                  >
                    Review Event →
                  </button>
                )}
                {step === 'confirm' && (
                  <button
                    onClick={handleCreate}
                    disabled={isCreating || isCreated}
                    className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-xl text-sm font-black transition-all shadow-lg shadow-emerald-500/20"
                  >
                    {isCreating ? (
                      <><Loader2 className="w-4 h-4 animate-spin" />Creating with Zynn…</>
                    ) : isCreated ? (
                      <><CheckCircle2 className="w-4 h-4" />Created!</>
                    ) : (
                      <><LogoIcon className="w-4 h-4" />Create Event</>
                    )}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
