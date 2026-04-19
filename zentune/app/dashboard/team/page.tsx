'use client';

import React from 'react';
import { TeamManagement } from '@/components/shared/TeamManagement';

export default function TeamPage() {
  return (
    <div className="flex-1 p-8 h-[calc(100vh-4rem)] overflow-y-auto bg-[#0a0a0a] text-white custom-scrollbar">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-light tracking-tight">Team Management</h1>
          <p className="text-zinc-400 mt-2">Manage your agency members, roles, and permissions.</p>
        </div>
        
        <TeamManagement />
      </div>
    </div>
  );
}
