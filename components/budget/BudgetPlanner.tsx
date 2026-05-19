'use client';

import { useState } from 'react';
import { Plus, ChevronDown, ChevronUp, Trash2, Edit2, Check, X, DollarSign, TrendingUp, AlertCircle } from 'lucide-react';

export interface BudgetLineItem {
  id: string;
  name: string;
  estimated: number;
  actual: number;
  vendor?: string;
  notes?: string;
  paid: boolean;
  lockedBy?: 'coordinator' | 'client';
}

export interface BudgetCategory {
  id: string;
  name: string;
  icon: string;
  items: BudgetLineItem[];
  expanded: boolean;
}

const DEFAULT_CATEGORIES: BudgetCategory[] = [
  { id: 'venue', name: 'Venue', icon: '🏛️', expanded: true, items: [{ id: 'v1', name: 'Venue Rental', estimated: 0, actual: 0, paid: false }] },
  { id: 'catering', name: 'Catering & Food', icon: '🍽️', expanded: false, items: [{ id: 'c1', name: 'Catering Service', estimated: 0, actual: 0, paid: false }, { id: 'c2', name: 'Cake / Desserts', estimated: 0, actual: 0, paid: false }] },
  { id: 'bar', name: 'Bar & Beverages', icon: '🍾', expanded: false, items: [{ id: 'b1', name: 'Open Bar Package', estimated: 0, actual: 0, paid: false }] },
  { id: 'entertainment', name: 'Entertainment', icon: '🎵', expanded: false, items: [{ id: 'e1', name: 'DJ / Band', estimated: 0, actual: 0, paid: false }, { id: 'e2', name: 'Photo / Video', estimated: 0, actual: 0, paid: false }] },
  { id: 'decor', name: 'Florals & Décor', icon: '💐', expanded: false, items: [{ id: 'd1', name: 'Floral Arrangements', estimated: 0, actual: 0, paid: false }, { id: 'd2', name: 'Lighting & AV', estimated: 0, actual: 0, paid: false }] },
  { id: 'attire', name: 'Attire & Beauty', icon: '👗', expanded: false, items: [{ id: 'at1', name: 'Attire', estimated: 0, actual: 0, paid: false }, { id: 'at2', name: 'Hair & Makeup', estimated: 0, actual: 0, paid: false }] },
  { id: 'transport', name: 'Transportation', icon: '🚗', expanded: false, items: [{ id: 't1', name: 'Guest Shuttle', estimated: 0, actual: 0, paid: false }, { id: 't2', name: 'VIP Transport', estimated: 0, actual: 0, paid: false }] },
  { id: 'stationery', name: 'Stationery & Favors', icon: '✉️', expanded: false, items: [{ id: 's1', name: 'Invitations', estimated: 0, actual: 0, paid: false }, { id: 's2', name: 'Guest Favors', estimated: 0, actual: 0, paid: false }] },
  { id: 'staff', name: 'Staffing', icon: '👥', expanded: false, items: [{ id: 'st1', name: 'Event Coordinator', estimated: 0, actual: 0, paid: false }, { id: 'st2', name: 'Support Staff', estimated: 0, actual: 0, paid: false }] },
  { id: 'misc', name: 'Miscellaneous / Buffer', icon: '📦', expanded: false, items: [{ id: 'm1', name: 'Contingency Buffer (10%)', estimated: 0, actual: 0, paid: false }] },
];

