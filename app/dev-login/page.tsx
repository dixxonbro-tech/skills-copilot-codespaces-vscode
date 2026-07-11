'use client';

/**
 * /dev-login
 *
 * Development-only quick-access page.
 * Shows two login cards — Planner and Client — each pre-filled with
 * their respective test account credentials.
 *
 * In production (NEXT_PUBLIC_DEV_BYPASS !== 'true') this page renders a
 * 404-like message and the API route returns a real 404.
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader2, Briefcase, CalendarHeart, CheckCircle2,
  AlertCircle, Copy, Check, ExternalLink, Zap, Info,
} from 'lucide-react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { supabase } from '@/lib/supabase';

const IS_DEV = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';

type AccountType = 'planner' | 'client';

interface DevAccount {
  type: AccountType;
  label: string;
  sublabel: string;
  email: string;
  password: string;
  destination: string;
  icon: React.ReactNode;
  gradient: string;
  border: string;
  activeBg: string;
  iconBg: string;
  role: string;
  roleDescription: string;
}

const DEV_ACCOUNTS: DevAccount[] = [
  {
    type: 'planner',
    label: 'Planner Dashboard',
    sublabel: 'Full agency access (Mastermind role)',
    email: 'planner-dev@zyntune.site',
    password: 'ZyntuneDev2026!',
    destination: '/dashboard',
    icon: <Briefcase className="w-6 h-6" />,
    gradient: 'from-violet-600 to-indigo-600',
    border: 'border-violet-500/40',
    activeBg: 'bg-violet-500/10',
    iconBg: 'bg-violet-500/20 text-violet-300',
    role: 'Mastermind',
    roleDescription: 'Full dashboard · Events · CRM · Analytics · Zynn AI',
  },
  {
    type: 'client',
    label: 'Client Portal',
    sublabel: 'Client event view only',
    email: 'client-dev@zyntune.site',
    password: 'ZyntuneClient2026!',
    destination: '/dashboard/client-portal',
    icon: <CalendarHeart className="w-6 h-6" />,
    gradient: 'from-rose-500 to-pink-600',
    border: 'border-rose-500/40',
    activeBg: 'bg-rose-500/10',
    iconBg: 'bg-rose-500/20 text-rose-300',
    role: 'Client',
    roleDescription: 'Event portal · Progress tracking · Coordinator contact',
  },
];

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="text-white/30 hover:text-white/60 transition-colors"
      title="Copy"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function AccountCard({ account }: { account: DevAccount }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const router = useRouter();

  const handleLogin = async () => {
    setStatus('loading');
    setErrorMsg('');

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: account.email,
        password: account.password,
      });

      if (error) {
        // Handle email not confirmed — guide user
        if (error.message.toLowerCase().includes('email not confirmed') ||
            error.message.toLowerCase().includes('email_not_confirmed')) {
          setErrorMsg(
            'Email not confirmed. Go to your Supabase Dashboard → Authentication → Users, find this email, and click "Confirm Email". Then try again.'
          );
        } else if (error.message.toLowerCase().includes('invalid login credentials') ||
                   error.message.toLowerCase().includes('invalid_credentials')) {
          setErrorMsg(
            'Account not found or wrong credentials. Click "Create Account" in Supabase Dashboard → Auth → Users → Invite User, or see the setup guide below.'
          );
        } else {
          setErrorMsg(error.message);
        }
        setStatus('error');
        return;
      }

      setStatus('success');
      setTimeout(() => router.push(account.destination), 800);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unexpected error');
      setStatus('error');
    }
  };

  const isLoading = status === 'loading';
  const isSuccess = status === 'success';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative rounded-2xl border bg-white/[0.03] overflow-hidden ${account.border}`}
    >
      {/* Top gradient strip */}
      <div className={`h-1 w-full bg-gradient-to-r ${account.gradient} opacity-80`} />

      <div className="p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${account.iconBg}`}>
            {account.icon}
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-white">{account.label}</h2>
            <p className="text-[12px] text-zinc-500">{account.sublabel}</p>
          </div>
        </div>

        {/* Role badge + description */}
        <div className={`px-3 py-2 rounded-xl ${account.activeBg} border ${account.border}`}>
          <p className="text-[11px] text-zinc-400 leading-relaxed">{account.roleDescription}</p>
        </div>

        {/* Credentials */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/30 border border-white/[0.06]">
            <div>
              <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mb-0.5">Email</p>
              <p className="text-[12px] text-zinc-300 font-mono">{account.email}</p>
            </div>
            <CopyButton value={account.email} />
          </div>
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/30 border border-white/[0.06]">
            <div>
              <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mb-0.5">Password</p>
              <p className="text-[12px] text-zinc-300 font-mono">{account.password}</p>
            </div>
            <CopyButton value={account.password} />
          </div>
        </div>

        {/* Error */}
        <AnimatePresence>
          {status === 'error' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex gap-2.5 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <p className="text-[12px] text-rose-300 leading-relaxed">{errorMsg}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* CTA */}
        <button
          onClick={handleLogin}
          disabled={isLoading || isSuccess}
          className={`w-full h-11 rounded-xl text-[14px] font-semibold text-white transition-all
            flex items-center justify-center gap-2 disabled:opacity-70 relative overflow-hidden
            bg-gradient-to-r ${account.gradient} shadow-lg`}
        >
          {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          {isSuccess && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          {!isLoading && !isSuccess && <Zap className="w-4 h-4" />}
          {isSuccess ? 'Redirecting…' : isLoading ? 'Signing in…' : `Login as ${account.role}`}
        </button>
      </div>
    </motion.div>
  );
}

// ── Setup Guide ─────────────────────────────────────────────────────────────────

function SetupGuide() {
  const [open, setOpen] = useState(false);
  const supabaseProjectId = 'zesywyuufphnhtiuyjvh';
  const dashboardUrl = `https://supabase.com/dashboard/project/${supabaseProjectId}/auth/users`;

  return (
    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.04] overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-5 py-4 text-left"
      >
        <div className="flex items-center gap-2.5">
          <Info className="w-4 h-4 text-amber-400" />
          <span className="text-[13px] font-semibold text-amber-300">Dev Account Setup Guide</span>
          <span className="text-[10px] text-amber-500/70">— first time only</span>
        </div>
        <span className={`text-amber-500 transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 space-y-4">
              <div className="h-px bg-amber-500/20" />

              {/* Step 1 */}
              <div className="space-y-2">
                <p className="text-[12px] font-bold text-amber-400">
                  1. Open Supabase Dashboard → Auth → Users
                </p>
                <a
                  href={dashboardUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[12px] text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
                >
                  Open Supabase Auth Users <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Step 2 */}
              <div className="space-y-2">
                <p className="text-[12px] font-bold text-amber-400">
                  2. Create the Planner account
                </p>
                <div className="text-[12px] text-zinc-400 space-y-1 ml-3">
                  <p>• Click <strong className="text-white">Invite User</strong></p>
                  <p>• Email: <code className="text-violet-300">planner-dev@zyntune.site</code></p>
                  <p>• After creation, find the user and click <strong className="text-white">Confirm Email</strong></p>
                  <p>• Use password: <code className="text-violet-300">ZyntuneDev2026!</code></p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="space-y-2">
                <p className="text-[12px] font-bold text-amber-400">
                  3. Create the Client account
                </p>
                <div className="text-[12px] text-zinc-400 space-y-1 ml-3">
                  <p>• Click <strong className="text-white">Invite User</strong></p>
                  <p>• Email: <code className="text-rose-300">client-dev@zyntune.site</code></p>
                  <p>• After creation, click <strong className="text-white">Confirm Email</strong></p>
                  <p>• Use password: <code className="text-rose-300">ZyntuneClient2026!</code></p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="space-y-2">
                <p className="text-[12px] font-bold text-amber-400">
                  4. Add Service Role Key (for magic-link /api/dev-login)
                </p>
                <div className="text-[12px] text-zinc-400 space-y-1 ml-3">
                  <p>• Go to <strong className="text-white">Project Settings → API</strong></p>
                  <p>• Copy <code className="text-zinc-300">service_role</code> secret</p>
                  <p>• Paste into <code className="text-zinc-300">.env.local</code>:</p>
                  <p className="font-mono text-[11px] text-zinc-300 bg-black/40 px-2 py-1 rounded">
                    SUPABASE_SERVICE_ROLE_KEY=&quot;paste-here&quot;
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <p className="text-[12px] text-emerald-300">
                  ✅ Once both accounts are confirmed, click the login buttons above. No service role key needed for password login.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────────

export default function DevLoginPage() {
  // ── Production — render nothing useful ──────────────────────────────
  if (!IS_DEV) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-6xl font-black text-white/10">404</p>
          <p className="text-white/30 text-sm">Page not found</p>
        </div>
      </div>
    );
  }

  // ── Dev mode UI ─────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#09090b] relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-1/4 w-[500px] h-[500px] bg-violet-600/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-20%] right-1/4 w-[400px] h-[400px] bg-rose-600/8 rounded-full blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4 py-12">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          {/* Logo */}
          <div className="flex items-center justify-center gap-2.5 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <LogoIcon className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-2xl text-white tracking-tight">Zyntune</span>
          </div>

          {/* Dev badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] font-bold uppercase tracking-widest mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Developer Mode
          </div>

          <h1 className="text-2xl font-bold text-white tracking-tight">Dev Login Panel</h1>
          <p className="text-[14px] text-zinc-500 mt-2">
            Test both portals instantly with pre-configured accounts
          </p>
        </motion.div>

        {/* Login Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {DEV_ACCOUNTS.map((account, i) => (
            <motion.div
              key={account.type}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <AccountCard account={account} />
            </motion.div>
          ))}
        </div>

        {/* Setup Guide */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <SetupGuide />
        </motion.div>

        {/* Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 text-center text-[11px] text-white/15 leading-relaxed"
        >
          ⚠️ This page is only accessible when{' '}
          <code className="text-white/25">NEXT_PUBLIC_DEV_BYPASS=true</code> is set.
          It returns a 404 in production.
        </motion.p>
      </div>
    </div>
  );
}
