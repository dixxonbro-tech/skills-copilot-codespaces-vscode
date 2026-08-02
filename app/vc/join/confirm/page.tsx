'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { VENDOR_TYPES, US_METROS, type VendorType } from '@/lib/vendorCommunity';

type Step = 1 | 2 | 3 | 4 | 'submitted';

interface FormData {
  // Step 1 — Basic Info
  businessName: string;
  contactName: string;
  specialty: VendorType | '';
  bio: string;
  location: string;
  contactEmail: string;
  phone: string;
  website: string;
  instagram: string;
  // Step 2 — Service Areas
  serviceAreas: string[];
  // Step 3 — Services Offered
  services: string[];
  customService: string;
  // Step 4 — Portfolio
  galleryLinks: string[];
}

const INITIAL: FormData = {
  businessName: '', contactName: '', specialty: '', bio: '', location: '',
  contactEmail: '', phone: '', website: '', instagram: '',
  serviceAreas: [], services: [], customService: '', galleryLinks: ['', '', ''],
};

const STEP_LABELS = ['Basic Info', 'Service Areas', 'Services', 'Portfolio'];

// Common service suggestions by type
const SERVICE_SUGGESTIONS: Partial<Record<VendorType, string[]>> = {
  'Photography & Videography': ['Wedding Photography', 'Engagement Sessions', 'Bridal Portraits', 'Videography', 'Same-Day Edits', 'Online Gallery', 'RAW Files', 'Drone Coverage'],
  'DJ & Music': ['Wedding DJ', 'Corporate Events', 'MC Services', 'Custom Playlists', 'Sound System', 'Intelligent Lighting', 'Uplighting', 'Open Format'],
  'Catering & Bar': ['Plated Dinner', 'Buffet', 'Cocktail Hour', 'Full Bar Service', 'Craft Cocktails', 'Dietary-Inclusive Menus', 'On-Site Chef', 'Dessert Table'],
  'Florals & Décor': ['Bridal Bouquets', 'Ceremony Arch', 'Centerpieces', 'Floral Installations', 'Boutonnières', 'Venue Transformation', 'Same-Day Setup'],
  'AV & Lighting': ['Main Stage Production', 'LED Walls', 'Intelligent Lighting', 'Live Streaming', 'IMAG', 'Corporate AV', 'Broadcast'],
  'Venue': ['Outdoor Ceremony', 'Indoor Reception', 'Bridal Suite', 'On-Site Catering', 'Parking', 'Overnight Accommodation'],
};

