'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Sparkles, Loader2, X, Mail, Lock, User, Phone, Briefcase, Package } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface PricingTiersProps {
  onSelect?: (tier: string) => void;
}

const tiers = [
  {
    name: 'Starter',
    price: '$49',
    description: 'Perfect for independent planners just getting started.',
    features: [
      'Up to 5 events per month',
      'Basic document templates',
      'Vendor directory',
      'Zynn Chat support',
    ],
  },
  {
    name: 'Professional',
    price: '$149',
    popular: true,
    description: 'For growing agencies needing collaboration and financials.',
    features: [
      'Unlimited events',
      'Advanced document templates with e-signatures',
      'Full financial dashboard',
      'Client side portal',
      'Zynn Task Generation Engine',
    ],
  },
  {
    name: 'Enterprise',
    price: '$399',
    description: 'For large event companies with multiple teams and complex needs.',
    features: [
      'Everything in Professional',
      'Deep analytics & ROI tracking',
      'Custom Zynn training',
      'White-labeled client portal',
      'Dedicated account manager',
    ],
  },
];

export default function PricingTiers({ onSelect }: PricingTiersProps) {
  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [selectedTierForSignup, setSelectedTierForSignup] = useState<string | null>(null);
  const router = useRouter();

  // Signup form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [industry, setIndustry] = useState('Wedding & Events');
  const [packages, setPackages] = useState('1-5');
  const [signupError, setSignupError] = useState('');

  const handleSelectClick = (tierName: string) => {
    if (onSelect) {
      onSelect(tierName);
      return;
    }
    // Instead of going straight to checkout, open the signup modal
    setSelectedTierForSignup(tierName);
  };

  const handleSignupAndCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTierForSignup) return;
    
    setLoadingTier(selectedTierForSignup);
    setSignupError('');

    try {
      // 1. Create Supabase User
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone: phone,
            agency_name: agencyName,
            industry_type: industry,
            service_packages: packages,
            role: 'agency_owner',
          }
        }
      });

      if (authError) {
        throw new Error(authError.message);
      }

      const userId = authData.user?.id;

      // 2. Create Stripe Checkout Session
      const response = await fetch('/api/checkout_sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          tier: selectedTierForSignup,
          userId: userId,
          email: email
        }),
      });

      const data = await response.json();

      if (data.url) {
        window.location.href = data.url; // Redirect to Stripe Checkout
      } else {
        throw new Error(data.error || 'Failed to create checkout session');
      }
    } catch (error: any) {
      console.error('Error:', error);
      setSignupError(error.message);
      setLoadingTier(null);
    }
  };

  return (
    <>
      <div className="w-full max-w-6xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <motion.h2 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-extrabold text-white tracking-tight"
          >
            Choose your Zyntune Plan
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-4 text-xl text-zinc-400"
          >
            Unlock the full power of Zynn for your event company.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {tiers.map((tier, index) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.15 + 0.3 }}
              className={`relative rounded-3xl border p-8 flex flex-col ${
                tier.popular 
                  ? 'bg-indigo-950/20 border-indigo-500 shadow-2xl shadow-indigo-500/10 scale-105 z-10' 
                  : 'bg-black/40 border-white/10 backdrop-blur-sm'
              }`}
            >
              {tier.popular && (
                <div className="absolute -top-4 left-0 right-0 flex justify-center">
                  <span className="bg-indigo-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Most Popular
                  </span>
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-2xl font-semibold text-white">{tier.name}</h3>
                <p className="text-zinc-400 mt-2 text-sm">{tier.description}</p>
              </div>

              <div className="mb-8 flex items-baseline text-white">
                <span className="text-5xl font-extrabold tracking-tight">{tier.price}</span>
                <span className="text-zinc-400 ml-1 font-medium">/mo</span>
              </div>

              <ul className="flex-1 space-y-4 mb-8">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start">
                    <Check className={`w-5 h-5 shrink-0 mr-3 ${tier.popular ? 'text-indigo-400' : 'text-zinc-500'}`} />
                    <span className="text-zinc-300 text-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSelectClick(tier.name)}
                disabled={loadingTier !== null}
                className={`w-full py-4 rounded-xl font-semibold transition-all flex justify-center items-center ${
                  tier.popular
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                } disabled:opacity-70 disabled:cursor-not-allowed`}
              >
                {loadingTier === tier.name && !selectedTierForSignup ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  `Select ${tier.name}`
                )}
              </button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Signup Modal before Stripe Checkout */}
      <AnimatePresence>
        {selectedTierForSignup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#121212] border border-white/10 p-8 rounded-2xl w-full max-w-md relative shadow-2xl"
            >
              <button 
                onClick={() => {
                  setSelectedTierForSignup(null);
                  setSignupError('');
                }}
                className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-white tracking-tight">Create Account</h3>
                <p className="text-zinc-400 text-sm mt-2">Create your Zyntune account to proceed to checkout for the <span className="text-indigo-400 font-semibold">{selectedTierForSignup}</span> tier.</p>
              </div>

              <form onSubmit={handleSignupAndCheckout} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-400 ml-1">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input 
                      type="text" 
                      required
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                      placeholder="Jane Doe"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-400 ml-1">Work Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input 
                      type="email" 
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                      placeholder="jane@agency.com"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-400 ml-1">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input 
                      type="password" 
                      required
                      minLength={6}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-400 ml-1">Phone Number</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input 
                        type="tel" 
                        required
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                        placeholder="(555) 123-4567"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-400 ml-1">Agency Name</label>
                    <div className="relative">
                      <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input 
                        type="text" 
                        required
                        value={agencyName}
                        onChange={e => setAgencyName(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                        placeholder="Elite Events Co."
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-zinc-400 ml-1">Industry Type</label>
                    <div className="relative">
                      <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <select 
                        value={industry}
                        onChange={e => setIndustry(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all appearance-none"
                      >
                        <option value="Wedding & Events">Wedding & Events</option>
                        <option value="Corporate Production">Corporate Production</option>
                        <option value="Entertainment Agency">Entertainment Agency</option>
                        <option value="Freelance Coordinator">Freelance Coordinator</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-400 ml-1">Service Packages Provided</label>
                  <div className="relative">
                    <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <select 
                      value={packages}
                      onChange={e => setPackages(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all appearance-none"
                    >
                      <option value="1-5">1-5 Packages</option>
                      <option value="6-15">6-15 Packages</option>
                      <option value="16+">16+ Packages</option>
                      <option value="Custom Event Builds">Custom Event Builds</option>
                    </select>
                  </div>
                </div>

                {signupError && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400 text-center">
                    {signupError}
                  </div>
                )}

                <button 
                  type="submit"
                  disabled={loadingTier !== null}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold transition-all mt-4 flex items-center justify-center gap-2"
                >
                  {loadingTier !== null ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
                  ) : (
                    'Continue to Payment'
                  )}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

