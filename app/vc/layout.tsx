import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: 'upQue Vendor Community',
    template: '%s | upQue VC',
  },
  description: 'Find and connect with professional event vendors — photographers, DJs, caterers, florists, and more. The upQue Vendor Community is the premier network for event professionals.',
  metadataBase: new URL('https://vc.upque.app'),
  openGraph: {
    siteName: 'upQue Vendor Community',
    type: 'website',
  },
};

export default function VCLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#08080a] text-white">
      {/* ── Top Nav ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-white/8 bg-[#08080a]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <a href="https://vc.upque.app" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-white" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="leading-none">
              <span className="text-sm font-black text-white tracking-tight">upQue</span>
              <span className="text-sm font-black text-indigo-400 tracking-tight"> VC</span>
            </div>
          </a>

          {/* Center links */}
          <nav className="hidden md:flex items-center gap-6">
            <a href="https://vc.upque.app" className="text-sm font-medium text-zinc-400 hover:text-white transition-colors">Directory</a>
            <a href="https://vc.upque.app/browse" className="text-sm font-medium text-zinc-400 hover:text-white transition-colors">Browse</a>
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            <a
              href="https://upque.app/login"
              className="hidden sm:inline-flex text-sm font-medium text-zinc-400 hover:text-white transition-colors"
            >
              Planner Login
            </a>
            <a
              href="https://vc.upque.app/join"
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
            >
              Join as Vendor
            </a>
          </div>
        </div>
      </header>

      {/* ── Page Content ─────────────────────────────────────────────────── */}
      <main>{children}</main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-white/8 mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="w-3 h-3 text-white" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="text-sm font-bold text-zinc-500">upQue Vendor Community</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="https://upque.app" className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors">Back to upQue</a>
            <span className="text-xs text-zinc-700">© {new Date().getFullYear()} upQue. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
