'use client';

import { useState } from 'react';
import { Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { UserRole, useAppStore } from '@/lib/store';
import { completeOnboarding } from '@/app/actions/onboarding';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const STAFF_ROLES: { id: UserRole; label: string; desc: string }[] = [
  { id: 'Mastermind', label: 'Mastermind (Owner)', desc: 'Full developer & agency dashboard, settings, billing, and automations.' },
  { id: 'Coordinator', label: 'Coordinator', desc: 'Manage events, clients, and day-of timelines.' },
  { id: 'DJ', label: 'DJ / Talent', desc: 'Access setlists, run-of-shows, and equipment lists.' },
  { id: 'Vendor', label: 'Vendor', desc: 'View delivery schedules and upload requirements.' },
  { id: 'Client', label: 'Client', desc: 'Client portal view for approvals and chat.' },
];

interface PhaseStaffJoinProps {
  initialCode?: string;
}

export default function PhaseStaffJoin({ initialCode = '' }: PhaseStaffJoinProps) {
  const router = useRouter();
  const { setRole, setLiteMode, setIsDevSandbox, setAgencyId, setAgencyName } = useAppStore();

  const [inviteCode, setInviteCode] = useState(initialCode.trim().toUpperCase());
  const [selectedRole, setSelectedRole] = useState<UserRole>('Mastermind');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) {
      setError('Please enter a valid invite code.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      const result = await completeOnboarding(
        'staff',
        session?.access_token ?? undefined,
        selectedRole,
        inviteCode.trim()
      );

      if (result?.success) {
        const verifiedRole = (result.role as UserRole | undefined) ?? selectedRole;
        setRole(verifiedRole);
        setLiteMode(false);
        setIsDevSandbox(Boolean(result.isDevSandbox));
        if (result.agencyId) setAgencyId(result.agencyId);
        if (result.agencyName) setAgencyName(result.agencyName);
        router.replace('/dashboard');
      } else if (result?.message) {
        setError(result.message);
        setLoading(false);
      }
    } catch {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto py-10">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-black text-white tracking-tight">Join a Team</h2>
        <p className="text-zinc-400 mt-2">
          Enter your invite code (or developer sandbox invite code) to link with a workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-3">
          <label className="text-sm font-semibold text-zinc-300">Invite Code</label>
          <input
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            placeholder="e.g. UQ-XXXXXXXX or Developer Code"
            className="w-full h-12 px-4 rounded-xl border border-white/10 bg-white/5 text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 uppercase font-mono tracking-wider"
            required
          />
          <p className="text-xs text-zinc-500">
            Single-use staff codes lock to your invited role; multi-use developer sandbox codes let you switch between all 5 profile views inside the dashboard.
          </p>
        </div>

        <div className="space-y-4">
          <label className="text-sm font-semibold text-zinc-300">Starting Profile View</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {STAFF_ROLES.map((role) => {
              const isSelected = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelectedRole(role.id)}
                  className={`relative p-4 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'border-emerald-500/50 bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                      : 'border-white/10 bg-[#111] hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`font-bold ${isSelected ? 'text-emerald-400' : 'text-white'}`}>
                      {role.label}
                    </span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{role.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-sm text-rose-400">
            {error}
          </div>
        )}

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={loading || !inviteCode.trim()}
            className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 h-12 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold hover:shadow-lg hover:shadow-emerald-500/25 transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
              <>
                Join Team <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
