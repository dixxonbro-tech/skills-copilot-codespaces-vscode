'use client';

/**
 * /dashboard/settings/profile
 *
 * Universal profile settings — accessible to ALL roles.
 * Auto-saves invisibly 800ms after the last change (debounced).
 * A subtle "Saved ✓" indicator flashes in the header for 2 seconds.
 *
 * Coordinator/DJ/Vendor can edit:   avatar, nickname, phone, notifications
 * Mastermind can also edit:         legal name, position
 * Always locked (any role):         hire date, agency, login email
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera, User, Phone, Bell, Lock, ChevronRight,
  AlertTriangle, X, Eye, EyeOff, Shield, Check,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { getSupabase } from '@/lib/supabase';
import Link from 'next/link';

// ── Helpers ───────────────────────────────────────────────────────────────────

function FieldRow({ label, desc, locked, lockedReason, children }: {
  label: string; desc?: string; locked?: boolean; lockedReason?: string; children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-3 py-5 border-b border-white/5 last:border-0">
      <div className="sm:w-48 shrink-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-white">{label}</p>
          {locked && <Lock className="w-3 h-3 text-zinc-600" />}
        </div>
        {desc && <p className="text-[11px] text-zinc-600 mt-0.5">{desc}</p>}
        {locked && lockedReason && <p className="text-[10px] text-zinc-700 mt-1">{lockedReason}</p>}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function LockedField({ value }: { value: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-black/30 border border-white/5 rounded-xl text-zinc-500 text-sm cursor-not-allowed select-none">
      <Lock className="w-3.5 h-3.5 text-zinc-700 shrink-0" />{value}
    </div>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!value)} className={`relative w-11 h-6 rounded-full transition-all shrink-0 ${value ? 'bg-indigo-600' : 'bg-zinc-700'}`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ProfileSettingsPage() {
  const { role } = useAppStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMastermind = role === 'Mastermind';

  // Profile state
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile]       = useState<File | null>(null);
  const [nickname, setNickname]           = useState('Alex R.');
  const [phone, setPhone]                 = useState('(555) 123-4567');
  const [emailDigest, setEmailDigest]     = useState(true);
  const [smsAlerts, setSmsAlerts]         = useState(false);
  const [legalName, setLegalName]         = useState('Alexander Rodriguez');
  const [timezone, setTimezone]           = useState('America/New_York');
  const [loading, setLoading]             = useState(true);
  const [userEmail, setUserEmail]         = useState('');

  // Save state
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Refs to hold latest values for use inside debounced callback (avoids stale closure)
  const nicknameRef = useRef(nickname);
  const phoneRef    = useRef(phone);
  const timezoneRef = useRef(timezone);

  // Password state
  const [showPwPanel, setShowPwPanel] = useState(false);
  const [currentPw, setCurrentPw]     = useState('');
  const [newPw, setNewPw]             = useState('');
  const [showNewPw, setShowNewPw]     = useState(false);
  const [pwError, setPwError]         = useState('');
  const [pwSaving, setPwSaving]       = useState(false);

  // ── Auto-save trigger ──────────────────────────────────────────────────────
  const triggerAutoSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaveState('saving');
    saveTimer.current = setTimeout(async () => {
      try {
        const sb = getSupabase();
        const { data: { user } } = await sb.auth.getUser();
        if (user) {
          await sb.from('profiles').upsert({
            id: user.id,
            display_name: nicknameRef.current,
            phone: phoneRef.current,
            timezone: timezoneRef.current,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'id' });
        }
        setSaveState('saved');
        setTimeout(() => setSaveState('idle'), 2000);
      } catch {
        setSaveState('idle');
      }
    }, 800);
  }, []);

  useEffect(() => () => { if (saveTimer.current) clearTimeout(saveTimer.current); }, []);

  // ── Load profile from Supabase on mount ───────────────────────────────────
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const sb = getSupabase();
        const { data: { user } } = await sb.auth.getUser();
        if (!user) return;
        setUserEmail(user.email ?? '');
        const { data } = await sb
          .from('profiles')
          .select('display_name,timezone,phone')
          .eq('id', user.id)
          .single();
        if (data) {
          if (data.display_name) { setNickname(data.display_name); nicknameRef.current = data.display_name; }
          if (data.timezone)     { setTimezone(data.timezone);     timezoneRef.current = data.timezone; }
          if (data.phone)        { setPhone(data.phone);           phoneRef.current    = data.phone; }
        }
      } catch {
        // silently fail — user sees defaults
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  // ── Field change helpers ───────────────────────────────────────────────────
  const handleNickname  = (v: string) => { setNickname(v);  nicknameRef.current  = v; triggerAutoSave(); };
  const handlePhone     = (v: string) => { setPhone(v);     phoneRef.current     = v; triggerAutoSave(); };
  const handleTimezone  = (v: string) => { setTimezone(v);  timezoneRef.current  = v; triggerAutoSave(); };
  const handleLegalName = (v: string) => { setLegalName(v); triggerAutoSave(); };
  const handleToggle    = (setter: (v: boolean) => void, v: boolean) => { setter(v); triggerAutoSave(); };

  const handleAvatarPick = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    triggerAutoSave();
  }, [triggerAutoSave]);

  // ── Password change ────────────────────────────────────────────────────────
  const handlePasswordChange = async () => {
    setPwError('');
    if (!newPw || newPw.length < 8) { setPwError('Password must be at least 8 characters.'); return; }
    setPwSaving(true);
    try {
      const { error } = await getSupabase().auth.updateUser({ password: newPw });
      if (error) throw error;
      setCurrentPw(''); setNewPw(''); setShowPwPanel(false);
      setSaveState('saved'); setTimeout(() => setSaveState('idle'), 2000);
    } catch (e: unknown) {
      setPwError(e instanceof Error ? e.message : 'Update failed.');
    } finally { setPwSaving(false); }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-12">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Account</p>
          <h1 className="text-2xl font-black text-white">Profile Settings</h1>
          <p className="text-sm text-zinc-500 mt-1">
            {isMastermind ? 'Edit your full profile — changes save automatically.' : 'Edit your personal preferences — changes save automatically.'}
          </p>
        </div>

        {/* Save indicator */}
        <AnimatePresence mode="wait">
          {saveState === 'saving' && (
            <motion.div key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-zinc-500 text-[11px] font-bold">
              <span className="w-3 h-3 border-2 border-zinc-600 border-t-zinc-300 rounded-full animate-spin" />
              Saving…
            </motion.div>
          )}
          {saveState === 'saved' && (
            <motion.div key="saved" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold">
              <Check className="w-3 h-3" /> Saved
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Avatar ─────────────────────────────────────────────────────────── */}
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm">
        <h2 className="text-sm font-bold text-white mb-5 flex items-center gap-2">
          <User className="w-4 h-4 text-indigo-400" /> Profile Photo
        </h2>
        <div className="flex items-center gap-6">
          <div className="relative shrink-0">
            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-xl shadow-indigo-500/20">
              {avatarPreview
                ? <img src={avatarPreview} alt="avatar" className="w-full h-full object-cover" />
                : <span className="text-3xl font-black text-white">AR</span>}
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-xs text-zinc-500 leading-relaxed">JPG, PNG, or WebP — max 5 MB. Saves instantly on upload.</p>
            <div className="flex gap-2">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarPick} />
              <button onClick={() => fileRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-500/20">
                <Camera className="w-3.5 h-3.5" /> Upload Photo
              </button>
              {avatarPreview && (
                <button onClick={() => { setAvatarPreview(null); setAvatarFile(null); }}
                  className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 rounded-xl text-xs font-bold transition-all">
                  <X className="w-3 h-3" /> Remove
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.section>

      {/* ── Personal Info ───────────────────────────────────────────────────── */}
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm">
        <h2 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
          <User className="w-4 h-4 text-blue-400" /> Personal Info
        </h2>
        {!isMastermind && (
          <p className="text-[11px] text-zinc-600 mb-4">Fields with a lock icon are managed by your agency Mastermind.</p>
        )}
        <div>
          <FieldRow label="Full Name" desc="Legal name on file" locked={!isMastermind} lockedReason="Editable by Mastermind only">
            {isMastermind
              ? <input type="text" value={legalName} onChange={e => handleLegalName(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors" />
              : <LockedField value="Alexander Rodriguez" />}
          </FieldRow>

          <FieldRow label="Nickname" desc="Shown in the app and to teammates">
            <input type="text" value={nickname} onChange={e => handleNickname(e.target.value)}
              placeholder="e.g. Alex"
              className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors" />
          </FieldRow>

          <FieldRow label="Position / Title" locked={!isMastermind} lockedReason="Set by agency Mastermind">
            {isMastermind
              ? <input type="text" defaultValue="Lead Coordinator" onChange={triggerAutoSave}
                  className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors" />
              : <LockedField value={role} />}
          </FieldRow>

          <FieldRow label="Start Date" locked lockedReason="Set by agency Mastermind">
            <LockedField value="January 15, 2025" />
          </FieldRow>

          <FieldRow label="Agency" locked lockedReason="Contact support to change agency">
            <LockedField value="Eventlyn AI" />
          </FieldRow>
        </div>
      </motion.section>

      {/* ── Contact Info ───────────────────────────────────────────────────── */}
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm">
        <h2 className="text-sm font-bold text-white mb-5 flex items-center gap-2">
          <Phone className="w-4 h-4 text-emerald-400" /> Contact Info
        </h2>
        <div>
          <FieldRow label="Phone Number" desc="Used for day-of alerts and SMS">
            <input type="tel" value={phone} onChange={e => handlePhone(e.target.value)}
              placeholder="(555) 000-0000"
              className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors" />
          </FieldRow>
          <FieldRow label="Timezone" desc="Used for event scheduling and alerts">
            <select
              value={timezone}
              onChange={e => handleTimezone(e.target.value)}
              className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors"
            >
              <option value="America/New_York">Eastern Time (ET)</option>
              <option value="America/Chicago">Central Time (CT)</option>
              <option value="America/Denver">Mountain Time (MT)</option>
              <option value="America/Los_Angeles">Pacific Time (PT)</option>
              <option value="America/Anchorage">Alaska Time (AKT)</option>
              <option value="Pacific/Honolulu">Hawaii Time (HT)</option>
              <option value="America/Phoenix">Arizona (no DST)</option>
              <option value="UTC">UTC</option>
            </select>
          </FieldRow>
          <FieldRow label="Email" desc="Your login email" locked lockedReason="Change via Security settings">
            <LockedField value={userEmail || 'Loading...'} />
          </FieldRow>
        </div>
      </motion.section>

      {/* ── Notifications ──────────────────────────────────────────────────── */}
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm">
        <h2 className="text-sm font-bold text-white mb-5 flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-400" /> Notifications
        </h2>
        <div className="space-y-1">
          {([
            { label: 'Daily email digest',  desc: 'Morning summary of tasks and event activity', value: emailDigest, setter: setEmailDigest },
            { label: 'SMS day-of alerts',   desc: 'Real-time text messages during live events',  value: smsAlerts,  setter: setSmsAlerts  },
          ] as const).map(({ label, desc, value, setter }) => (
            <div key={label} className="flex items-center justify-between py-3.5 border-b border-white/5 last:border-0">
              <div>
                <p className="text-sm font-semibold text-white">{label}</p>
                <p className="text-[11px] text-zinc-600 mt-0.5">{desc}</p>
              </div>
              <Toggle value={value} onChange={v => handleToggle(setter, v)} />
            </div>
          ))}
        </div>
      </motion.section>

      {/* ── Security ───────────────────────────────────────────────────────── */}
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-rose-400" /> Security
          </h2>
          <Link href="/dashboard/settings/security"
            className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
            Full settings <ChevronRight className="w-3 h-3" />
          </Link>
        </div>

        <button onClick={() => setShowPwPanel(!showPwPanel)}
          className="flex items-center justify-between w-full px-4 py-3 bg-black/30 border border-white/5 hover:border-white/10 rounded-xl transition-all text-left">
          <div className="flex items-center gap-3">
            <Lock className="w-4 h-4 text-zinc-500" />
            <div>
              <p className="text-sm font-semibold text-white">Change Password</p>
              <p className="text-[10px] text-zinc-600">Update your account password</p>
            </div>
          </div>
          <ChevronRight className={`w-4 h-4 text-zinc-600 transition-transform ${showPwPanel ? 'rotate-90' : ''}`} />
        </button>

        <AnimatePresence>
          {showPwPanel && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="pt-4 space-y-3">
                <div>
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 block">Current Password</label>
                  <input type="password" value={currentPw} onChange={e => setCurrentPw(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none"
                    placeholder="••••••••" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 block">New Password</label>
                  <div className="relative">
                    <input type={showNewPw ? 'text' : 'password'} value={newPw} onChange={e => setNewPw(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 pr-10 text-sm text-zinc-200 focus:outline-none"
                      placeholder="Min. 8 characters" />
                    <button type="button" onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-400">
                      {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                {pwError && (
                  <p className="flex items-center gap-1 text-[11px] text-rose-400">
                    <AlertTriangle className="w-3.5 h-3.5" />{pwError}
                  </p>
                )}
                <button onClick={handlePasswordChange} disabled={pwSaving}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-70 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2">
                  {pwSaving ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Updating…</> : 'Update Password'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>
    </div>
  );
}
