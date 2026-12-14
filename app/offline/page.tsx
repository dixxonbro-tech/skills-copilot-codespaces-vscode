'use client';

export default function OfflinePage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#0a0a0a] text-[#fafafa] p-6">
      <div className="text-center p-8 max-w-[400px]">
        <div
          className="w-16 h-16 rounded-2xl inline-flex items-center justify-center text-2xl mb-6"
          style={{ background: 'linear-gradient(135deg, #6366f1, #7c3aed)' }}
        >
          ✨
        </div>
        <h1 className="text-2xl font-black mb-2">You&apos;re Offline</h1>
        <p className="text-zinc-400 text-sm leading-relaxed mb-6">
          upQue is designed for the field — your cached data is still available.
          Reconnect to sync your latest changes.
        </p>
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-full text-[11px] font-bold text-amber-400 uppercase tracking-wider">
          <span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse" />
          Offline Mode Active
        </div>
        <div className="mt-6">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-8 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-sm font-bold transition-colors cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </div>
    </main>
  );
}
