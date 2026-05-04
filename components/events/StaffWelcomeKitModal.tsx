'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Crown, Edit3, Eye, Shield, Sparkles, Send, Package } from 'lucide-react';
import { useState } from 'react';
import {
  WELCOME_KIT_TEMPLATES, STAFF_PERMISSIONS,
  type StaffPermission, type WelcomeKitTemplate, type WelcomeKitConfig, type PermissionConfig,
} from '@/lib/eventPipeline';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  staffName: string;
  staffRole: string;
  onConfirm: (permission: StaffPermission, kit: WelcomeKitTemplate) => void;
}

const permIcons: Record<StaffPermission, typeof Edit3> = {
  event_editor: Edit3,
  assistant: Shield,
  view_only: Eye,
};

export default function StaffWelcomeKitModal({ isOpen, onClose, staffName, staffRole, onConfirm }: Props) {
  const [selectedPerm, setSelectedPerm] = useState<StaffPermission>('view_only');
  const [selectedKit, setSelectedKit] = useState<WelcomeKitTemplate>('basic');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    setSending(true);
    await new Promise(r => setTimeout(r, 1200));
    onConfirm(selectedPerm, selectedKit);
    setSending(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60]" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="fixed inset-0 z-[61] flex items-center justify-center p-4 pointer-events-none">
            <div className="w-full max-w-2xl bg-[#111] border border-white/10 rounded-2xl shadow-2xl pointer-events-auto flex flex-col max-h-[90vh]">

              {/* Header */}
              <div className="p-6 border-b border-white/10 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                    <Package className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-white">Staff Welcome Kit</h2>
                    <p className="text-xs text-zinc-500">
                      Assigning <span className="text-indigo-400 font-bold">{staffName}</span> as {staffRole}
                    </p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-white transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 hide-scrollbar">

                {/* Permission Level */}
                <div>
                  <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3">
                    Event Access Level
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    {STAFF_PERMISSIONS.map((perm: PermissionConfig) => {
                      const Icon = permIcons[perm.id];
                      const active = selectedPerm === perm.id;
                      return (
                        <button
                          key={perm.id}
                          onClick={() => setSelectedPerm(perm.id)}
                          className={`relative p-4 rounded-xl border text-left transition-all ${
                            active
                              ? 'border-indigo-500/40 bg-indigo-500/10 ring-1 ring-indigo-500/20'
                              : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                          }`}
                        >
                          {active && (
                            <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center">
                              <Check className="w-3 h-3 text-white" strokeWidth={3} />
                            </div>
                          )}
                          <Icon className="w-5 h-5 mb-2" style={{ color: perm.color }} />
                          <p className="text-sm font-bold text-white mb-1">{perm.title}</p>
                          <p className="text-[10px] text-zinc-500 leading-relaxed">{perm.description}</p>
                          <div className="mt-3 space-y-1">
                            {perm.abilities.slice(0, 3).map(a => (
                              <div key={a} className="flex items-center gap-1.5 text-[9px] text-zinc-400">
                                <Check className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                                <span>{a}</span>
                              </div>
                            ))}
                            {perm.abilities.length > 3 && (
                              <p className="text-[9px] text-zinc-600">+{perm.abilities.length - 3} more</p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Welcome Kit Template */}
                <div>
                  <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3">
                    Welcome Kit Template
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    {WELCOME_KIT_TEMPLATES.map((kit: WelcomeKitConfig) => {
                      const active = selectedKit === kit.id;
                      return (
                        <button
                          key={kit.id}
                          onClick={() => setSelectedKit(kit.id)}
                          className={`relative p-4 rounded-xl border text-left transition-all ${
                            active
                              ? 'border-indigo-500/40 bg-indigo-500/10 ring-1 ring-indigo-500/20'
                              : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                          }`}
                        >
                          {active && (
                            <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center">
                              <Check className="w-3 h-3 text-white" strokeWidth={3} />
                            </div>
                          )}
                          {kit.id === 'premium' && (
                            <Crown className="w-4 h-4 text-amber-400 mb-2" />
                          )}
                          {kit.id === 'editable' && (
                            <Edit3 className="w-4 h-4 text-blue-400 mb-2" />
                          )}
                          {kit.id === 'basic' && (
                            <Package className="w-4 h-4 text-zinc-400 mb-2" />
                          )}
                          <p className="text-sm font-bold text-white mb-1">{kit.title}</p>
                          {kit.price !== null && (
                            <span className="text-[9px] font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded mb-1 inline-block">
                              ${(kit.price / 100).toFixed(2)}
                            </span>
                          )}
                          <p className="text-[10px] text-zinc-500 leading-relaxed mt-1">{kit.description}</p>
                          <div className="mt-2 space-y-1">
                            {kit.features.slice(0, 3).map(f => (
                              <div key={f} className="flex items-center gap-1.5 text-[9px] text-zinc-400">
                                <Check className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                                <span>{f}</span>
                              </div>
                            ))}
                            {kit.features.length > 3 && (
                              <p className="text-[9px] text-zinc-600">+{kit.features.length - 3} more</p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-white/10 shrink-0 flex items-center justify-between bg-black/20">
                <button onClick={onClose} className="px-4 py-2 text-xs font-bold text-zinc-400 hover:text-white transition-colors">
                  Cancel
                </button>
                <button
                  onClick={handleSend}
                  disabled={sending}
                  className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-indigo-500/20"
                >
                  {sending ? (
                    <><Sparkles className="w-4 h-4 animate-spin" />Generating Kit…</>
                  ) : (
                    <><Send className="w-4 h-4" />Assign & Send Kit</>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
