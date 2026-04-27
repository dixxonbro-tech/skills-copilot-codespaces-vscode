'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Check, User } from 'lucide-react';
import { useState } from 'react';
import { StaffMember } from './AddEmployeeModal';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  staffList: StaffMember[];
  alreadyAssigned: string[]; // IDs
  roleName: string;
  onAssign: (selectedIds: string[]) => void;
}

export default function StaffAssignmentModal({ isOpen, onClose, staffList, alreadyAssigned, roleName, onAssign }: Props) {
  const [selected, setSelected] = useState<string[]>(alreadyAssigned);
  const [search, setSearch] = useState('');

  const toggle = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const filtered = staffList.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[60]" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 z-[61] flex items-center justify-center p-4 pointer-events-none">
            <div className="w-full max-w-md bg-[#111] border border-white/10 rounded-2xl shadow-2xl pointer-events-auto flex flex-col max-h-[80vh]">
              <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white">Assign {roleName}</h2>
                  <p className="text-xs text-zinc-500">Select staff members for this role.</p>
                </div>
                <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-white transition-colors"><X className="w-5 h-5" /></button>
              </div>

              <div className="p-4 border-b border-white/10">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input 
                    type="text" 
                    placeholder="Search staff..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50" 
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {filtered.map(person => {
                  const isSelected = selected.includes(person.id);
                  return (
                    <button
                      key={person.id}
                      onClick={() => toggle(person.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${isSelected ? 'bg-indigo-500/10 border border-indigo-500/20' : 'bg-transparent border border-transparent hover:bg-white/5'}`}
                    >
                      <div className={`w-10 h-10 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-800 flex items-center justify-center text-white font-bold text-sm shrink-0`}>
                        {person.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="text-left flex-1">
                        <p className="text-sm font-bold text-white">{person.name}</p>
                        <p className="text-[10px] text-zinc-500 uppercase tracking-widest">{person.role}</p>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${isSelected ? 'bg-indigo-500 border-indigo-500' : 'border-zinc-700'}`}>
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                    </button>
                  );
                })}
                {filtered.length === 0 && (
                  <div className="p-8 text-center">
                    <User className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
                    <p className="text-sm text-zinc-500">No staff members found.</p>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-white/10 flex gap-3">
                <button onClick={onClose} className="flex-1 py-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors">Cancel</button>
                <button 
                  onClick={() => { onAssign(selected); onClose(); }}
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
                >
                  Confirm Assignment ({selected.length})
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
