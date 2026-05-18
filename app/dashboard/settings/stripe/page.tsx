import { Construction } from 'lucide-react';
export default function Page() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
      <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-5">
        <Construction className="w-7 h-7 text-indigo-400" />
      </div>
      <h2 className="text-xl font-black text-white mb-2">Coming Soon</h2>
      <p className="text-sm text-zinc-500 max-w-xs">This settings section is being built. Check back in the next update.</p>
    </div>
  );
}
