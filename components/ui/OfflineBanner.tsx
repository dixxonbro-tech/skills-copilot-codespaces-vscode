'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff, Cloud, RefreshCw, AlertTriangle } from 'lucide-react';
import { useEffect } from 'react';
import { useAppStore } from '@/lib/store';

export default function OfflineBanner() {
  const { isOnline, setIsOnline, pendingChangesCount, setPendingChangesCount, setLastSyncedAt } = useAppStore();

  // Real network detection
  useEffect(() => {
    const handleOnline  = () => {
      setIsOnline(true);
      setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      // Flush pending changes counter after sync delay
      setTimeout(() => setPendingChangesCount(0), 800);
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online',  handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online',  handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setIsOnline, setLastSyncedAt, setPendingChangesCount]);

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          key="offline-banner"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="overflow-hidden"
        >
          <div className="flex items-center justify-between px-8 py-2.5 bg-amber-500/10 border-b border-amber-500/20">
            <div className="flex items-center gap-3">
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
              <p className="text-xs font-bold text-amber-200">
                Working Offline — All changes are saved locally and will sync automatically when reconnected.
              </p>
              {pendingChangesCount > 0 && (
                <span className="px-2 py-0.5 bg-amber-500/20 border border-amber-500/30 rounded-full text-[10px] font-black text-amber-400">
                  {pendingChangesCount} pending
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Offline Mode Active</span>
            </div>
          </div>
        </motion.div>
      )}

      {isOnline && pendingChangesCount === 0 && (
        // Briefly show "synced" confirmation after reconnection — handled by toast in layout
        null
      )}
    </AnimatePresence>
  );
}
