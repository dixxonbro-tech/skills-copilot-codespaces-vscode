'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Eye, Edit3, UserCheck, Lock, Unlock, Save } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { PlanGate } from '@/components/billing/PlanGate';

type RoleName = 'Mastermind' | 'Coordinator' | 'DJ' | 'Client' | 'Vendor';
type Feature = keyof typeof FEATURE_MATRIX[RoleName];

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
  { id: 'view_crm',         label: 'View CRM / Leads',     group: 'CRM' },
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

/**
 * Staff roles & permissions is an A1 capability, so the whole page sits behind
 * the plan gate. SP1 customers get the upgrade prompt instead of a matrix they
 * cannot use.
 */
export default function PermissionsPage() {
  return (
    <div className="max-w-5xl mx-auto pb-20">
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
    if (role === 'Mastermind') { addToast('Mastermind has all permissions locked.', 'info'); return; }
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

  const groups = [...new Set(FEATURES.map(f => f.group))];

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-2xl font-black text-white">Role Permissions</h1>
        <p className="text-sm text-zinc-500 mt-1">Control what each role can see and do across upQue. Mastermind has full access and cannot be restricted.</p>
      </div>

      {/* Matrix Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[700px]">
          <thead className="border-b border-white/10 bg-white/3">
            <tr>
              <th className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest text-zinc-500 w-48">Feature</th>
              {ROLES.map(role => (
                <th key={role} className={`px-3 py-3 text-center text-[10px] font-black uppercase tracking-widest ${ROLE_COLORS[role]}`}>
                  {role}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map(group => (
              <>
                <tr key={`group-${group}`} className="border-t border-white/5 bg-white/2">
                  <td colSpan={6} className="px-4 py-2 text-[10px] font-black uppercase tracking-widest text-zinc-600">{group}</td>
                </tr>
                {FEATURES.filter(f => f.group === group).map((feature, i) => (
                  <motion.tr key={feature.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                    className="border-t border-white/5 hover:bg-white/2 transition-colors">
                    <td className="px-4 py-3 text-xs text-zinc-300 font-medium">{feature.label}</td>
                    {ROLES.map(role => {
                      const has = matrix[role][feature.id];
                      const locked = role === 'Mastermind';
                      return (
                        <td key={role} className="px-3 py-3 text-center">
                          <button
                            onClick={() => toggle(role, feature.id)}
                            className={`w-6 h-6 rounded-md border flex items-center justify-center mx-auto transition-all ${
                              locked
                                ? 'bg-indigo-500/20 border-indigo-500/30 cursor-not-allowed'
                                : has
                                  ? 'bg-emerald-500/20 border-emerald-500/30 hover:bg-emerald-500/30'
                                  : 'bg-white/5 border-white/10 hover:bg-white/10'
                            }`}
                          >
                            {locked
                              ? <Lock className="w-3 h-3 text-indigo-400" />
                              : has
                                ? <Eye className="w-3 h-3 text-emerald-400" />
                                : <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
                            }
                          </button>
                        </td>
                      );
                    })}
                  </motion.tr>
                ))}
              </>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 text-xs text-zinc-500">
        <span className="flex items-center gap-1.5"><Eye className="w-3.5 h-3.5 text-emerald-400" /> Allowed</span>
        <span className="flex items-center gap-1.5"><div className="w-3.5 h-3.5 rounded bg-white/5 border border-white/10 flex items-center justify-center"><div className="w-1.5 h-1.5 rounded-full bg-zinc-700" /></div> Denied</span>
        <span className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-indigo-400" /> Locked (Mastermind)</span>
      </div>

      <button onClick={handleSave}
        className={`px-6 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${saved ? 'bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'}`}>
        <Save className="w-4 h-4" />{saved ? 'Saved!' : 'Save Permissions'}
      </button>
    </div>
  );
}
