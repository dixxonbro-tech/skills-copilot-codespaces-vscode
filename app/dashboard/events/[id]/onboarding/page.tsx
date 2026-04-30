'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState, use } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Calendar, Users, MapPin, Music, Camera, ChevronRight, ChevronLeft, CheckCircle2, Palette, Clock, DollarSign, Utensils, Star } from 'lucide-react';
import { useRouter } from 'next/navigation';

// ── Types ─────────────────────────────────────────────────────────────────────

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
  type: 'select' | 'multi' | 'text' | 'textarea' | 'date' | 'range' | 'grid';
  icon: React.ElementType;
  options?: QuestionOption[];
  placeholder?: string;
  min?: number;
  max?: number;
  unit?: string;
}

// ── Questionnaire Data ────────────────────────────────────────────────────────

const QUESTIONS: Question[] = [
  {
    id: 'event_type',
    title: 'What type of event are you planning?',
    subtitle: 'This helps us tailor your portal experience.',
    type: 'select',
    icon: Heart,
    options: [
      { label: 'Wedding', value: 'wedding', color: 'text-rose-400' },
      { label: 'Corporate Event', value: 'corporate', color: 'text-blue-400' },
      { label: 'Birthday / Celebration', value: 'birthday', color: 'text-amber-400' },
      { label: 'Concert / Festival', value: 'concert', color: 'text-purple-400' },
      { label: 'Fundraiser / Gala', value: 'gala', color: 'text-emerald-400' },
      { label: 'Other', value: 'other', color: 'text-zinc-400' },
    ],
  },
  {
    id: 'event_date',
    title: 'When is your event?',
    subtitle: "Even an approximate date helps us plan the timeline.",
    type: 'date',
    icon: Calendar,
    placeholder: 'Select a date',
  },
  {
    id: 'guest_count',
    title: 'How many guests are you expecting?',
    subtitle: 'This affects venue, catering, and seating recommendations.',
    type: 'range',
    icon: Users,
    min: 10,
    max: 500,
    unit: 'guests',
  },
  {
    id: 'venue_status',
    title: 'Have you chosen a venue?',
    subtitle: "Let us know where you are in the venue search.",
    type: 'select',
    icon: MapPin,
    options: [
      { label: 'Yes, it\'s booked!', value: 'booked', color: 'text-emerald-400' },
      { label: 'Narrowed down options', value: 'narrowed', color: 'text-amber-400' },
      { label: 'Still searching', value: 'searching', color: 'text-blue-400' },
      { label: 'Need help finding one', value: 'help', color: 'text-purple-400' },
    ],
  },
  {
    id: 'vibe',
    title: 'What vibe are you going for?',
    subtitle: 'Pick all that resonate with your vision.',
    type: 'multi',
    icon: Palette,
    options: [
      { label: 'Elegant & Classic', value: 'elegant' },
      { label: 'Rustic & Natural', value: 'rustic' },
      { label: 'Modern & Minimalist', value: 'modern' },
      { label: 'Bohemian & Free', value: 'boho' },
      { label: 'Glamorous & Bold', value: 'glam' },
      { label: 'Intimate & Cozy', value: 'intimate' },
      { label: 'Festival & Fun', value: 'festival' },
      { label: 'Cultural / Traditional', value: 'cultural' },
    ],
  },
  {
    id: 'priorities',
    title: 'What matters most to you?',
    subtitle: 'Select your top 3 priorities so we can focus on what counts.',
    type: 'multi',
    icon: Star,
    options: [
      { label: 'Photography & Video', value: 'photo', icon: Camera, color: 'text-rose-400' },
      { label: 'Music & Entertainment', value: 'music', icon: Music, color: 'text-indigo-400' },
      { label: 'Food & Catering', value: 'food', icon: Utensils, color: 'text-emerald-400' },
      { label: 'Décor & Florals', value: 'decor', icon: Palette, color: 'text-purple-400' },
      { label: 'Timeline & Flow', value: 'timeline', icon: Clock, color: 'text-blue-400' },
      { label: 'Budget Management', value: 'budget', icon: DollarSign, color: 'text-amber-400' },
    ],
  },
  {
    id: 'special_notes',
    title: 'Anything else we should know?',
    subtitle: 'Cultural traditions, allergies, accessibility needs, surprise elements — tell us everything.',
    type: 'textarea',
    icon: LogoIcon,
    placeholder: 'Share any special requests, ideas, or must-haves for your perfect event…',
  },
];

