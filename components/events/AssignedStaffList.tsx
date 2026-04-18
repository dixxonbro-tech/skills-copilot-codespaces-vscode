'use client';

import { Users, Plus, UserCircle2 } from 'lucide-react';

interface StaffMember {
  id: string;
  name: string;
  role: string;
  avatarInitials: string;
}

const mockStaff: StaffMember[] = [
  { id: '1', name: 'Sarah Jenkins', role: 'Event Lead', avatarInitials: 'SJ' },
  { id: '2', name: 'David Miller', role: 'Coordinator', avatarInitials: 'DM' },
  { id: '3', name: 'DJ Apollo', role: 'DJ (Co-coordinator)', avatarInitials: 'DA' },
];

export default function AssignedStaffList() {
  return (
    <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm h-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-400" />
          Assigned Staff
        </h3>
        <button className="p-2 hover:bg-white/10 rounded-full transition-colors text-zinc-400 hover:text-white">
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-4">
        {mockStaff.map((staff) => (
          <div key={staff.id} className="flex items-center gap-4 p-3 rounded-xl border border-white/5 bg-black/20 hover:bg-white/5 transition-colors">
            <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/50 flex items-center justify-center text-sm font-medium text-indigo-300">
              {staff.avatarInitials}
            </div>
            <div>
              <p className="text-sm font-medium text-white">{staff.name}</p>
              <p className="text-xs text-zinc-500">{staff.role}</p>
            </div>
          </div>
        ))}
      </div>
      
      {/* Elegance interaction: A subtle prompt to assign more roles if needed */}
      <button className="w-full mt-4 py-2 border border-dashed border-white/20 hover:border-white/40 rounded-xl text-sm font-medium text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-2">
        <UserCircle2 className="w-4 h-4" />
        Assign more staff
      </button>
    </div>
  );
}
