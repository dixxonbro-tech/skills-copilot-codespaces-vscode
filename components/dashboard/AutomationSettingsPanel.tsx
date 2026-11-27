'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Calendar, MessageSquare, DollarSign, Package, Users, TrendingUp,
  Zap, ChevronDown, ChevronRight,
} from 'lucide-react';
import { useState } from 'react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { useAppStore, AutomationSection, AutomationSectionConfig } from '@/lib/store';

// ── Icon map (keyed by the icon string stored in the section config) ───────────

const SECTION_ICONS: Record<string, React.ElementType> = {
  Calendar,
  MessageSquare,
  DollarSign,
  Package,
  Users,
  TrendingUp,
};

// ── Section colour map ────────────────────────────────────────────────────────

const SECTION_COLORS: Record<AutomationSection, { accent: string; bg: string; ring: string }> = {
  events:         { accent: 'text-indigo-400',  bg: 'bg-indigo-500/10',  ring: 'ring-indigo-500/30' },
  communications: { accent: 'text-blue-400',    bg: 'bg-blue-500/10',    ring: 'ring-blue-500/30' },
  financials:     { accent: 'text-emerald-400', bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/30' },
  vendors:        { accent: 'text-amber-400',   bg: 'bg-amber-500/10',   ring: 'ring-amber-500/30' },
  staff:          { accent: 'text-purple-400',  bg: 'bg-purple-500/10',  ring: 'ring-purple-500/30' },
  crm:            { accent: 'text-rose-400',    bg: 'bg-rose-500/10',    ring: 'ring-rose-500/30' },
};

// ── Toggle pill ───────────────────────────────────────────────────────────────

function Toggle({ enabled, onToggle, size = 'md' }: { enabled: boolean; onToggle: () => void; size?: 'sm' | 'md' }) {
  const track = size === 'sm' ? 'w-8 h-4' : 'w-11 h-6';
  const knob  = size === 'sm' ? 'w-3 h-3'  : 'w-4 h-4';
  const tx    = size === 'sm' ? (enabled ? 'translate-x-4' : 'translate-x-0.5') : (enabled ? 'translate-x-5' : 'translate-x-1');

  return (
    <button
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
      className={`relative inline-flex items-center rounded-full transition-colors duration-200 focus:outline-none ${track} ${
        enabled ? 'bg-indigo-600' : 'bg-zinc-700'
      }`}
      aria-checked={enabled}
      role="switch"
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 700, damping: 30 }}
        className={`inline-block rounded-full bg-white shadow ${knob} ${tx}`}
      />
    </button>
  );
}

// ── Section row ───────────────────────────────────────────────────────────────

function SectionRow({ section }: { section: AutomationSectionConfig }) {
  const { toggleSection, toggleAutomation } = useAppStore();
  const [expanded, setExpanded] = useState(false);
  const Icon = SECTION_ICONS[section.icon] ?? Zap;
  const colors = SECTION_COLORS[section.id];

  const enabledCount = section.automations.filter((a) => a.enabled).length;
  const totalCount   = section.automations.length;

  return (
    <div className={`rounded-2xl border transition-colors ${
      section.enabled
        ? 'border-white/10 bg-white/[0.03]'
        : 'border-white/5 bg-black/20 opacity-60'
    }`}>
      {/* Section header */}
      <div
        onClick={() => setExpanded(!expanded)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(!expanded); } }}
        className="w-full flex items-center gap-3 p-4 text-left group cursor-pointer"
      >
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${colors.bg}`}>
          <Icon className={`w-4 h-4 ${colors.accent}`} />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white">{section.label}</p>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            {section.enabled
              ? `${enabledCount} of ${totalCount} automations active`
              : 'Section paused — all automations disabled'}
          </p>
        </div>

        {/* Section master toggle */}
        <div onClick={(e) => e.stopPropagation()}>
          <Toggle enabled={section.enabled} onToggle={() => toggleSection(section.id)} />
        </div>

        {/* Expand chevron */}
        <motion.div animate={{ rotate: expanded ? 90 : 0 }} transition={{ duration: 0.18 }}>
          <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
        </motion.div>
      </div>

      {/* Automation items */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-white/5 divide-y divide-white/5">
              {section.automations.map((automation) => (
                <div key={automation.id} className="flex items-start gap-3 px-4 py-3 hover:bg-white/5 transition-colors">
                  <div className="flex-1 min-w-0 pt-0.5">
                    <p className={`text-sm font-medium transition-colors ${
                      !section.enabled || !automation.enabled ? 'text-zinc-500' : 'text-zinc-200'
                    }`}>
                      {automation.label}
                    </p>
                    <p className="text-[11px] text-zinc-600 mt-0.5 leading-relaxed">{automation.description}</p>
                  </div>
                  <div className="shrink-0 pt-0.5">
                    <Toggle
                      size="sm"
                      enabled={section.enabled && automation.enabled}
                      onToggle={() => toggleAutomation(section.id, automation.id)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Panel ─────────────────────────────────────────────────────────────────────

export default function AutomationSettingsPanel() {
  const { isAutomationPanelOpen, setAutomationPanelOpen, iQueAutomations } = useAppStore();
  const { DEFAULT_AUTOMATIONS } = require('@/lib/store');

  const sections = Object.values(iQueAutomations || DEFAULT_AUTOMATIONS) as AutomationSectionConfig[];
  const activeCount = sections.filter((s) => s.enabled).length;

  return (
    <AnimatePresence>
      {isAutomationPanelOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAutomationPanelOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />

          {/* Drawer */}
          <motion.aside
            key="panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 38 }}
            className="fixed top-0 right-0 h-full w-full max-w-md bg-[#0d0d0f] border-l border-white/10 z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10 bg-white/[0.02] shrink-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/15 flex items-center justify-center">
                <LogoIcon className="w-5 h-5 text-indigo-400" />
              </div>
              <div className="flex-1">
                <h2 className="text-base font-bold text-white">iQue Automation Settings</h2>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  {activeCount} of {sections.length} sections active
                </p>
              </div>
              <button
                onClick={() => setAutomationPanelOpen(false)}
                className="p-2 rounded-xl hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Info banner */}
            <div className="mx-6 mt-4 mb-2 px-4 py-3 rounded-xl bg-indigo-500/8 border border-indigo-500/15 flex items-start gap-3 shrink-0">
              <Zap className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Toggle sections or individual automations. Disabled automations switch to{' '}
                <span className="text-zinc-200 font-medium">manual mode</span> — iQue will still surface suggestions,
                but won't act automatically.
              </p>
            </div>

            {/* Sections list */}
            <div className="flex-1 overflow-y-auto px-6 py-3 space-y-3">
              {sections.map((section) => (
                <SectionRow key={section.id} section={section} />
              ))}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-white/10 bg-black/20 shrink-0">
              <p className="text-[10px] text-zinc-600 text-center uppercase tracking-widest font-bold">
                Mastermind-only control plane
              </p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