function fmt(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

interface LineItemRowProps {
  item: BudgetLineItem;
  role: 'coordinator' | 'client';
  onUpdate: (updated: BudgetLineItem) => void;
  onDelete: () => void;
}

function LineItemRow({ item, role, onUpdate, onDelete }: LineItemRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);

  const canEdit = !item.lockedBy || item.lockedBy === role;

  const save = () => { onUpdate(draft); setEditing(false); };
  const cancel = () => { setDraft(item); setEditing(false); };

  if (editing) {
    return (
      <tr className="bg-white/5">
        <td className="px-4 py-2"><input className="w-full bg-zinc-800 border border-white/10 rounded px-2 py-1 text-sm text-white" value={draft.name} onChange={e => setDraft(p => ({ ...p, name: e.target.value }))} /></td>
        <td className="px-4 py-2"><input type="number" className="w-24 bg-zinc-800 border border-white/10 rounded px-2 py-1 text-sm text-white" value={draft.estimated} onChange={e => setDraft(p => ({ ...p, estimated: +e.target.value }))} /></td>
        <td className="px-4 py-2"><input type="number" className="w-24 bg-zinc-800 border border-white/10 rounded px-2 py-1 text-sm text-white" value={draft.actual} onChange={e => setDraft(p => ({ ...p, actual: +e.target.value }))} /></td>
        <td className="px-4 py-2"><input className="w-full bg-zinc-800 border border-white/10 rounded px-2 py-1 text-sm text-white" value={draft.vendor ?? ''} onChange={e => setDraft(p => ({ ...p, vendor: e.target.value }))} placeholder="Vendor" /></td>
        <td className="px-4 py-2 text-center"><input type="checkbox" checked={draft.paid} onChange={e => setDraft(p => ({ ...p, paid: e.target.checked }))} className="accent-indigo-500" /></td>
        <td className="px-4 py-2">
          <div className="flex gap-1">
            <button onClick={save} className="p-1 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"><Check className="w-3.5 h-3.5" /></button>
            <button onClick={cancel} className="p-1 rounded bg-zinc-700/50 text-zinc-400 hover:bg-zinc-700"><X className="w-3.5 h-3.5" /></button>
          </div>
        </td>
      </tr>
    );
  }

  const diff = item.actual - item.estimated;
  return (
    <tr className="border-t border-white/5 hover:bg-white/3 transition-colors">
      <td className="px-4 py-2.5 text-sm text-zinc-200">{item.name}</td>
      <td className="px-4 py-2.5 text-sm text-zinc-400 tabular-nums">{fmt(item.estimated)}</td>
      <td className="px-4 py-2.5 text-sm tabular-nums">
        <span className={item.actual > item.estimated ? 'text-rose-400' : 'text-emerald-400'}>{fmt(item.actual)}</span>
        {item.actual > 0 && diff !== 0 && (
          <span className={`ml-1.5 text-[10px] ${diff > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
            {diff > 0 ? '+' : ''}{fmt(diff)}
          </span>
        )}
      </td>
      <td className="px-4 py-2.5 text-sm text-zinc-500">{item.vendor || '—'}</td>
      <td className="px-4 py-2.5 text-center">
        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${item.paid ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-700/50 text-zinc-500'}`}>
          {item.paid ? 'PAID' : 'DUE'}
        </span>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {canEdit && <button onClick={() => setEditing(true)} className="p-1 rounded text-zinc-500 hover:text-indigo-400 hover:bg-indigo-500/10"><Edit2 className="w-3.5 h-3.5" /></button>}
          {role === 'coordinator' && <button onClick={onDelete} className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"><Trash2 className="w-3.5 h-3.5" /></button>}
        </div>
      </td>
    </tr>
  );
}

interface Props {
  eventId?: string;
  role?: 'coordinator' | 'client';
}

export default function BudgetPlanner({ eventId: _eventId, role = 'coordinator' }: Props) {
  const [categories, setCategories] = useState<BudgetCategory[]>(DEFAULT_CATEGORIES);
  const [totalBudget, setTotalBudget] = useState(0);
  const [editingTotal, setEditingTotal] = useState(false);

  const totalEstimated = categories.flatMap(c => c.items).reduce((s, i) => s + i.estimated, 0);
  const totalActual    = categories.flatMap(c => c.items).reduce((s, i) => s + i.actual, 0);
  const totalPaid      = categories.flatMap(c => c.items).filter(i => i.paid).reduce((s, i) => s + i.actual, 0);
  const remaining      = totalBudget - totalActual;
  const overBudget     = totalActual > totalBudget && totalBudget > 0;

  const toggleCategory = (id: string) => setCategories(cs => cs.map(c => c.id === id ? { ...c, expanded: !c.expanded } : c));

  const updateItem = (catId: string, itemId: string, updated: BudgetLineItem) =>
    setCategories(cs => cs.map(c => c.id === catId ? { ...c, items: c.items.map(i => i.id === itemId ? updated : i) } : c));

  const deleteItem = (catId: string, itemId: string) =>
    setCategories(cs => cs.map(c => c.id === catId ? { ...c, items: c.items.filter(i => i.id !== itemId) } : c));

  const addItem = (catId: string) =>
    setCategories(cs => cs.map(c => c.id === catId ? {
      ...c,
      expanded: true,
      items: [...c.items, { id: `${catId}-${Date.now()}`, name: 'New Item', estimated: 0, actual: 0, paid: false }]
    } : c));

  const addCategory = () => {
    const id = `cat-${Date.now()}`;
    setCategories(cs => [...cs, { id, name: 'Custom Category', icon: '📋', expanded: true, items: [] }]);
  };

  return (
    <div className="space-y-4">
      {/* Summary Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Budget', value: totalBudget, edit: true, color: 'indigo' },
          { label: 'Estimated', value: totalEstimated, color: 'blue' },
          { label: 'Actual Spend', value: totalActual, color: overBudget ? 'rose' : 'emerald' },
          { label: 'Remaining', value: remaining, color: remaining < 0 ? 'rose' : 'zinc' },
        ].map(({ label, value, edit, color }) => (
          <div key={label} className={`rounded-xl border p-4 bg-${color}-500/5 border-${color}-500/20`}>
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">{label}</p>
            {edit && editingTotal ? (
              <input
                type="number"
                autoFocus
                className="w-full bg-transparent border-b border-indigo-400 text-xl font-black text-white focus:outline-none"
                value={totalBudget}
                onChange={e => setTotalBudget(+e.target.value)}
                onBlur={() => setEditingTotal(false)}
                onKeyDown={e => e.key === 'Enter' && setEditingTotal(false)}
              />
            ) : (
              <p
                className={`text-xl font-black text-white ${edit ? 'cursor-pointer hover:text-indigo-400' : ''}`}
                onClick={() => edit && setEditingTotal(true)}
              >
                {fmt(value)}
                {edit && <span className="text-[10px] text-zinc-600 ml-1">click to edit</span>}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Progress bar */}
      {totalBudget > 0 && (
        <div className="rounded-xl border border-white/10 bg-white/3 p-4">
          <div className="flex justify-between text-xs text-zinc-500 mb-2">
            <span>Budget Used</span>
            <span className={overBudget ? 'text-rose-400 font-bold' : 'text-zinc-400'}>
              {((totalActual / totalBudget) * 100).toFixed(1)}%
              {overBudget && <span className="ml-1 flex items-center gap-0.5 inline-flex"><AlertCircle className="w-3 h-3" /> Over budget!</span>}
            </span>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${overBudget ? 'bg-rose-500' : 'bg-indigo-500'}`}
              style={{ width: `${Math.min((totalActual / totalBudget) * 100, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-zinc-600 mt-1">
            <span>Paid: {fmt(totalPaid)}</span>
            <span>Unpaid: {fmt(totalActual - totalPaid)}</span>
          </div>
        </div>
      )}

      {/* Categories */}
      <div className="space-y-2">
        {categories.map(cat => {
          const catEst = cat.items.reduce((s, i) => s + i.estimated, 0);
          const catAct = cat.items.reduce((s, i) => s + i.actual, 0);
          return (
            <div key={cat.id} className="rounded-xl border border-white/10 overflow-hidden">
              <button
                onClick={() => toggleCategory(cat.id)}
                className="w-full flex items-center justify-between px-4 py-3 bg-white/5 hover:bg-white/8 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">{cat.icon}</span>
                  <span className="font-semibold text-white text-sm">{cat.name}</span>
                  <span className="text-[10px] text-zinc-500">{cat.items.length} items</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <p className="text-[10px] text-zinc-500">Est / Actual</p>
                    <p className="text-xs font-bold text-white">{fmt(catEst)} / <span className={catAct > catEst && catEst > 0 ? 'text-rose-400' : 'text-emerald-400'}>{fmt(catAct)}</span></p>
                  </div>
                  {cat.expanded ? <ChevronUp className="w-4 h-4 text-zinc-500" /> : <ChevronDown className="w-4 h-4 text-zinc-500" />}
                </div>
              </button>

              {cat.expanded && (
                <div>
                  <table className="w-full">
                    <thead>
                      <tr className="border-t border-white/5">
                        <th className="px-4 py-2 text-left text-[10px] font-bold uppercase tracking-widest text-zinc-600">Item</th>
                        <th className="px-4 py-2 text-left text-[10px] font-bold uppercase tracking-widest text-zinc-600">Estimated</th>
                        <th className="px-4 py-2 text-left text-[10px] font-bold uppercase tracking-widest text-zinc-600">Actual</th>
                        <th className="px-4 py-2 text-left text-[10px] font-bold uppercase tracking-widest text-zinc-600">Vendor</th>
                        <th className="px-4 py-2 text-center text-[10px] font-bold uppercase tracking-widest text-zinc-600">Status</th>
                        <th className="px-4 py-2 w-16" />
                      </tr>
                    </thead>
                    <tbody>
                      {cat.items.map(item => (
                        <LineItemRow
                          key={item.id}
                          item={item}
                          role={role}
                          onUpdate={updated => updateItem(cat.id, item.id, updated)}
                          onDelete={() => deleteItem(cat.id, item.id)}
                        />
                      ))}
                    </tbody>
                  </table>
                  <div className="px-4 py-2 border-t border-white/5">
                    <button
                      onClick={() => addItem(cat.id)}
                      className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add line item
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex gap-3">
        <button onClick={addCategory} className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-white/20 text-zinc-400 hover:text-white hover:border-white/40 text-sm transition-colors">
          <Plus className="w-4 h-4" /> Add Category
        </button>
        <div className="flex-1" />
        <div className="flex items-center gap-2 text-xs text-zinc-600">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Totals update in real time · Click any row to edit</span>
        </div>
      </div>
    </div>
  );
}
