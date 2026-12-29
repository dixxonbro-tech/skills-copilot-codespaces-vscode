'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState, useEffect, use } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Users,
  MapPin,
  Music,
  Camera,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Palette,
  Clock,
  DollarSign,
  Utensils,
  Star,
  Building,
  UserCheck,
  AlertCircle,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEvents } from '@/hooks/useEvents';
import { useAppStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { isDemoModeClient } from '@/lib/demo-data';

interface QuestionOption {
  label: string;
  value: string;
  icon?: React.ElementType;
  color?: string;
}

interface Question {
  id: string;
  title: string;
  subtitle: string;
  type: 'confirm_event' | 'select' | 'multi' | 'textarea' | 'range';
  icon: React.ElementType;
  options?: QuestionOption[];
  placeholder?: string;
  min?: number;
  max?: number;
  unit?: string;
}

interface EventPrefill {
  name: string;
  event_type: string;
  date: string;
  location: string;
  guest_count: number;
  company_name: string;
  coordinator_name: string;
}

// First step confirms pre-populated event name & date tied to assigning company/coordinator;
// remaining steps collect detail answers to send back to their coordinator/planner.
const QUESTIONS: Question[] = [
  {
    id: 'event_confirmation',
    title: 'Confirm your event details',
    subtitle: 'Your planning company and coordinator have linked this portal to your event. Please confirm the event name and date below.',
    type: 'confirm_event',
    icon: UserCheck,
  },
  {
    id: 'guest_count',
    title: 'Estimated guest count update?',
    subtitle: 'Helps your coordinator refine catering, floor plan tables, and staffing ratios.',
    type: 'range',
    icon: Users,
    min: 10,
    max: 500,
    unit: 'guests',
  },
  {
    id: 'venue_status',
    title: 'Venue & walkthrough readiness',
    subtitle: 'Let your planner know if site logistics or secondary spaces still need confirmation.',
    type: 'select',
    icon: MapPin,
    options: [
      { label: 'Venue locked & site walkthrough complete', value: 'booked', color: 'text-emerald-400' },
      { label: 'Venue contracted — need walkthrough / tech check', value: 'narrowed', color: 'text-amber-400' },
      { label: 'Reviewing finalist venues with coordinator', value: 'searching', color: 'text-blue-400' },
      { label: 'Need venue shortlist recommendations', value: 'help', color: 'text-purple-400' },
    ],
  },
  {
    id: 'vibe',
    title: 'What aesthetic & mood resonates most?',
    subtitle: 'Select all styles you want reflected in your mood board and vendor briefs.',
    type: 'multi',
    icon: Palette,
    options: [
      { label: 'Elegant & Classic', value: 'elegant' },
      { label: 'Rustic & Natural', value: 'rustic' },
      { label: 'Modern & Minimalist', value: 'modern' },
      { label: 'Bohemian & Garden', value: 'boho' },
      { label: 'Editorial & Bold', value: 'glam' },
      { label: 'Intimate & Candlelit', value: 'intimate' },
      { label: 'High-Energy Festival', value: 'festival' },
      { label: 'Cultural / Traditional', value: 'cultural' },
    ],
  },
  {
    id: 'priorities',
    title: 'Top priorities for your planner to champion',
    subtitle: 'Select up to 3 areas where your coordinator should focus extra attention.',
    type: 'multi',
    icon: Star,
    options: [
      { label: 'Photography & Video', value: 'photo', icon: Camera, color: 'text-rose-400' },
      { label: 'Music & Live Entertainment', value: 'music', icon: Music, color: 'text-indigo-400' },
      { label: 'Food, Bar & Dietary Care', value: 'food', icon: Utensils, color: 'text-emerald-400' },
      { label: 'Décor, Lighting & Florals', value: 'decor', icon: Palette, color: 'text-purple-400' },
      { label: 'Guest Flow & Timeline', value: 'timeline', icon: Clock, color: 'text-blue-400' },
      { label: 'Budget Optimization', value: 'budget', icon: DollarSign, color: 'text-amber-400' },
    ],
  },
  {
    id: 'special_notes',
    title: 'Detail notes for your coordinator',
    subtitle: 'Share cultural traditions, VIP seating dynamics, food allergies, accessibility needs, or surprise moments.',
    type: 'textarea',
    icon: LogoIcon,
    placeholder: 'Type any special instructions or questions for your planner…',
  },
];

export default function ClientOnboardingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: eventId } = use(params);
  const router = useRouter();
  const { events } = useEvents();
  const { agencyName, userName, addToast } = useAppStore();

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[] | number>>({
    guest_count: 150,
  });
  const [prefill, setPrefill] = useState<EventPrefill>({
    name: 'Smith-Johnson Wedding',
    event_type: 'Wedding',
    date: 'October 15, 2026',
    location: 'The Grand Estate, NY',
    guest_count: 150,
    company_name: agencyName || 'upQue Event Studio',
    coordinator_name: userName || 'Alex Rivera',
  });
  const [confirmedChoice, setConfirmedChoice] = useState<'confirmed' | 'needs_fix'>('confirmed');
  const [correctionNote, setCorrectionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  // Populate pre-filled event, company, and coordinator info from /api/portal or store
  useEffect(() => {
    let active = true;
    void (async () => {
      const matched = events.find((e) => e.id === eventId) ?? events[0];
      if (matched && active) {
        setPrefill((p) => ({
          ...p,
          name: matched.name,
          event_type: matched.type || p.event_type,
          date: matched.date || p.date,
          location: matched.location || p.location,
          guest_count: matched.guestCount || p.guest_count,
          company_name: agencyName || p.company_name,
          coordinator_name: matched.coordinatorName || p.coordinator_name,
        }));
        if (matched.guestCount > 0) {
          setAnswers((a) => ({ ...a, guest_count: matched.guestCount }));
        }
      }

      if (isDemoModeClient()) return;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) return;
        const res = await fetch(`/api/portal?eventId=${encodeURIComponent(eventId)}`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (data.event && active) {
          setPrefill({
            name: data.event.name || 'Your Event',
            event_type: data.event.event_type || 'Event',
            date: data.event.date ? String(data.event.date).slice(0, 10) : 'Date TBD',
            location: data.event.location || 'TBD',
            guest_count: Number(data.event.guest_count || 150),
            company_name: data.event.company_name || agencyName || 'upQue Event Studio',
            coordinator_name: data.event.coordinator_name || 'Lead Coordinator',
          });
          if (data.event.guest_count > 0) {
            setAnswers((a) => ({ ...a, guest_count: Number(data.event.guest_count) }));
          }
        }
      } catch {
        // fallback already hydrated above
      }
    })();
    return () => { active = false; };
  }, [eventId, events, agencyName]);

  const question = QUESTIONS[step];
  const progress = ((step + 1) / QUESTIONS.length) * 100;
  const currentAnswer = answers[question.id];

  const setAnswer = (val: string | string[] | number) => {
    setAnswers((prev) => ({ ...prev, [question.id]: val }));
  };

  const toggleMulti = (val: string) => {
    const current = (currentAnswer as string[]) || [];
    if (current.includes(val)) {
      setAnswer(current.filter((v) => v !== val));
    } else {
      setAnswer([...current, val]);
    }
  };

  const canProceed = () => {
    if (question.type === 'confirm_event') {
      return confirmedChoice === 'confirmed' || correctionNote.trim().length > 0;
    }
    if (question.type === 'textarea') return true;
    if (question.type === 'range') return true;
    if (question.type === 'multi') return ((currentAnswer as string[]) || []).length > 0;
    return Boolean(currentAnswer);
  };

  const handleNext = () => {
    if (step < QUESTIONS.length - 1) {
      setStep((s) => s + 1);
    } else {
      void handleSubmit();
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const intakePayload = {
      confirmed_event_details: confirmedChoice === 'confirmed',
      confirmed_name: prefill.name,
      confirmed_date: prefill.date,
      event_type: prefill.event_type,
      correction_note: confirmedChoice === 'needs_fix' ? correctionNote.trim() : undefined,
      guest_count: typeof answers.guest_count === 'number' ? answers.guest_count : prefill.guest_count,
      venue_status: typeof answers.venue_status === 'string' ? answers.venue_status : 'booked',
      vibe: Array.isArray(answers.vibe) ? answers.vibe : [],
      priorities: Array.isArray(answers.priorities) ? answers.priorities : [],
      special_notes: typeof answers.special_notes === 'string' ? answers.special_notes : '',
      submitted_at: new Date().toISOString(),
    };

    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(`upque_portal_intake_${eventId}`, JSON.stringify(intakePayload));
      }
      const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      if (!isDemoModeClient() && session?.access_token) {
        await fetch('/api/portal', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            eventId,
            onboarding_intake: intakePayload,
          }),
        });
      }
      addToast(`Details sent to ${prefill.coordinator_name} at ${prefill.company_name}!`, 'success');
    } catch {
      addToast('Saved locally; coordinator will review on sync.', 'info');
    } finally {
      setSubmitting(false);
      setCompleted(true);
      setTimeout(() => {
        router.push(`/dashboard/events/${eventId}/portal`);
      }, 1800);
    }
  };

  if (completed) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-5 max-w-md bg-[#0b0b10] border border-white/10 rounded-3xl p-8"
        >
          <div className="w-16 h-16 mx-auto bg-gradient-to-br from-emerald-500 to-teal-400 rounded-full flex items-center justify-center shadow-2xl shadow-emerald-500/30">
            <CheckCircle2 className="w-8 h-8 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white">Sent to {prefill.coordinator_name}</h2>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Your confirmation and event detail notes for <strong className="text-white">{prefill.name}</strong> have been delivered to{' '}
              <strong className="text-white">{prefill.company_name}</strong>.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 text-indigo-400">
            <LogoIcon className="w-4 h-4 animate-spin" />
            <span className="text-xs font-bold">Opening your Client Portal…</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-6 px-4 space-y-5">
      {/* Company & Coordinator Attribution Header */}
      <div className="bg-[#0b0b10] border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0">
            <Building className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-xs font-black text-white">{prefill.company_name}</p>
            <p className="text-[11px] text-zinc-400">
              Assigned Coordinator: <strong className="text-indigo-300">{prefill.coordinator_name}</strong>
            </p>
          </div>
        </div>
        <span className="text-[10px] font-black text-indigo-300 uppercase tracking-widest bg-indigo-500/10 border border-indigo-500/25 px-2.5 py-1 rounded-full self-start sm:self-auto">
          Client Portal Setup
        </span>
      </div>

      {/* Progress Bar */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
            Step {step + 1} of {QUESTIONS.length}
          </span>
          <span className="text-[10px] font-bold text-indigo-400 tabular-nums">{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 bg-black/50 rounded-full overflow-hidden border border-white/10">
          <motion.div
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
          />
        </div>
      </div>

      {/* Question Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -28 }}
          transition={{ duration: 0.25 }}
          className="p-6 border border-white/10 rounded-2xl bg-[#0b0b10] space-y-5"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center shrink-0">
              <question.icon className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">{question.title}</h2>
              <p className="text-xs text-zinc-400 mt-1">{question.subtitle}</p>
            </div>
          </div>

          <div className="space-y-3">
            {/* CONFIRM EVENT STEP */}
            {question.type === 'confirm_event' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-4 rounded-xl bg-black/50 border border-white/10">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Event Name</span>
                    <p className="text-sm font-black text-white mt-0.5">{prefill.name}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Event Type</span>
                    <p className="text-sm font-bold text-indigo-300 mt-0.5">{prefill.event_type}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Scheduled Date</span>
                    <p className="text-sm font-bold text-white mt-0.5 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-400" /> {prefill.date}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Venue / Location</span>
                    <p className="text-sm font-semibold text-zinc-300 mt-0.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-indigo-400" /> {prefill.location}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConfirmedChoice('confirmed')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                      confirmedChoice === 'confirmed'
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-white'
                        : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${confirmedChoice === 'confirmed' ? 'text-emerald-400' : 'text-zinc-500'}`} />
                    <div>
                      <p className="text-xs font-bold">Yes, Name &amp; Date Are Correct</p>
                      <p className="text-[10px] text-zinc-400">Proceed to coordinator detail questions</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmedChoice('needs_fix')}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                      confirmedChoice === 'needs_fix'
                        ? 'bg-amber-500/15 border-amber-500/40 text-white'
                        : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <AlertCircle className={`w-4 h-4 shrink-0 ${confirmedChoice === 'needs_fix' ? 'text-amber-400' : 'text-zinc-500'}`} />
                    <div>
                      <p className="text-xs font-bold">Flag a Name or Date Correction</p>
                      <p className="text-[10px] text-zinc-400">Send a quick note back to {prefill.coordinator_name}</p>
                    </div>
                  </button>
                </div>

                {confirmedChoice === 'needs_fix' && (
                  <textarea
                    value={correctionNote}
                    onChange={(e) => setCorrectionNote(e.target.value)}
                    rows={3}
                    placeholder={`Tell ${prefill.coordinator_name} what needs updating on your event name or date…`}
                    className="w-full bg-black/50 border border-amber-500/35 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                  />
                )}
              </div>
            )}

            {/* SELECT */}
            {question.type === 'select' &&
              question.options?.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setAnswer(opt.value)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center gap-3 ${
                    currentAnswer === opt.value
                      ? 'bg-indigo-500/15 border-indigo-400/50 text-white'
                      : 'bg-black/40 border-white/10 text-zinc-300 hover:border-white/20'
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      currentAnswer === opt.value ? 'text-indigo-400' : 'text-zinc-600'
                    }`}
                  />
                  <span className={`text-xs font-semibold ${opt.color || ''}`}>{opt.label}</span>
                </button>
              ))}

            {/* MULTI SELECT */}
            {question.type === 'multi' && (
              <div className="grid grid-cols-2 gap-2.5">
                {question.options?.map((opt) => {
                  const selected = ((currentAnswer as string[]) || []).includes(opt.value);
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleMulti(opt.value)}
                      className={`text-left p-3 rounded-xl border transition-all ${
                        selected
                          ? 'bg-indigo-500/15 border-indigo-400/50 text-white'
                          : 'bg-black/40 border-white/10 text-zinc-400 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {Icon && <Icon className={`w-4 h-4 ${opt.color || 'text-zinc-400'}`} />}
                        <span className="text-xs font-bold flex-1">{opt.label}</span>
                        {selected && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* RANGE */}
            {question.type === 'range' && (
              <div className="space-y-3 py-2">
                <div className="text-center">
                  <span className="text-4xl font-black text-indigo-400 tabular-nums">
                    {(currentAnswer as number) || prefill.guest_count || 150}
                  </span>
                  <span className="text-xs text-zinc-400 ml-2">{question.unit}</span>
                </div>
                <input
                  type="range"
                  min={question.min}
                  max={question.max}
                  value={(currentAnswer as number) || prefill.guest_count || 150}
                  onChange={(e) => setAnswer(parseInt(e.target.value, 10))}
                  className="w-full accent-indigo-500"
                />
                <div className="flex justify-between text-[10px] text-zinc-500 font-bold">
                  <span>{question.min}</span>
                  <span>{question.max}+</span>
                </div>
              </div>
            )}

            {/* TEXTAREA */}
            {question.type === 'textarea' && (
              <textarea
                value={(currentAnswer as string) || ''}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder={question.placeholder}
                rows={4}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white text-xs placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/50 resize-none"
              />
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            step === 0 ? 'text-zinc-700 cursor-not-allowed' : 'text-zinc-300 hover:bg-white/5 hover:text-white'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex gap-1.5">
          {QUESTIONS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => i < step && setStep(i)}
              className={`w-2 h-2 rounded-full transition-all ${
                i === step ? 'bg-indigo-500 scale-125' : i < step ? 'bg-indigo-500/40 cursor-pointer' : 'bg-zinc-700'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleNext}
          disabled={!canProceed() || submitting}
          className={`flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-black transition-all ${
            canProceed() && !submitting
              ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
              : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
          }`}
        >
          {submitting ? (
            <>Sending to Coordinator…</>
          ) : step === QUESTIONS.length - 1 ? (
            <>Send to {prefill.coordinator_name} <CheckCircle2 className="w-3.5 h-3.5" /></>
          ) : (
            <>Next <ChevronRight className="w-3.5 h-3.5" /></>
          )}
        </button>
      </div>
    </div>
  );
}
