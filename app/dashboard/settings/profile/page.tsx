'use client';

/**
 * /dashboard/settings/profile
 *
 * Universal profile settings page — accessible to ALL roles.
 * What each role can edit:
 *
 * COORDINATOR / DJ / VENDOR (self-editable):
 *   - Profile photo (avatar upload)
 *   - Display nickname
 *   - Contact phone number
 *   - Notification preferences
 *   - Password change (handled separately)
 *
 * READ-ONLY for non-Mastermind (editable only by agency Mastermind):
 *   - Full legal name
 *   - Start / hire date
 *   - Position / title
 *   - Agency name
 *
 * MASTERMIND (can edit everything):
 *   - All of the above + legal name, hire date, position
 *
 * Save flow:
 *   1. Edit field → amber "unsaved" dot appears on changed field
 *   2. Click "Save Changes" → ConfirmSaveModal opens
 *   3. Confirm → supabase.from('profiles').update(...) → success toast
 */

import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera, User, Phone, Bell, Lock, ChevronRight, Check,
  AlertTriangle, X, Save, Eye, EyeOff, Shield,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { getSupabase } from '@/lib/supabase';
import Link from 'next/link';

// ── Confirm-save modal ────────────────────────────────────────────────────────
function ConfirmSaveModal({
  open,
  onConfirm,
  onCancel,
  saving,
}: {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  saving: boolean;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={onCancel}
          />
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm bg-[#111118] border border-white/15 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                <Save className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Save Changes?</h3>
                <p className="text-[11px] text-zinc-500">Your profile will be updated on Zyntune.</p>
              </div>
            </div>
            <p className="text-sm text-zinc-400 mb-6">
              Confirm to save your changes. This will update your profile across all connected devices.
            </p>
            <div className="flex gap-3">
              <button
                onClick={onCancel}
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 text-sm font-bold transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {saving ? (
                  <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving…</>
                ) : (
                  <><Check className="w-3.5 h-3.5" /> Confirm & Save</>
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Field wrapper with unsaved indicator ─────────────────────────────────────
function FieldRow({
  label,
  desc,
  dirty,
  locked,
  lockedReason,
  children,
}: {
  label: string;
  desc?: string;
  dirty?: boolean;
  locked?: boolean;
  lockedReason?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-3 py-5 border-b border-white/5 last:border-0">
      <div className="sm:w-48 shrink-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-white">{label}</p>
          {dirty && (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" title="Unsaved change" />
          )}
          {locked && (
            <Lock className="w-3 h-3 text-zinc-600" title={lockedReason} />
          )}
        </div>
        {desc && <p className="text-[11px] text-zinc-600 mt-0.5">{desc}</p>}
        {locked && lockedReason && (
          <p className="text-[10px] text-zinc-700 mt-1">{lockedReason}</p>
        )}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

// ── Read-only display field ───────────────────────────────────────────────────
function LockedField({ value }: { value: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-black/30 border border-white/5 rounded-xl text-zinc-500 text-sm cursor-not-allowed select-none">
      <Lock className="w-3.5 h-3.5 text-zinc-700 shrink-0" />
      {value}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ProfileSettingsPage() {
  const { role, addToast } = useAppStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const isMastermind = role === 'Mastermind';

  // Profile state
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [nickname, setNickname] = useState('Alex R.');
  const [phone, setPhone] = useState('(555) 123-4567');
  const [emailDigest, setEmailDigest] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [legalName, setLegalName] = useState('Alexander Rodriguez');

  // Dirty tracking
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const markDirty = (field: string) => setDirty(prev => new Set([...prev, field]));

  // Password state
  const [showPwPanel, setShowPwPanel] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);

  // Save flow
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleAvatarPick = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    markDirty('avatar');
  }, []);

  const handleSaveRequest = () => {
    if (dirty.size === 0 && !avatarFile) {
      addToast('No changes to save.', 'info');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    setSaving(true);
    try {
      // In production: upload avatar to Supabase Storage, then update profiles table
      // For now: simulate a save
      await new Promise(res => setTimeout(res, 1200));

      // Reset dirty state
      setDirty(new Set());
      setAvatarFile(null);
      setConfirmOpen(false);
      addToast('✅ Profile saved successfully!', 'success');
    } catch {
      addToast('Failed to save profile. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!newPw || newPw.length < 8) {
      addToast('New password must be at least 8 characters.', 'error');
      return;
    }
    try {
      const supabase = getSupabase();
      const { error } = await supabase.auth.updateUser({ password: newPw });
      if (error) throw error;
      addToast('🔒 Password updated successfully!', 'success');
      setCurrentPw(''); setNewPw(''); setShowPwPanel(false);
    } catch (e: unknown) {
      addToast(e instanceof Error ? e.message : 'Password update failed.', 'error');
    }
  };

  const hasDirtyChanges = dirty.size > 0 || !!avatarFile;

  return (
    <>
      <ConfirmSaveModal
        open={confirmOpen}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmOpen(false)}
        saving={saving}
      />

      <div className="max-w-2xl mx-auto space-y-8 pb-20">

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Account</p>
            <h1 className="text-2xl font-black text-white">Profile Settings</h1>
            <p className="text-sm text-zinc-500 mt-1">
              {isMastermind
                ? 'Edit your full profile and account details.'
                : 'Edit your personal preferences and contact info.'}
            </p>
          </div>
          {hasDirtyChanges && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              Unsaved changes
            </div>
          )}
        </div>

        {/* Avatar section */}
        <motion.section
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
        >
          <h2 className="text-sm font-bold text-white mb-5 flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-400" /> Profile Photo
          </h2>

          <div className="flex items-center gap-6">
            {/* Avatar preview */}
            <div className="relative shrink-0">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-xl shadow-indigo-500/20">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-black text-white">AR</span>
                )}
              </div>
              {dirty.has('avatar') && (
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 border-2 border-[#0d0d14] animate-pulse" />
              )}
            </div>

            <div className="space-y-3">
              <p className="text-xs text-zinc-500 leading-relaxed">
                Upload a photo to personalize your profile. JPG, PNG, or WebP — max 5MB.
              </p>
              <div className="flex gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarPick}
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-500/20"
                >
                  <Camera className="w-3.5 h-3.5" /> Upload Photo
                </button>
                {avatarPreview && (
                  <button
                    onClick={() => { setAvatarPreview(null); setAvatarFile(null); setDirty(prev => { const n = new Set(prev); n.delete('avatar'); return n; }); }}
                    className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 rounded-xl text-xs font-bold transition-all"
                  >
                    <X className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.section>

        {/* Personal info */}
        <motion.section
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
        >
          <h2 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
            <User className="w-4 h-4 text-blue-400" /> Personal Info
          </h2>
          <p className="text-[11px] text-zinc-600 mb-5">
            {isMastermind ? 'All fields editable.' : 'Fields marked with a lock can only be edited by your Mastermind.'}
          </p>

          <div>
            {/* Legal name — locked for non-mastermind */}
            <FieldRow
              label="Full Name"
              desc="Legal name on file"
              locked={!isMastermind}
              lockedReason="Editable by agency Mastermind only"
            >
              {isMastermind ? (
                <input
                  type="text"
                  value={legalName}
                  onChange={e => { setLegalName(e.target.value); markDirty('legalName'); }}
                  className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors"
                />
              ) : (
                <LockedField value="Alexander Rodriguez" />
              )}
            </FieldRow>

            {/* Nickname — always editable */}
            <FieldRow label="Nickname" desc="Shown in the app and to teammates" dirty={dirty.has('nickname')}>
              <input
                type="text"
                value={nickname}
                onChange={e => { setNickname(e.target.value); markDirty('nickname'); }}
                className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors"
                placeholder="e.g. Alex"
              />
            </FieldRow>

            {/* Position — locked */}
            <FieldRow
              label="Position / Title"
              locked={!isMastermind}
              lockedReason="Set by agency Mastermind"
            >
              {isMastermind ? (
                <input type="text" defaultValue="Lead Coordinator" className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors" />
              ) : (
                <LockedField value={role} />
              )}
            </FieldRow>

            {/* Hire date — locked */}
            <FieldRow label="Start Date" locked={!isMastermind} lockedReason="Set by agency Mastermind">
              <LockedField value="January 15, 2025" />
            </FieldRow>

            {/* Agency — always locked */}
            <FieldRow label="Agency" locked lockedReason="Contact support to change agency">
              <LockedField value="Eventlyn AI" />
            </FieldRow>
          </div>
        </motion.section>

        {/* Contact */}
        <motion.section
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
        >
          <h2 className="text-sm font-bold text-white mb-5 flex items-center gap-2">
            <Phone className="w-4 h-4 text-emerald-400" /> Contact Info
          </h2>
          <div>
            <FieldRow label="Phone Number" desc="Used for day-of alerts and SMS" dirty={dirty.has('phone')}>
              <input
                type="tel"
                value={phone}
                onChange={e => { setPhone(e.target.value); markDirty('phone'); }}
                className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors"
                placeholder="(555) 000-0000"
              />
            </FieldRow>
            <FieldRow label="Email" desc="Login email — change via Security" locked lockedReason="Change via Security settings">
              <LockedField value="dixxonbro@gmail.com" />
            </FieldRow>
          </div>
        </motion.section>

        {/* Notification preferences */}
        <motion.section
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
        >
          <h2 className="text-sm font-bold text-white mb-5 flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-400" /> Notifications
          </h2>
          <div className="space-y-4">
            {[
              { label: 'Daily email digest', desc: 'Summary of tasks and event activity each morning', value: emailDigest, setter: setEmailDigest, field: 'emailDigest' },
              { label: 'SMS day-of alerts',  desc: 'Text messages for real-time timeline and vendor updates', value: smsAlerts, setter: setSmsAlerts, field: 'smsAlerts' },
            ].map(({ label, desc, value, setter, field }) => (
              <div key={field} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-white">{label}</p>
                    {dirty.has(field) && <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />}
                  </div>
                  <p className="text-[11px] text-zinc-600 mt-0.5">{desc}</p>
                </div>
                <button
                  onClick={() => { setter(!value); markDirty(field); }}
                  className={`relative w-11 h-6 rounded-full transition-all shrink-0 ${value ? 'bg-indigo-600' : 'bg-zinc-700'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Password / Security */}
        <motion.section
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-rose-400" /> Security
            </h2>
            <Link
              href="/dashboard/settings/security"
              className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
            >
              Full security settings <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          <button
            onClick={() => setShowPwPanel(!showPwPanel)}
            className="flex items-center justify-between w-full px-4 py-3 bg-black/30 border border-white/5 hover:border-white/10 rounded-xl transition-all group text-left"
          >
            <div className="flex items-center gap-3">
              <Lock className="w-4 h-4 text-zinc-500" />
              <div>
                <p className="text-sm font-semibold text-white">Change Password</p>
                <p className="text-[10px] text-zinc-600">Last changed: never</p>
              </div>
            </div>
            <ChevronRight className={`w-4 h-4 text-zinc-600 transition-transform ${showPwPanel ? 'rotate-90' : ''}`} />
          </button>

          <AnimatePresence>
            {showPwPanel && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="pt-4 space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5 block">Current Password</label>
                    <input
                      type="password"
                      value={currentPw}
                      onChange={e => setCurrentPw(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none"
                      placeholder="••••••••"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5 block">New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPw ? 'text' : 'password'}
                        value={newPw}
                        onChange={e => setNewPw(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 pr-10 text-sm text-zinc-200 focus:outline-none"
                        placeholder="Min. 8 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPw(!showNewPw)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-400"
                      >
                        {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {newPw && newPw.length < 8 && (
                      <p className="text-[10px] text-rose-400 flex items-center gap-1 mt-1">
                        <AlertTriangle className="w-3 h-3" /> At least 8 characters required
                      </p>
                    )}
                  </div>
                  <button
                    onClick={handlePasswordChange}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
                  >
                    Update Password
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* Save footer */}
        <div className="sticky bottom-6 z-10">
          <motion.div
            initial={false}
            animate={hasDirtyChanges ? { opacity: 1, y: 0 } : { opacity: 0, y: 16, pointerEvents: 'none' }}
            className="flex items-center justify-between px-6 py-4 bg-[#111118]/95 backdrop-blur-md border border-white/15 rounded-2xl shadow-2xl"
          >
            <p className="text-sm text-zinc-400">
              <span className="text-amber-400 font-bold">{dirty.size + (avatarFile ? 1 : 0)}</span> unsaved change{(dirty.size + (avatarFile ? 1 : 0)) !== 1 ? 's' : ''}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => { setDirty(new Set()); setAvatarPreview(null); setAvatarFile(null); }}
                className="px-4 py-2 text-sm text-zinc-500 hover:text-zinc-300 font-medium transition-colors"
              >
                Discard
              </button>
              <button
                onClick={handleSaveRequest}
                className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/25"
              >
                <Save className="w-3.5 h-3.5" /> Save Changes
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </>
  );
}
