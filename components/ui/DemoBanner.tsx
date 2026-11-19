'use client';

/**
 * DemoBanner
 *
 * Persistent top banner shown on the demo deployment (user.upque.app).
 * Only renders when NEXT_PUBLIC_DEV_BYPASS=true.
 * Reminds the user this is a sandbox with fictional data.
 */

import { useState } from 'react';
import { X, FlaskConical, ExternalLink } from 'lucide-react';

const IS_DEMO = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';

export default function DemoBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (!IS_DEMO || dismissed) return null;

  return (
    <div className="relative z-50 w-full bg-amber-500/10 border-b border-amber-500/20 px-4 py-2">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="shrink-0 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/25">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">Demo</span>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <FlaskConical className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <p className="text-xs text-amber-300/80 truncate">
              <span className="font-semibold text-amber-300">Developer sandbox</span>
              {' '}— all data is fictional. No changes are saved.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <a
            href="https://upque.app/login"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1 text-[11px] font-bold text-amber-400 hover:text-amber-300 transition-colors"
          >
            Go to production <ExternalLink className="w-3 h-3" />
          </a>
          <button
            onClick={() => setDismissed(true)}
            className="text-amber-400/50 hover:text-amber-300 transition-colors"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
