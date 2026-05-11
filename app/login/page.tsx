'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, Mail, Lock, Eye, EyeOff, Loader2,
  Briefcase, CalendarHeart, ShieldCheck,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

type PortalMode = 'planner' | 'client';

// Planner roles that use the /dashboard route
const PLANNER_ROLES = ['Mastermind', 'Coordinator', 'DJ', 'Vendor', 'EventStaff'];

export default function LoginPage() {
  const router = useRouter();

  // ── Portal selector state ──────────────────────────────────────────
  const [portal, setPortal] = useState<PortalMode | null>(null);

  // ── Form state ────────────────────────────────────────────────────
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  // ── Auth ──────────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portal) return;
    setLoading(true);
    setError(null);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setError(authError.message);
        setLoading(false);
        return;
      }

      // Fetch the user's profile to determine their role
      const userId = data.user?.id;
      if (!userId) {
        setError('Authentication failed. Please try again.');
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

      const userRole: string = profile?.role ?? '';

      if (portal === 'planner') {
        // Security: make sure the logged-in user actually has a planner role
        if (userRole && !PLANNER_ROLES.includes(userRole)) {
          setError('This account is not authorized for the Planners portal. Please use the Client Events login.');
          await supabase.auth.signOut();
          setLoading(false);
          return;
        }
        router.push('/dashboard');
      } else {
        // Client portal: only allow Client role
        if (userRole && PLANNER_ROLES.includes(userRole)) {
          setError('Staff accounts should use the Planners login above.');
          await supabase.auth.signOut();
          setLoading(false);
          return;
        }
        router.push('/dashboard/client-portal');
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError('Enter your email address above, then click Forgot password.');
      return;
    }
    setResetLoading(true);
    setError(null);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (resetErr) {
        setError(resetErr.message);
      } else {
        setResetSent(true);
      }
    } catch {
      setError('Unable to send reset email. Please try again.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    const redirectPath = portal === 'client' ? '/dashboard/client-portal' : '/dashboard';
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}${redirectPath}` },
      });
      if (authError) {
        setError(authError.message);
        setLoading(false);
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
      setLoading(false);
    }
  };

  // ── Portal card config ────────────────────────────────────────────
  const portals: {
    id: PortalMode;
    label: string;
    sublabel: string;
    icon: React.ReactNode;
    roles: string;
    gradient: string;
    border: string;
    glow: string;
    activeBg: string;
    iconBg: string;
    badge: string;
  }[] = [
    {
      id: 'planner',
      label: 'Planners',
      sublabel: 'Team & Agency Access',
      icon: <Briefcase className="w-6 h-6" />,
      roles: 'Mastermind · Coordinator · Event Staff · Vendor · DJ',
      gradient: 'from-violet-600 to-indigo-600',
      border: 'border-violet-500/40',
      glow: 'shadow-violet-500/20',
      activeBg: 'bg-violet-500/10',
      iconBg: 'bg-violet-500/20 text-violet-300',
      badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    },
    {
      id: 'client',
      label: 'Client Events',
      sublabel: 'Your Event Portal',
      icon: <CalendarHeart className="w-6 h-6" />,
      roles: 'Event Guests & Clients only',
      gradient: 'from-rose-500 to-pink-600',
      border: 'border-rose-500/40',
      glow: 'shadow-rose-500/20',
      activeBg: 'bg-rose-500/10',
      iconBg: 'bg-rose-500/20 text-rose-300',
      badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    },
  ];

  const activePortal = portals.find((p) => p.id === portal);

  return (
    <div className="min-h-screen bg-[#09090b] flex flex-col relative overflow-hidden">
      {/* ── Ambient Background ───────────────────────────────────────── */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Portal-aware ambient blobs */}
        <motion.div
          animate={{
            background:
              portal === 'client'
                ? 'radial-gradient(ellipse, rgba(244,63,94,0.12) 0%, transparent 70%)'
                : 'radial-gradient(ellipse, rgba(124,58,237,0.12) 0%, transparent 70%)',
          }}
          transition={{ duration: 0.8 }}
          className="absolute top-[-15%] left-[-5%] w-[55%] h-[55%] blur-[120px] rounded-full"
        />
        <motion.div
          animate={{
            background:
              portal === 'client'
                ? 'radial-gradient(ellipse, rgba(236,72,153,0.10) 0%, transparent 70%)'
                : 'radial-gradient(ellipse, rgba(99,102,241,0.10) 0%, transparent 70%)',
          }}
          transition={{ duration: 0.8 }}
          className="absolute bottom-[-20%] right-[-10%] w-[45%] h-[45%] blur-[130px] rounded-full"
        />
        {/* Subtle grid */}
        <div
          className="absolute inset-0 opacity-[0.018]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      {/* ── Header ──────────────────────────────────────────────────── */}
      <header className="relative z-10 flex items-center justify-between px-6 lg:px-8 h-[72px] max-w-7xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:shadow-indigo-500/40 transition-shadow">
            <LogoIcon className="w-[18px] h-[18px] text-white" />
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/20 to-transparent" />
          </div>
          <span className="font-bold text-[22px] tracking-tight bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent">
            Zyntune
          </span>
        </Link>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-widest">Secure Login</span>
        </div>
      </header>

      {/* ── Main ────────────────────────────────────────────────────── */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[480px]">

          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-8"
          >
            <h1 className="text-2xl sm:text-[28px] font-bold text-white tracking-tight leading-snug">
              Welcome back
            </h1>
            <p className="mt-2 text-[15px] text-white/40">
              Select your portal to continue
            </p>
          </motion.div>

          {/* ── Portal Toggle Cards ───────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="grid grid-cols-2 gap-3 mb-8"
          >
            {portals.map((p) => {
              const isActive = portal === p.id;
              return (
                <motion.button
                  key={p.id}
                  id={`portal-${p.id}`}
                  onClick={() => {
                    setPortal(p.id);
                    setError(null);
                  }}
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative flex flex-col items-center gap-3 p-5 rounded-2xl border transition-all duration-300 text-center overflow-hidden
                    ${isActive
                      ? `${p.activeBg} ${p.border} shadow-xl ${p.glow}`
                      : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06] hover:border-white/[0.15]'
                    }`}
                >
                  {/* Active glow pulse */}
                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`absolute inset-0 bg-gradient-to-br ${p.gradient} opacity-[0.06] rounded-2xl`}
                    />
                  )}

                  {/* Active indicator line at top */}
                  {isActive && (
                    <motion.div
                      layoutId="portal-indicator"
                      className={`absolute top-0 left-4 right-4 h-[2px] bg-gradient-to-r ${p.gradient} rounded-b-full`}
                    />
                  )}

                  {/* Icon */}
                  <div className={`relative w-12 h-12 rounded-xl flex items-center justify-center transition-all
                    ${isActive ? p.iconBg : 'bg-white/[0.05] text-white/40'}`}>
                    {p.icon}
                  </div>

                  {/* Labels */}
                  <div>
                    <div className={`text-[15px] font-bold tracking-tight transition-colors
                      ${isActive ? 'text-white' : 'text-white/60'}`}>
                      {p.label}
                    </div>
                    <div className={`text-[11px] font-medium mt-0.5 transition-colors
                      ${isActive ? 'text-white/50' : 'text-white/25'}`}>
                      {p.sublabel}
                    </div>
                  </div>

                  {/* Role badge */}
                  <div className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border leading-none transition-all
                    ${isActive ? p.badge : 'bg-white/[0.04] text-white/25 border-white/10'}`}>
                    {p.roles}
                  </div>
                </motion.button>
              );
            })}
          </motion.div>

          {/* ── Login Form (appears after portal selection) ───────── */}
          <AnimatePresence mode="wait">
            {portal && (
              <motion.div
                key={portal}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
              >
                {/* Portal context label */}
                <div className="flex items-center gap-2 mb-5">
                  <div className={`flex-1 h-px ${portal === 'client' ? 'bg-rose-500/20' : 'bg-violet-500/20'}`} />
                  <span className={`text-[11px] font-bold uppercase tracking-widest
                    ${portal === 'client' ? 'text-rose-400' : 'text-violet-400'}`}>
                    {portal === 'planner' ? 'Planner Sign In' : 'Client Sign In'}
                  </span>
                  <div className={`flex-1 h-px ${portal === 'client' ? 'bg-rose-500/20' : 'bg-violet-500/20'}`} />
                </div>

                {/* Google OAuth */}
                <button
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  id={`google-login-${portal}`}
                  className={`w-full flex items-center justify-center gap-3 h-12 rounded-xl border text-[14px] font-medium transition-all mb-4 disabled:opacity-50
                    ${portal === 'client'
                      ? 'border-rose-500/20 bg-rose-500/[0.04] text-white/80 hover:bg-rose-500/[0.08] hover:border-rose-500/30'
                      : 'border-violet-500/20 bg-violet-500/[0.04] text-white/80 hover:bg-violet-500/[0.08] hover:border-violet-500/30'
                    }`}
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  Continue with Google
                </button>

                {/* Divider */}
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex-1 h-px bg-white/[0.06]" />
                  <span className="text-[11px] text-white/20 uppercase tracking-widest font-medium">or</span>
                  <div className="flex-1 h-px bg-white/[0.06]" />
                </div>

                {/* Email / Password */}
                <form onSubmit={handleLogin} className="space-y-4">
                  {/* Email */}
                  <div className="space-y-1.5">
                    <label htmlFor={`${portal}-email`} className="block text-[13px] font-medium text-white/40">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                      <input
                        id={`${portal}-email`}
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={portal === 'planner' ? 'you@agency.com' : 'you@email.com'}
                        required
                        autoComplete="email"
                        className={`w-full h-12 pl-10 pr-4 rounded-xl border bg-white/[0.03] text-[14px] text-white placeholder:text-white/20 focus:outline-none transition-all
                          ${portal === 'client'
                            ? 'border-white/[0.08] focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25'
                            : 'border-white/[0.08] focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/25'
                          }`}
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor={`${portal}-password`} className="block text-[13px] font-medium text-white/40">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        disabled={resetLoading}
                        className={`text-[12px] font-medium transition-colors disabled:opacity-50
                          ${portal === 'client' ? 'text-rose-400 hover:text-rose-300' : 'text-violet-400 hover:text-violet-300'}`}
                      >
                        {resetLoading ? 'Sending…' : resetSent ? '✓ Reset email sent' : 'Forgot password?'}
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                      <input
                        id={`${portal}-password`}
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        autoComplete="current-password"
                        className={`w-full h-12 pl-10 pr-12 rounded-xl border bg-white/[0.03] text-[14px] text-white placeholder:text-white/20 focus:outline-none transition-all
                          ${portal === 'client'
                            ? 'border-white/[0.08] focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/25'
                            : 'border-white/[0.08] focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/25'
                          }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/50 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Error */}
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[13px] text-rose-400"
                      >
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={loading}
                    id={`${portal}-submit`}
                    className={`group relative w-full h-12 rounded-xl text-[15px] font-semibold text-white shadow-lg transition-all
                      hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed
                      flex items-center justify-center gap-2
                      ${portal === 'client'
                        ? 'bg-gradient-to-r from-rose-500 to-pink-600 shadow-rose-500/25 hover:shadow-rose-500/40'
                        : 'bg-gradient-to-r from-violet-600 to-indigo-600 shadow-violet-500/25 hover:shadow-violet-500/40'
                      }`}
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>Sign In to {activePortal?.label}</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </>
                    )}
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                </form>

                {/* Footer note */}
                {portal === 'client' && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-5 text-center text-[12px] text-white/25 leading-relaxed"
                  >
                    Your event portal is set up by your event coordinator.
                    <br />
                    Need help? Contact your planner directly.
                  </motion.p>
                )}

                {portal === 'planner' && (
                  <p className="mt-5 text-center text-[13px] text-white/25">
                    New to Zyntune?{' '}
                    <Link
                      href="/onboarding"
                      className="text-violet-400 hover:text-violet-300 font-medium transition-colors"
                    >
                      Get started free
                    </Link>
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Placeholder when no portal selected */}
          {!portal && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center text-[13px] text-white/20 mt-2"
            >
              Choose your portal above to sign in
            </motion.p>
          )}
        </div>
      </main>
    </div>
  );
}
