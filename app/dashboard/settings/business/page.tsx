'use client';
import { Building } from 'lucide-react';

export default function BusinessPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-3">
          <Building className="w-6 h-6 text-indigo-400" /> Business Info
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Company details, address, and contact</p>
      </div>
      <div className="p-8 rounded-2xl border border-white/10 bg-white/5 flex flex-col items-center gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
          <Building className="w-7 h-7 text-indigo-400" />
        </div>
        <h2 className="text-lg font-bold text-white">Coming Soon</h2>
        <p className="text-sm text-zinc-500 max-w-sm">This section is under construction. Check back soon!</p>
      </div>
    </div>
  );
}
