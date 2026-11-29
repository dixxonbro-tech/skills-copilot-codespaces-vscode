'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera, User, Phone, Bell, Lock, ChevronRight,
  AlertTriangle, X, Eye, EyeOff, Shield, Check,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { getSupabase } from '@/lib/supabase';
import Link from 'next/link';

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`relative w-9 h-5 rounded-full transition-all shrink-0 ${value ? 'bg-indigo-600' : 'bg-white/10'}`}
    >
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${value ? 'left-4.5' : 'left-0.5'}`} />
    </button>
  );
}

export default function ProfileSettingsPage() {
  const { role } = useAppStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMastermind = role === 'Mastermind';

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [nickname, setNickname]           = useState('Alex R.');
  const [phone, setPhone]                 = useState('(555) 123-4567');
  const [emailDigest, setEmailDigest]     = useState(true);
  const [smsAlerts, setSmsAlerts]         = useState(false);
  const [legalName, setLegalName]         = useState('Alexander Rodriguez');
  const [timezone, setTimezone]           = useState('America/New_York');
  const [userEmail, setUserEmail]         = useState('');
  const [saveState, setSaveState]         = useState<'idle' | 'saving' | 'saved'>('idle');

  const nicknameRef = useRef(nickname);
  const phoneRef    = useRef(phone);
  const timezoneRef = useRef(timezone);

  const [showPwPanel, setShowPwPanel] = useState(false);
  const [currentPw, setCurrentPw]     = useState('');
  const [newPw, setNewPw]             = useState('');
  const [showNewPw, setShowNewPw]     = useState(false);
  const [pwError, setPwError]         = useState('');
  const [pwSaving, setPwSaving]       = useState(false);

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
      } catch {}
    };
    loadProfile();
  }, []);

  const handleNickname  = (v: string) => { setNickname(v);  nicknameRef.current  = v; triggerAutoSave(); };
  const handlePhone     = (v: string) => { setPhone(v);     phoneRef.current     = v; triggerAutoSave(); };
  const handleTimezone  = (v: string) => { setTimezone(v);  timezoneRef.current  = v; triggerAutoSave(); };
  const handleLegalName = (v: string) => { setLegalName(v); triggerAutoSave(); };
  const handleToggle    = (setter: (v: boolean) => void, v: boolean) => { setter(v); triggerAutoSave(); };

  const handleAvatarPick = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    triggerAutoSave();
  }, [triggerAutoSave]);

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
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex items-center justify-between gap-2 pb-1">
        <div>
          <h1 className="text-xl font-black text-white leading-tight">Profile & Avatar</h1>
          <p className="text-xs text-zinc-500">
            {isMastermind ? 'Edit your full profile — changes auto-save.' : 'Edit your personal preferences — changes auto-save.'}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {saveState === 'saving' && (
            <motion.div key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-400 text-[11px] font-bold">
              <span className="w-3 h-3 border-2 border-zinc-600 border-t-zinc-300 rounded-full animate-spin" />
              Saving…
            </motion.div>
          )}
          {saveState === 'saved' && (
            <motion.div key="saved" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold">
              <Check className="w-3 h-3" /> Saved
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 2-Column Compact Role-Permissions-Style Grouped Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
        {/* Left Table: Photo & Personal Info */}
        <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-indigo-400" /> Identity & Avatar
            </span>
            <span className="text-[10px] font-mono text-indigo-400">{role}</span>
          </div>

          <div className="divide-y divide-white/5">
            {/* Avatar Row */}
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/20">
                  {avatarPreview
                    ? <img src={avatarPreview} alt="avatar" className="w-full h-full object-cover" />
                    : <span className="text-sm font-black text-white">AR</span>}
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Profile Photo</p>
                  <p className="text-[10px] text-zinc-500">JPG, PNG, or WebP · Max 5 MB</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarPick} />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all"
                >
                  <Camera className="w-3.5 h-3.5" /> Upload
                </button>
                {avatarPreview && (
                  <button
                    onClick={() => setAvatarPreview(null)}
                    className="p-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 rounded-lg"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Personal Details
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                Full Name {!isMastermind && <Lock className="w-3 h-3 text-zinc-600" />}
              </span>
              {isMastermind ? (
                <input
                  type="text"
                  value={legalName}
                  onChange={e => handleLegalName(e.target.value)}
                  className="w-52 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                />
              ) : (
                <span className="text-xs text-zinc-500 font-mono">Alexander Rodriguez</span>
              )}
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">Display Nickname</label>
              <input
                type="text"
                value={nickname}
                onChange={e => handleNickname(e.target.value)}
                className="w-52 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                Position / Title {!isMastermind && <Lock className="w-3 h-3 text-zinc-600" />}
              </span>
              {isMastermind ? (
                <input
                  type="text"
                  defaultValue="Lead Coordinator"
                  onChange={triggerAutoSave}
                  className="w-52 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                />
              ) : (
                <span className="text-xs text-zinc-500">{role}</span>
              )}
            </div>

            <div className="px-4 py-2 flex items-center justify-between text-xs">
              <span className="text-zinc-400 flex items-center gap-1.5">Start Date <Lock className="w-3 h-3 text-zinc-600" /></span>
              <span className="text-zinc-500 font-mono">Jan 15, 2025</span>
            </div>

            <div className="px-4 py-2 flex items-center justify-between text-xs">
              <span className="text-zinc-400 flex items-center gap-1.5">Agency Workspace <Lock className="w-3 h-3 text-zinc-600" /></span>
              <span className="text-zinc-300 font-semibold">upQue Events LLC</span>
            </div>
          </div>
        </div>

        {/* Right Table: Contact, Quick Digest & Password */}
        <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-400" /> Contact, Alerts & Security
            </span>
            <Link href="/dashboard/settings/security" className="text-[10.5px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5">
              Full Security <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="divide-y divide-white/5">
            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Contact & Scheduling
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">Mobile Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={e => handlePhone(e.target.value)}
                className="w-48 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">Timezone</label>
              <select
                value={timezone}
                onChange={e => handleTimezone(e.target.value)}
                className="w-48 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="America/New_York">Eastern Time (ET)</option>
                <option value="America/Chicago">Central Time (CT)</option>
                <option value="America/Denver">Mountain Time (MT)</option>
                <option value="America/Los_Angeles">Pacific Time (PT)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>

            <div className="px-4 py-2 flex items-center justify-between text-xs">
              <span className="text-zinc-400 flex items-center gap-1.5">Login Email <Lock className="w-3 h-3 text-zinc-600" /></span>
              <span className="text-zinc-400 font-mono truncate max-w-[200px]">{userEmail || 'planner-dev@upque.app'}</span>
            </div>

            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500 flex items-center justify-between">
              <span className="flex items-center gap-1"><Bell className="w-3 h-3 text-amber-400" /> Digest & Day-Of Alerts</span>
              <Link href="/dashboard/settings/notifications" className="text-[9.5px] text-indigo-400 hover:text-indigo-300 normal-case font-bold">
                All Channels →
              </Link>
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-zinc-300">Daily Morning Email Digest</p>
                <p className="text-[10px] text-zinc-500">Summary of tasks & event activity</p>
              </div>
              <Toggle value={emailDigest} onChange={v => handleToggle(setEmailDigest, v)} />
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-zinc-300">SMS Day-of Live Event Alerts</p>
                <p className="text-[10px] text-zinc-500">Real-time texts during live shows</p>
              </div>
              <Toggle value={smsAlerts} onChange={v => handleToggle(setSmsAlerts, v)} />
            </div>

            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500 flex items-center gap-1">
              <Shield className="w-3 h-3 text-rose-400" /> Quick Password Update
            </div>

            <div className="px-4 py-2.5">
              <button
                onClick={() => setShowPwPanel(!showPwPanel)}
                className="flex items-center justify-between w-full text-left text-xs font-bold text-zinc-300 hover:text-white"
              >
                <span className="flex items-center gap-2"><Lock className="w-3.5 h-3.5 text-indigo-400" /> Change Account Password</span>
                <ChevronRight className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${showPwPanel ? 'rotate-90' : ''}`} />
              </button>

              {showPwPanel && (
                <div className="pt-2.5 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="password"
                      value={currentPw}
                      onChange={e => setCurrentPw(e.target.value)}
                      placeholder="Current password"
                      className="bg-black/40 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                    <div className="relative">
                      <input
                        type={showNewPw ? 'text' : 'password'}
                        value={newPw}
                        onChange={e => setNewPw(e.target.value)}
                        placeholder="New (min 8 chars)"
                        className="w-full bg-black/40 border border-white/10 rounded-lg pl-3 pr-7 py-1.5 text-xs text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPw(!showNewPw)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500"
                      >
                        {showNewPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  {pwError && (
                    <p className="flex items-center gap-1 text-[10.5px] text-rose-400">
                      <AlertTriangle className="w-3 h-3" />{pwError}
                    </p>
                  )}
                  <button
                    onClick={handlePasswordChange}
                    disabled={pwSaving}
                    className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all"
                  >
                    {pwSaving ? 'Updating…' : 'Save New Password'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
