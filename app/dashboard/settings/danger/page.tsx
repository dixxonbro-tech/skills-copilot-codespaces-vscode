'use client';

import { useState, Fragment } from 'react';
import { AlertTriangle, RotateCcw, KeyRound, Trash2, UserX, Archive, ShieldAlert, Database } from 'lucide-react';
import { useAppStore } from '@/lib/store';

interface DangerAction {
  id: string;
  group: string;
  label: string;
  description: string;
  severity: 'Reversible' | 'Confirmation Required' | 'Irreversible';
  confirmToken?: string;
  buttonLabel: string;
  icon: React.ElementType;
}

const DANGER_ACTIONS: DangerAction[] = [
  {
    id: 'flush_cache',
    group: 'Local Cache & Sandbox',
    label: 'Flush Offline IndexedDB & Sync Queue',
    description: 'Clears locally cached events and forces a fresh pull from cloud storage.',
    severity: 'Reversible',
    buttonLabel: 'Flush Cache',
    icon: Database,
  },
  {
    id: 'reset_demo',
    group: 'Local Cache & Sandbox',
    label: 'Reset Demo Events & Sample Roster',
    description: 'Restores default demo weddings, corporate summits, and sample vendor data.',
    severity: 'Reversible',
    buttonLabel: 'Reset Demo Data',
    icon: RotateCcw,
  },
  {
    id: 'reset_automations',
    group: 'Data & Access Reset',
    label: 'Reset iQue Automations to Factory Defaults',
    description: 'Restores all 6 automation sections and confidence thresholds (85%) to default.',
    severity: 'Confirmation Required',
    buttonLabel: 'Reset Automations',
    icon: RotateCcw,
  },
  {
    id: 'revoke_keys',
    group: 'Data & Access Reset',
    label: 'Revoke All API Keys & Webhook Secrets',
    description: 'Immediately invalidates active API tokens and rotates all webhook signing secrets.',
    severity: 'Confirmation Required',
    confirmToken: 'REVOKE',
    buttonLabel: 'Revoke Keys',
    icon: KeyRound,
  },
  {
    id: 'transfer_owner',
    group: 'Ownership & Account Termination',
    label: 'Transfer Mastermind Agency Ownership',
    description: 'Reassign primary billing and Mastermind control to another verified coordinator.',
    severity: 'Confirmation Required',
    confirmToken: 'TRANSFER',
    buttonLabel: 'Transfer Ownership',
    icon: UserX,
  },
  {
    id: 'archive_agency',
    group: 'Ownership & Account Termination',
    label: 'Hibernate / Archive Agency Workspace',
    description: 'Pauses all active automations, booking widgets, and client portals while preserving data.',
    severity: 'Confirmation Required',
    confirmToken: 'ARCHIVE',
    buttonLabel: 'Archive Workspace',
    icon: Archive,
  },
  {
    id: 'delete_agency',
    group: 'Ownership & Account Termination',
    label: 'Permanently Delete Agency & All Records',
    description: 'Erases all events, timelines, financial ledgers, and staff records after 14-day grace period.',
    severity: 'Irreversible',
    confirmToken: 'DELETE',
    buttonLabel: 'Delete Agency',
    icon: Trash2,
  },
];

const SEVERITY_BADGE: Record<DangerAction['severity'], string> = {
  'Reversible':            'text-amber-400 bg-amber-500/10 border-amber-500/25',
  'Confirmation Required': 'text-orange-400 bg-orange-500/10 border-orange-500/25',
  'Irreversible':          'text-red-400 bg-red-500/15 border-red-500/35',
};

export default function DangerPage() {
  const { addToast } = useAppStore();
  const [armedId, setArmedId] = useState<string | null>(null);
  const [confirmInput, setConfirmInput] = useState('');

  const groups = [...new Set(DANGER_ACTIONS.map(a => a.group))];

  const handleExecute = (action: DangerAction) => {
    if (action.confirmToken && armedId !== action.id) {
      setArmedId(action.id);
      setConfirmInput('');
      return;
    }
    if (action.confirmToken && confirmInput !== action.confirmToken) {
      addToast(`Please type ${action.confirmToken} to confirm.`, 'error');
      return;
    }
    setArmedId(null);
    setConfirmInput('');
    addToast(`✅ Executed: ${action.label}`, 'info');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2 leading-tight">
            <AlertTriangle className="w-5 h-5 text-red-400" /> Danger Zone
          </h1>
          <p className="text-xs text-zinc-500">High-impact workspace resets, credential revocation, ownership transfer, and account termination.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-500/25 text-[11px] font-bold text-red-300 self-start sm:self-auto">
          <ShieldAlert className="w-3.5 h-3.5 text-red-400" /> Mastermind Audit Logging Active
        </span>
      </div>

      {/* Role-Permissions-style Compact Action Matrix */}
      <div className="overflow-x-auto rounded-2xl border border-red-500/20 bg-[#0b0b10]">
        <table className="w-full min-w-[620px]">
          <thead className="border-b border-white/10 bg-red-500/[0.04]">
            <tr>
              <th className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400">Operation</th>
              <th className="px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400 w-44">Impact Scope</th>
              <th className="px-4 py-2.5 text-right text-[10px] font-black uppercase tracking-widest text-zinc-400 w-72">Execution Control</th>
            </tr>
          </thead>
          <tbody>
            {groups.map(group => (
              <Fragment key={group}>
                <tr className="border-t border-white/5 bg-white/[0.02]">
                  <td colSpan={3} className="px-4 py-1 text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                    {group}
                  </td>
                </tr>
                {DANGER_ACTIONS.filter(a => a.group === group).map(action => {
                  const Icon = action.icon;
                  const isArmed = armedId === action.id;
                  return (
                    <tr key={action.id} className="border-t border-white/5 hover:bg-white/[0.015] transition-colors">
                      <td className="px-4 py-2.5">
                        <div className="flex items-start gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0 mt-0.5">
                            <Icon className="w-3.5 h-3.5 text-red-400" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-200">{action.label}</p>
                            <p className="text-[11px] text-zinc-500 leading-snug">{action.description}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`inline-block text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${SEVERITY_BADGE[action.severity]}`}>
                          {action.severity}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {isArmed ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <input
                              type="text"
                              value={confirmInput}
                              onChange={e => setConfirmInput(e.target.value)}
                              placeholder={`Type ${action.confirmToken}`}
                              className="w-28 bg-black/60 border border-red-500/40 rounded-lg px-2.5 py-1 text-[11px] font-mono text-white placeholder:text-zinc-600 focus:outline-none"
                              autoFocus
                            />
                            <button
                              onClick={() => handleExecute(action)}
                              className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold transition-all"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setArmedId(null)}
                              className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 text-[11px] font-bold"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleExecute(action)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                              action.severity === 'Irreversible'
                                ? 'bg-red-500/15 hover:bg-red-500/25 border-red-500/35 text-red-300'
                                : 'bg-white/5 hover:bg-red-500/10 border-white/10 hover:border-red-500/25 text-zinc-300 hover:text-red-300'
                            }`}
                          >
                            {action.buttonLabel}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