export default function VendorConfirmPage() {
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormData>(INITIAL);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof FormData, value: string | string[]) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const toggleArea = (area: string) => {
    setForm(prev => ({
      ...prev,
      serviceAreas: prev.serviceAreas.includes(area)
        ? prev.serviceAreas.filter(a => a !== area)
        : [...prev.serviceAreas, area],
    }));
  };

  const toggleService = (svc: string) => {
    setForm(prev => ({
      ...prev,
      services: prev.services.includes(svc)
        ? prev.services.filter(s => s !== svc)
        : [...prev.services, svc],
    }));
  };

  const addCustomService = () => {
    if (form.customService.trim() && !form.services.includes(form.customService.trim())) {
      setForm(prev => ({
        ...prev,
        services: [...prev.services, prev.customService.trim()],
        customService: '',
      }));
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    // In production: POST /api/vc/profiles { ...form, status: 'pending' }
    await new Promise(r => setTimeout(r, 1500));
    setSubmitting(false);
    setStep('submitted');
  };

  const suggestions = form.specialty ? (SERVICE_SUGGESTIONS[form.specialty as VendorType] ?? []) : [];

  const canProceed = () => {
    if (step === 1) return form.businessName && form.contactName && form.specialty && form.bio.length >= 50 && form.contactEmail;
    if (step === 2) return form.serviceAreas.length > 0;
    if (step === 3) return form.services.length > 0;
    return true;
  };

  if (step === 'submitted') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-16">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center space-y-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-emerald-500/15 border border-emerald-500/25">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-10 h-10 text-emerald-400">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <h2 className="text-3xl font-black text-white">Profile submitted!</h2>
            <p className="text-zinc-400 mt-3 leading-relaxed">
              <span className="text-white font-bold">{form.businessName}</span> has been submitted for review.
              You&apos;ll hear back within <span className="text-indigo-300 font-bold">48 hours</span> at {form.contactEmail}.
            </p>
          </div>
          <div className="p-5 bg-white/[0.03] border border-white/8 rounded-2xl text-left space-y-3">
            <p className="text-xs font-black text-zinc-500 uppercase tracking-widest">What happens next</p>
            {[
              'Our team reviews your profile for quality and completeness',
              'You receive an approval or feedback email',
              'Your profile goes live on vc.upque.app',
              'Planners start discovering your business!',
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-[10px] font-black text-indigo-400 shrink-0">{i + 1}</div>
                <span className="text-sm text-zinc-400">{s}</span>
              </div>
            ))}
          </div>
          <a href="https://vc.upque.app"
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm transition-all">
            Browse the Directory
          </a>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-8">

      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-black text-white">Create Your Profile</h1>
        <p className="text-zinc-500 mt-2">Complete your professional vendor profile for vc.upque.app</p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-0">
        {STEP_LABELS.map((label, i) => {
          const s = (i + 1) as 1 | 2 | 3 | 4;
          const isActive = step === s;
          const isDone = typeof step === 'number' && step > s;
          return (
            <div key={label} className="flex items-center">
              <div className={`flex flex-col items-center gap-1 px-2 sm:px-3 transition-all ${isActive ? 'opacity-100' : isDone ? 'opacity-60' : 'opacity-30'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black border-2 transition-all ${
                  isDone ? 'bg-emerald-500 border-emerald-400 text-white'
                  : isActive ? 'bg-indigo-600 border-indigo-400 text-white'
                  : 'bg-white/5 border-white/15 text-zinc-600'
                }`}>
                  {isDone ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : s}
                </div>
                <span className={`text-[10px] font-bold hidden sm:block ${isActive ? 'text-indigo-300' : 'text-zinc-600'}`}>{label}</span>
              </div>
              {i < STEP_LABELS.length - 1 && (
                <div className={`w-8 sm:w-16 h-px transition-all ${isDone ? 'bg-emerald-500' : 'bg-white/10'}`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Form Card */}
      <div className="p-8 bg-white/[0.03] border border-white/10 rounded-3xl">
        <AnimatePresence mode="wait">

          {/* ── Step 1: Basic Info ─────────────────────────────────── */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="space-y-5">
              <h2 className="text-lg font-black text-white">Basic Information</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Business Name *</label>
                  <input type="text" value={form.businessName} onChange={e => update('businessName', e.target.value)}
                    placeholder="Your Business Name" className="field" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Your Full Name *</label>
                  <input type="text" value={form.contactName} onChange={e => update('contactName', e.target.value)}
                    placeholder="Your Name" className="field" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Specialty / Category *</label>
                <select value={form.specialty} onChange={e => update('specialty', e.target.value)} className="field">
                  <option value="" className="bg-zinc-900">Select your specialty…</option>
                  {VENDOR_TYPES.map(t => <option key={t} value={t} className="bg-zinc-900">{t}</option>)}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                  Bio * <span className="text-zinc-600 normal-case font-normal">({form.bio.length}/500, min 50)</span>
                </label>
                <textarea value={form.bio} onChange={e => update('bio', e.target.value)}
                  rows={5} maxLength={500}
                  placeholder="Tell planners about your business, experience, and what makes you stand out. Be specific and authentic."
                  className="field resize-none" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Business Email *</label>
                  <input type="email" value={form.contactEmail} onChange={e => update('contactEmail', e.target.value)}
                    placeholder="you@business.com" className="field" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Phone (optional)</label>
                  <input type="tel" value={form.phone} onChange={e => update('phone', e.target.value)}
                    placeholder="+1 (555) 000-0000" className="field" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Primary City & State *</label>
                <input type="text" value={form.location} onChange={e => update('location', e.target.value)}
                  placeholder="Los Angeles, CA" className="field" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Website (optional)</label>
                  <input type="url" value={form.website} onChange={e => update('website', e.target.value)}
                    placeholder="https://yourbusiness.com" className="field" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Instagram (optional)</label>
                  <input type="text" value={form.instagram} onChange={e => update('instagram', e.target.value)}
                    placeholder="@yourhandle" className="field" />
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Step 2: Service Areas ──────────────────────────────── */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="space-y-5">
              <div>
                <h2 className="text-lg font-black text-white">Service Areas</h2>
                <p className="text-zinc-500 text-sm mt-1">
                  Select all markets where you&apos;re available. Planners will find you based on these.
                  <span className="text-indigo-400 font-bold"> {form.serviceAreas.length} selected</span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2 max-h-96 overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
                {US_METROS.map(metro => {
                  const selected = form.serviceAreas.includes(metro);
                  return (
                    <button key={metro} type="button" onClick={() => toggleArea(metro)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        selected
                          ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
                          : 'bg-white/5 border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
                      }`}>
                      {selected && '✓ '}{metro}
                    </button>
                  );
                })}
              </div>

              {form.serviceAreas.length === 0 && (
                <p className="text-amber-400 text-xs font-bold">Please select at least one service area to continue.</p>
              )}
            </motion.div>
          )}

          {/* ── Step 3: Services Offered ───────────────────────────── */}
          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="space-y-5">
              <div>
                <h2 className="text-lg font-black text-white">Services Offered</h2>
                <p className="text-zinc-500 text-sm mt-1">Select what you offer.
                  <span className="text-indigo-400 font-bold"> {form.services.length} selected</span>
                </p>
              </div>

              {suggestions.length > 0 && (
                <div>
                  <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">Suggested for {form.specialty}</p>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map(svc => {
                      const selected = form.services.includes(svc);
                      return (
                        <button key={svc} type="button" onClick={() => toggleService(svc)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                            selected
                              ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
                              : 'bg-white/5 border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
                          }`}>
                          {selected && '✓ '}{svc}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-2">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">Add Custom Service</p>
                <div className="flex gap-2">
                  <input
                    type="text" value={form.customService} onChange={e => update('customService', e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCustomService())}
                    placeholder="E.g. Drone Coverage" className="field flex-1" />
                  <button type="button" onClick={addCustomService}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shrink-0">
                    Add
                  </button>
                </div>
              </div>

              {form.services.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {form.services.map(svc => (
                    <span key={svc} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold rounded-xl">
                      {svc}
                      <button onClick={() => toggleService(svc)} className="text-indigo-500 hover:text-indigo-300 text-sm leading-none">×</button>
                    </span>
                  ))}
                </div>
              )}

              {form.services.length === 0 && (
                <p className="text-amber-400 text-xs font-bold">Please add at least one service to continue.</p>
              )}
            </motion.div>
          )}

          {/* ── Step 4: Portfolio ──────────────────────────────────── */}
          {step === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="space-y-5">
              <div>
                <h2 className="text-lg font-black text-white">Portfolio Links</h2>
                <p className="text-zinc-500 text-sm mt-1">Add up to 6 public image URLs to showcase your work (optional but highly recommended).</p>
              </div>

              <div className="space-y-3">
                {[0, 1, 2, 3, 4, 5].map(i => (
                  <div key={i}>
                    <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Image {i + 1}</label>
                    <input
                      type="url"
                      value={form.galleryLinks[i] || ''}
                      onChange={e => {
                        const updated = [...form.galleryLinks];
                        while (updated.length <= i) updated.push('');
                        updated[i] = e.target.value;
                        update('galleryLinks', updated);
                      }}
                      placeholder="https://example.com/image.jpg"
                      className="field mt-1"
                    />
                  </div>
                ))}
              </div>

              {/* Preview */}
              <div className="p-5 bg-white/[0.03] border border-white/8 rounded-2xl space-y-3">
                <p className="text-xs font-black text-zinc-500 uppercase tracking-widest">Profile Summary</p>
                <div className="space-y-1 text-sm">
                  <p><span className="text-zinc-500">Business:</span> <span className="text-white font-bold">{form.businessName}</span></p>
                  <p><span className="text-zinc-500">Specialty:</span> <span className="text-white">{form.specialty}</span></p>
                  <p><span className="text-zinc-500">Location:</span> <span className="text-white">{form.location}</span></p>
                  <p><span className="text-zinc-500">Areas:</span> <span className="text-white">{form.serviceAreas.length} selected</span></p>
                  <p><span className="text-zinc-500">Services:</span> <span className="text-white">{form.services.length} listed</span></p>
                </div>
              </div>

              <p className="text-xs text-zinc-600">
                By submitting, you agree that your profile will be reviewed by the upQue team before going live.
                We may contact you at {form.contactEmail} if we need additional information.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => typeof step === 'number' && step > 1 && setStep((step - 1) as Step)}
          disabled={step === 1}
          className="flex items-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 disabled:opacity-30 text-zinc-300 rounded-xl text-sm font-bold transition-all border border-white/10"
        >
          ← Back
        </button>

        {step < 4 ? (
          <button
            onClick={() => typeof step === 'number' && setStep((step + 1) as Step)}
            disabled={!canProceed()}
            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
          >
            Continue →
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-500/20"
          >
            {submitting ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Submitting…
              </>
            ) : '✓ Submit for Review'}
          </button>
        )}
      </div>

      <style jsx global>{`
        .field {
          width: 100%;
          margin-top: 0.375rem;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 0.75rem;
          padding: 0.625rem 1rem;
          font-size: 0.875rem;
          color: #e4e4e7;
          outline: none;
          transition: border-color 0.15s;
          display: block;
        }
        .field::placeholder { color: #52525b; }
        .field:focus { border-color: rgba(99,102,241,0.5); }
        option { background: #18181b; }
      `}</style>
    </div>
  );
}
