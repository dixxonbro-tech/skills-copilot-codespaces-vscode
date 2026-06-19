'use client';
import { AlertTriangle } from 'lucide-react';

export default function DangerPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-3">
          <AlertTriangle className="w-6 h-6 text-red-400" /> Danger Zone
        </h1>
        <p className="text-sm text-zinc-500 mt-1">Irreversible actions — proceed with caution</p>
      </div>
      <div className="p-8 rounded-2xl border border-red-500/20 bg-red-500/5 flex flex-col items-center gap-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7 text-red-400" />
        </div>
        <h2 className="text-lg font-bold text-white">Coming Soon</h2>
        <p className="text-sm text-zinc-500 max-w-sm">This section is under construction. Check back soon!</p>
      </div>
    </div>
  );
}
