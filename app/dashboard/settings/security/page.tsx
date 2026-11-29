'use client';

import { useState } from 'react';
import { Key, Smartphone, Monitor, LogOut, AlertTriangle, CheckCircle2, Eye, EyeOff, Clock, Shield } from 'lucide-react';
import { useAppStore } from '@/lib/store';

const SESSIONS = [
  { id: 's1', device: 'MacBook Pro 16"',  browser: 'Chrome 124',    location: 'Los Angeles, CA', lastActive: 'Active now',  current: true },
  { id: 's2', device: 'iPhone 15 Pro',    browser: 'Safari Mobile', location: 'Los Angeles, CA', lastActive: '2 hours ago', current: false },
  { id: 's3', device: 'Windows PC',       browser: 'Firefox 125',   location: 'New York, NY',    lastActive: '3 days ago',  current: false },
];

export default function SecurityPage() {
  const { addToast } = useAppStore();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.newPw !== pwForm.confirm) { addToast('Passwords do not match.', 'error'); return; }
    if (pwForm.newPw.length < 8) { addToast('Password must be at least 8 characters.', 'error'); return; }
    addToast('✅ Password updated successfully.', 'success');
    setPwForm({ current: '', newPw: '', confirm: '' });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2 leading-tight">
            <Shield className="w-5 h-5 text-indigo-400" /> Security & Login
          </h1>
          <p className="text-xs text-zinc-500">Manage password credentials, two-factor authentication, and active device sessions.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-bold text-emerald-400 self-start sm:self-auto">
          <CheckCircle2 className="w-3.5 h-3.5" /> SOC 2 Encrypted Session
        </span>
      </div>

      {/* 2-Column Compact Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
        {/* Left Table: Password & 2FA */}
        <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-indigo-400" /> Authentication Controls
            </span>
          </div>

          <form onSubmit={handlePasswordChange} className="divide-y divide-white/5">
            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Password Rotation
            </div>
            {[
              { id: 'current', label: 'Current Password',     val: pwForm.current, key: 'current' as const },
              { id: 'new',     label: 'New Password',          val: pwForm.newPw,   key: 'newPw'   as const },
              { id: 'confirm', label: 'Confirm New Password',  val: pwForm.confirm, key: 'confirm' as const },
            ].map(({ id, label, val, key }) => (
              <div key={id} className="px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                <label className="text-xs font-medium text-zinc-300">{label}</label>
                <div className="relative sm:w-52">
                  <input
                    type={key === 'current' ? (showCurrent ? 'text' : 'password') : (showNew ? 'text' : 'password')}
                    value={val}
                    onChange={e => setPwForm(prev => ({ ...prev, [key]: e.target.value }))}
                    required
                    placeholder="••••••••"
                    className="w-full bg-black/40 border border-white/10 rounded-lg pl-3 pr-8 py-1.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
                  />
                  <button
                    type="button"
                    onClick={() => key === 'current' ? setShowCurrent(!showCurrent) : setShowNew(!showNew)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  >
                    {(key === 'current' ? showCurrent : showNew) ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ))}
            <div className="px-4 py-2.5 flex justify-end">
              <button type="submit" className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all">
                Update Password
              </button>
            </div>

            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Multi-Factor Authentication (2FA)
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Authenticator App (TOTP)</p>
                  <p className="text-[10.5px] text-zinc-500">{mfaEnabled ? '2FA is active on your account' : 'Require 6-digit code on new device login'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMfaEnabled(!mfaEnabled);
                  addToast(mfaEnabled ? '2FA disabled.' : '2FA enabled! Check your authenticator app.', mfaEnabled ? 'info' : 'success');
                }}
                className={`w-10 h-5 rounded-full transition-all relative shrink-0 ${mfaEnabled ? 'bg-emerald-600' : 'bg-white/10'}`}
              >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${mfaEnabled ? 'left-5' : 'left-0.5'}`} />
              </button>
            </div>
          </form>
        </div>

        {/* Right Table: Active Sessions Matrix */}
        <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-zinc-400" /> Active Device Sessions
            </span>
            <button
              onClick={() => addToast('All other sessions revoked.', 'success')}
              className="text-[10.5px] font-bold text-red-400 hover:text-red-300 flex items-center gap-1"
            >
              <AlertTriangle className="w-3 h-3" /> Revoke Others
            </button>
          </div>
          <div className="divide-y divide-white/5">
            {SESSIONS.map(session => (
              <div key={session.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    session.current ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-white/5 border border-white/10'
                  }`}>
                    <Monitor className={`w-3.5 h-3.5 ${session.current ? 'text-emerald-400' : 'text-zinc-500'}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{session.device}</p>
                    <p className="text-[10.5px] text-zinc-500 truncate">{session.browser} · {session.location}</p>
                    <p className="text-[10px] text-zinc-600 flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" /> {session.lastActive}
                      {session.current && <span className="text-emerald-400 font-bold ml-1">· This device</span>}
                    </p>
                  </div>
                </div>
                {!session.current ? (
                  <button
                    onClick={() => addToast('Session revoked.', 'success')}
                    className="flex items-center gap-1 px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 rounded-lg text-[11px] font-bold transition-all shrink-0"
                  >
                    <LogOut className="w-3 h-3" /> Revoke
                  </button>
                ) : (
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 shrink-0">
                    Current
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
