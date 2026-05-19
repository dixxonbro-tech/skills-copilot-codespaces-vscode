'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Key, Smartphone, Monitor, LogOut, AlertTriangle, CheckCircle2, Eye, EyeOff, Clock } from 'lucide-react';
import { useAppStore } from '@/lib/store';

const SESSIONS = [
  { id: 's1', device: 'MacBook Pro 16"',  browser: 'Chrome 124',   location: 'Los Angeles, CA',  lastActive: 'Active now',  current: true },
  { id: 's2', device: 'iPhone 15 Pro',     browser: 'Safari Mobile', location: 'Los Angeles, CA', lastActive: '2 hours ago', current: false },
  { id: 's3', device: 'Windows PC',        browser: 'Firefox 125',   location: 'New York, NY',    lastActive: '3 days ago',  current: false },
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

  const handleRevoke = (id: string) => {
    addToast('Session revoked.', 'success');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-2xl font-black text-white">Security</h1>
        <p className="text-sm text-zinc-500 mt-1">Manage your password, two-factor authentication, and active sessions.</p>
      </div>

      {/* Change Password */}
      <div className="p-6 rounded-2xl border border-white/10 bg-white/3 space-y-5">
        <div className="flex items-center gap-3">
          <Key className="w-5 h-5 text-indigo-400" />
          <h2 className="text-base font-black text-white">Change Password</h2>
        </div>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          {[
            { id: 'current', label: 'Current Password',  val: pwForm.current, key: 'current' as const },
            { id: 'new',     label: 'New Password',       val: pwForm.newPw,   key: 'newPw'   as const },
            { id: 'confirm', label: 'Confirm New Password', val: pwForm.confirm, key: 'confirm' as const },
          ].map(({ id, label, val, key }) => (
            <div key={id} className="relative">
              <label className="block text-xs font-bold text-zinc-400 mb-1.5">{label}</label>
              <div className="relative">
                <input
                  type={key === 'current' ? (showCurrent ? 'text' : 'password') : (showNew ? 'text' : 'password')}
                  value={val}
                  onChange={e => setPwForm(prev => ({ ...prev, [key]: e.target.value }))}
                  required
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 pr-10"
                />
                <button type="button" onClick={() => key === 'current' ? setShowCurrent(!showCurrent) : setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ))}
          <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all">
            Update Password
          </button>
        </form>
      </div>

      {/* 2FA */}
      <div className="p-6 rounded-2xl border border-white/10 bg-white/3 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-black text-white">Two-Factor Authentication</h2>
              <p className="text-xs text-zinc-500 mt-0.5">Add an extra layer of security to your account</p>
            </div>
          </div>
          <button onClick={() => { setMfaEnabled(!mfaEnabled); addToast(mfaEnabled ? '2FA disabled.' : '2FA enabled! Check your authenticator app.', mfaEnabled ? 'info' : 'success'); }}
            className={`w-12 h-6 rounded-full transition-all relative ${mfaEnabled ? 'bg-emerald-600' : 'bg-white/10'}`}>
            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${mfaEnabled ? 'left-7' : 'left-1'}`} />
          </button>
        </div>
        {mfaEnabled && (
          <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold">
            <CheckCircle2 className="w-4 h-4" /> 2FA is active — your account is protected
          </div>
        )}
      </div>

      {/* Active Sessions */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <Monitor className="w-5 h-5 text-zinc-400" />
          <h2 className="text-base font-black text-white">Active Sessions</h2>
        </div>
        <div className="space-y-3">
          {SESSIONS.map((session, i) => (
            <motion.div key={session.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-white/3">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${session.current ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-white/5 border border-white/10'}`}>
                  <Monitor className={`w-4 h-4 ${session.current ? 'text-emerald-400' : 'text-zinc-500'}`} />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{session.device}</p>
                  <p className="text-xs text-zinc-500">{session.browser} · {session.location}</p>
                  <p className="text-[10px] text-zinc-600 flex items-center gap-1 mt-0.5">
                    <Clock className="w-2.5 h-2.5" />{session.lastActive}
                    {session.current && <span className="text-emerald-400 font-bold ml-1">· This device</span>}
                  </p>
                </div>
              </div>
              {!session.current && (
                <button onClick={() => handleRevoke(session.id)} className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 rounded-lg text-xs font-bold transition-all">
                  <LogOut className="w-3 h-3" /> Revoke
                </button>
              )}
            </motion.div>
          ))}
        </div>
        <button onClick={() => addToast('All other sessions revoked.', 'success')} className="mt-4 flex items-center gap-2 text-xs text-red-400 hover:text-red-300 transition-colors font-bold">
          <AlertTriangle className="w-3.5 h-3.5" /> Revoke all other sessions
        </button>
      </div>
    </div>
  );
}