// ── Component ─────────────────────────────────────────────────────────────────

export default function ClientOnboardingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: eventId } = use(params);
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[] | number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  const question = QUESTIONS[step];
  const progress = ((step + 1) / QUESTIONS.length) * 100;

  const setAnswer = (val: string | string[] | number) => {
    setAnswers(prev => ({ ...prev, [question.id]: val }));
  };

  const currentAnswer = answers[question.id];

  const toggleMulti = (val: string) => {
    const current = (currentAnswer as string[]) || [];
    if (current.includes(val)) {
      setAnswer(current.filter(v => v !== val));
    } else {
      setAnswer([...current, val]);
    }
  };

  const canProceed = () => {
    if (question.type === 'text' || question.type === 'textarea') return true; // optional
    if (question.type === 'date') return !!currentAnswer;
    if (question.type === 'range') return true; // has default
    if (question.type === 'multi') return ((currentAnswer as string[]) || []).length > 0;
    return !!currentAnswer;
  };

  const handleNext = () => {
    if (step < QUESTIONS.length - 1) {
      setStep(s => s + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    // Simulate API call
    await new Promise(r => setTimeout(r, 2000));
    setSubmitting(false);
    setCompleted(true);
    setTimeout(() => {
      router.push(`/dashboard/events/${eventId}/portal`);
    }, 3000);
  };

  if (completed) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-6 max-w-md"
        >
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="w-20 h-20 mx-auto bg-gradient-to-br from-emerald-500 to-teal-400 rounded-full flex items-center justify-center shadow-2xl shadow-emerald-500/30"
          >
            <CheckCircle2 className="w-10 h-10 text-white" />
          </motion.div>
          <div>
            <h2 className="text-3xl font-black text-white">You&apos;re All Set! 🎉</h2>
            <p className="text-zinc-400 mt-2 leading-relaxed">
              Your coordinator has been notified with your preferences. 
              We&apos;re preparing your personalized event portal now…
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 text-indigo-400">
            <LogoIcon className="w-4 h-4 animate-spin" />
            <span className="text-sm font-bold">Redirecting to your portal…</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <LogoIcon className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-black text-white tracking-tight">Zyntune</span>
          <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full ml-1">
            Client Onboarding
          </span>
        </div>
        <p className="text-xs text-zinc-500">
          Welcome! Let&apos;s personalize your event experience. This takes about 2 minutes.
        </p>
      </div>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
            Question {step + 1} of {QUESTIONS.length}
          </span>
          <span className="text-[10px] font-bold text-indigo-400 tabular-nums">
            {Math.round(progress)}%
          </span>
        </div>
        <div className="h-1.5 bg-black/40 rounded-full overflow-hidden border border-white/5">
          <motion.div
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
          />
        </div>
      </div>

      {/* Question Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.3 }}
          className="p-8 border border-white/10 rounded-3xl bg-white/[0.02] backdrop-blur-sm relative overflow-hidden"
        >
          {/* Decorative glow */}
          <div className="absolute -top-20 -right-20 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10">
            {/* Question Icon + Title */}
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <question.icon className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <h2 className="text-xl font-black text-white">{question.title}</h2>
                <p className="text-sm text-zinc-500 mt-1">{question.subtitle}</p>
              </div>
            </div>

            {/* Answer Area */}
            <div className="space-y-3">
              {/* SELECT */}
              {question.type === 'select' && question.options?.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setAnswer(opt.value)}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-center gap-3 ${
                    currentAnswer === opt.value
                      ? 'bg-indigo-500/10 border-indigo-500/30 shadow-lg shadow-indigo-500/10'
                      : 'bg-black/20 border-white/10 hover:border-white/20 hover:bg-white/5'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                    currentAnswer === opt.value ? 'border-indigo-500 bg-indigo-500' : 'border-zinc-600'
                  }`}>
                    {currentAnswer === opt.value && <CheckCircle2 className="w-3 h-3 text-white" />}
                  </div>
                  <span className={`text-sm font-semibold ${
                    currentAnswer === opt.value ? 'text-white' : 'text-zinc-300'
                  } ${opt.color || ''}`}>
                    {opt.label}
                  </span>
                </button>
              ))}

              {/* MULTI SELECT */}
              {question.type === 'multi' && (
                <div className="grid grid-cols-2 gap-3">
                  {question.options?.map(opt => {
                    const selected = ((currentAnswer as string[]) || []).includes(opt.value);
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => toggleMulti(opt.value)}
                        className={`text-left p-4 rounded-xl border transition-all ${
                          selected
                            ? 'bg-indigo-500/10 border-indigo-500/30'
                            : 'bg-black/20 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {Icon && <Icon className={`w-4 h-4 ${opt.color || 'text-zinc-400'}`} />}
                          <span className={`text-xs font-bold ${selected ? 'text-white' : 'text-zinc-400'}`}>
                            {opt.label}
                          </span>
                          {selected && <CheckCircle2 className="w-3 h-3 text-indigo-400 ml-auto" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* DATE */}
              {question.type === 'date' && (
                <input
                  type="date"
                  value={(currentAnswer as string) || ''}
                  onChange={e => setAnswer(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-4 text-white text-sm focus:outline-none focus:border-indigo-500/50 [color-scheme:dark]"
                />
              )}

              {/* RANGE */}
              {question.type === 'range' && (
                <div className="space-y-4">
                  <div className="text-center">
                    <span className="text-4xl font-black text-indigo-400 tabular-nums">
                      {(currentAnswer as number) || question.min || 50}
                    </span>
                    <span className="text-sm text-zinc-500 ml-2">{question.unit}</span>
                  </div>
                  <input
                    type="range"
                    min={question.min}
                    max={question.max}
                    value={(currentAnswer as number) || question.min || 50}
                    onChange={e => setAnswer(parseInt(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                  <div className="flex justify-between text-[10px] text-zinc-600 font-bold">
                    <span>{question.min}</span>
                    <span>{question.max}+</span>
                  </div>
                </div>
              )}

              {/* TEXT */}
              {question.type === 'text' && (
                <input
                  type="text"
                  value={(currentAnswer as string) || ''}
                  onChange={e => setAnswer(e.target.value)}
                  placeholder={question.placeholder}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-4 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
                />
              )}

              {/* TEXTAREA */}
              {question.type === 'textarea' && (
                <textarea
                  value={(currentAnswer as string) || ''}
                  onChange={e => setAnswer(e.target.value)}
                  placeholder={question.placeholder}
                  rows={4}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-4 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 resize-none"
                />
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-6">
        <button
          onClick={() => setStep(s => Math.max(0, s - 1))}
          disabled={step === 0}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
            step === 0
              ? 'text-zinc-700 cursor-not-allowed'
              : 'text-zinc-300 hover:bg-white/5 hover:text-white'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex gap-1.5">
          {QUESTIONS.map((_, i) => (
            <button
              key={i}
              onClick={() => i < step && setStep(i)}
              className={`w-2 h-2 rounded-full transition-all ${
                i === step ? 'bg-indigo-500 scale-125' :
                i < step ? 'bg-indigo-500/40 cursor-pointer' : 'bg-zinc-700'
              }`}
            />
          ))}
        </div>

        <button
          onClick={handleNext}
          disabled={!canProceed() || submitting}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all ${
            canProceed() && !submitting
              ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
              : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
          }`}
        >
          {submitting ? (
            <>
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                <LogoIcon className="w-4 h-4" />
              </motion.div>
              Submitting…
            </>
          ) : step === QUESTIONS.length - 1 ? (
            <>
              Complete
              <CheckCircle2 className="w-4 h-4" />
            </>
          ) : (
            <>
              Next
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>

      {/* Skip option */}
      {(question.type === 'textarea' || question.type === 'text') && (
        <div className="text-center mt-4">
          <button
            onClick={handleNext}
            className="text-[10px] text-zinc-600 hover:text-zinc-400 font-bold uppercase tracking-widest transition-colors"
          >
            Skip this question →
          </button>
        </div>
      )}
    </div>
  );
}
