'use client';

import { useState, Fragment } from 'react';
import { Eye, Lock, Save, RotateCcw } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { PlanGate } from '@/components/billing/PlanGate';

type RoleName = 'Mastermind' | 'Coordinator' | 'DJ' | 'Client' | 'Vendor';

const FEATURES = [
  { id: 'view_events',      label: 'View Events',           group: 'Events' },
  { id: 'edit_events',      label: 'Edit Events',           group: 'Events' },
  { id: 'delete_events',    label: 'Delete Events',         group: 'Events' },
  { id: 'view_guests',      label: 'View Guest List',       group: 'Guests' },
  { id: 'edit_guests',      label: 'Edit Guest List',       group: 'Guests' },
  { id: 'export_guests',    label: 'Export Guests (CSV)',   group: 'Guests' },
  { id: 'view_budget',      label: 'View Budget',           group: 'Budget' },
  { id: 'edit_budget',      label: 'Edit Budget',           group: 'Budget' },
  { id: 'view_vendors',     label: 'View Vendors',          group: 'Vendors' },
  { id: 'edit_vendors',     label: 'Edit Vendors',          group: 'Vendors' },
  { id: 'view_templates',   label: 'View Templates',        group: 'Templates' },
  { id: 'edit_templates',   label: 'Edit Templates',        group: 'Templates' },
  { id: 'view_crm',         label: 'View CRM / Leads',      group: 'CRM' },
  { id: 'edit_crm',         label: 'Edit CRM',              group: 'CRM' },
  { id: 'view_financials',  label: 'View Financials',       group: 'Finance' },
  { id: 'manage_staff',     label: 'Manage Staff',          group: 'Admin' },
  { id: 'access_settings',  label: 'Access Settings',       group: 'Admin' },
] as const;

type FeatureId = typeof FEATURES[number]['id'];
type PermMatrix = Record<RoleName, Record<FeatureId, boolean>>;

const FEATURE_MATRIX: PermMatrix = {
  Mastermind: Object.fromEntries(FEATURES.map(f => [f.id, true])) as Record<FeatureId, boolean>,
  Coordinator: Object.fromEntries(FEATURES.map(f => [f.id, !['delete_events', 'manage_staff'].includes(f.id)])) as Record<FeatureId, boolean>,
  DJ: Object.fromEntries(FEATURES.map(f => [f.id, ['view_events', 'view_guests'].includes(f.id)])) as Record<FeatureId, boolean>,
  Client: Object.fromEntries(FEATURES.map(f => [f.id, ['view_events', 'view_guests', 'view_budget'].includes(f.id)])) as Record<FeatureId, boolean>,
  Vendor: Object.fromEntries(FEATURES.map(f => [f.id, ['view_events'].includes(f.id)])) as Record<FeatureId, boolean>,
};

const ROLE_COLORS: Record<RoleName, string> = {
  Mastermind: 'text-indigo-400',
  Coordinator: 'text-emerald-400',
  DJ: 'text-purple-400',
  Client: 'text-amber-400',
  Vendor: 'text-blue-400',
};

const ROLES: RoleName[] = ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'];

export default function PermissionsPage() {
  return (
    <div className="max-w-6xl mx-auto">
      <PlanGate feature="staff_permissions">
        <PermissionsMatrix />
      </PlanGate>
    </div>
  );
}

function PermissionsMatrix() {
  const { addToast } = useAppStore();
  const [matrix, setMatrix] = useState<PermMatrix>(FEATURE_MATRIX);
  const [saved, setSaved] = useState(false);

  const toggle = (role: RoleName, feature: FeatureId) => {
    if (role === 'Mastermind') {
      addToast('Mastermind has all permissions locked.', 'info');
      return;
    }
    setMatrix(prev => ({
      ...prev,
      [role]: { ...prev[role], [feature]: !prev[role][feature] },
    }));
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    addToast('✅ Permission matrix saved.', 'success');
  };

  const handleReset = () => {
    setMatrix(FEATURE_MATRIX);
    addToast('Permissions reset to defaults.', 'info');
  };

  const groups = [...new Set(FEATURES.map(f => f.group))];

  return (
    <div className="space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <h1 className="text-xl font-black text-white leading-tight">Role Permissions</h1>
          <p className="text-xs text-zinc-500">Control what each role can see and do across upQue. Mastermind has full locked access.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Inline Legend */}
          <div className="flex items-center gap-3 text-[11px] text-zinc-500 bg-white/[0.02] border border-white/[0.07] px-3 py-1.5 rounded-xl">
            <span className="flex items-center gap-1"><Eye className="w-3 h-3 text-emerald-400" /> Allowed</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-white/5 border border-white/10 inline-flex items-center justify-center"><span className="w-1 h-1 rounded-full bg-zinc-600" /></span> Denied</span>
            <span className="flex items-center gap-1"><Lock className="w-3 h-3 text-indigo-400" /> Locked</span>
          </div>

          <button
            onClick={handleReset}
            className="px-3 py-1.5 rounded-xl text-xs font-bold border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-zinc-400 hover:text-white flex items-center gap-1.5 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>

          <button
            onClick={handleSave}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              saved ? 'bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            {saved ? 'Saved!' : 'Save Permissions'}
          </button>
        </div>
      </div>

      {/* Matrix Table — compact rows so entire matrix fits desktop screen */}
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0b10]">
        <table className="w-full min-w-[540px]">
          <thead className="border-b border-white/10 bg-white/[0.03]">
            <tr>
              <th className="px-4 py-2 text-left text-[10px] font-black uppercase tracking-widest text-zinc-500 w-44">Feature</th>
              {ROLES.map(role => (
                <th key={role} className={`px-2.5 py-2 text-center text-[10px] font-black uppercase tracking-widest ${ROLE_COLORS[role]}`}>
                  {role}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map(group => (
              <Fragment key={`group-${group}`}>
                <tr className="border-t border-white/5 bg-white/[0.02]">
                  <td colSpan={6} className="px-4 py-1 text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                    {group}
                  </td>
                </tr>
                {FEATURES.filter(f => f.group === group).map((feature) => (
                  <tr
                    key={feature.id}
                    className="border-t border-white/5 hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-1.5 text-xs text-zinc-300 font-medium">{feature.label}</td>
                    {ROLES.map(role => {
                      const hasPerm = matrix[role][feature.id];
                      const locked = role === 'Mastermind';
                      return (
                        <td key={role} className="px-2.5 py-1.5 text-center">
                          <button
                            onClick={() => toggle(role, feature.id)}
                            className={`w-6 h-6 rounded-md border flex items-center justify-center mx-auto transition-all ${
                              locked
                                ? 'bg-indigo-500/20 border-indigo-500/30 cursor-not-allowed'
                                : hasPerm
                                  ? 'bg-emerald-500/20 border-emerald-500/30 hover:bg-emerald-500/30'
                                  : 'bg-white/5 border-white/10 hover:bg-white/10'
                            }`}
                          >
                            {locked
                              ? <Lock className="w-3 h-3 text-indigo-400" />
                              : hasPerm
                                ? <Eye className="w-3 h-3 text-emerald-400" />
                                : <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
                            }
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
