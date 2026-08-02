'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { VENDOR_TYPES, US_METROS, type VendorType } from '@/lib/vendorCommunity';

type Step = 1 | 2 | 3;

// Step 1: Email → magic link
// Step 2: Sent confirmation screen
// (Step 3 happens in /vc/join/confirm after clicking the email link)

export default function JoinPage() {
  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setLoading(true);

    // In production: POST /api/vc/magic-link { email }
    // which sends a Supabase magic link with ?returnTo=/vc/join/confirm
    await new Promise(r => setTimeout(r, 1200)); // Simulated delay
    setLoading(false);
    setStep(2);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 sm:px-6 py-16">
      <div className="w-full max-w-lg">

        {/* Progress */}
        <div className="flex items-center gap-3 mb-10 justify-center">
          {[1, 2].map(s => (
            <div key={s} className="flex items-center gap-3">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black border transition-all ${
                step >= s ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-white/5 border-white/15 text-zinc-600'
              }`}>
                {s}
              </div>
              {s < 2 && <div className={`w-16 h-px transition-all ${step > s ? 'bg-indigo-500' : 'bg-white/10'}`} />}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">

          {/* ── Step 1: Enter Email ─────────────────────────────────── */}
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
              className="space-y-8">

              <div className="text-center space-y-3">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 mb-2">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-7 h-7 text-indigo-400">
                    <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h1 className="text-3xl font-black text-white">Join as a Vendor</h1>
                <p className="text-zinc-400 leading-relaxed max-w-sm mx-auto">
                  Enter your business email. We&apos;ll send you a secure link to create your professional profile — no password needed.
                </p>
              </div>

              <form onSubmit={handleSendMagicLink} className="space-y-4">
                <div>
                  <label className="text-xs font-black text-zinc-500 uppercase tracking-widest">Business Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => { setEmail(e.target.value); setError(''); }}
                    placeholder="you@yourbusiness.com"
                    className="w-full mt-2 bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-base text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 transition-colors"
                    required
                  />
                  {error && <p className="text-red-400 text-xs mt-2 font-medium">{error}</p>}
                </div>

                <button
                  type="submit" disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white rounded-xl text-base font-bold transition-all shadow-lg shadow-indigo-500/20"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Sending link…
                    </>
                  ) : 'Send Magic Link'}
                </button>
              </form>

              <div className="text-center space-y-3">
                <div className="flex items-center gap-6 text-xs text-zinc-600">
                  <div className="flex items-center gap-1.5">
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-emerald-500">
                      <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Free to join
                  </div>
                  <div className="flex items-center gap-1.5">
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-emerald-500">
                      <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    No password required
                  </div>
                  <div className="flex items-center gap-1.5">
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-emerald-500">
                      <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Reviewed within 48h
                  </div>
                </div>
                <p className="text-xs text-zinc-600">
                  Already have a profile?{' '}
                  <a href="https://upque.app/login" className="text-indigo-400 hover:text-indigo-300 transition-colors font-medium">Sign in here</a>
                </p>
              </div>
            </motion.div>
          )}

          {/* ── Step 2: Check Your Email ────────────────────────────── */}
          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
              className="text-center space-y-6">

              <div className="relative inline-flex items-center justify-center">
                <div className="w-20 h-20 rounded-3xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-10 h-10 text-emerald-400">
                    <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-white">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="text-3xl font-black text-white">Check your inbox</h2>
                <p className="text-zinc-400 leading-relaxed max-w-sm mx-auto">
                  We sent a secure link to <span className="text-white font-bold">{email}</span>.
                  Click the link in that email to continue building your profile.
                </p>
              </div>

              <div className="p-5 bg-white/[0.03] border border-white/8 rounded-2xl text-left space-y-3 max-w-sm mx-auto">
                <p className="text-xs font-black text-zinc-500 uppercase tracking-widest">What happens next</p>
                {[
                  'Click the link in your email',
                  'Fill out your professional profile',
                  'Submit for admin review',
                  'Go live on vc.upque.app within 48 hours',
                ].map((step, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-[10px] font-black text-indigo-400 shrink-0">
                      {i + 1}
                    </div>
                    <span className="text-sm text-zinc-400">{step}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-col items-center gap-3 pt-2">
                <button
                  onClick={() => setStep(1)}
                  className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  Wrong email? Try again
                </button>
                <p className="text-xs text-zinc-600">Link expires in 24 hours. Check your spam folder if you don&apos;t see it.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
