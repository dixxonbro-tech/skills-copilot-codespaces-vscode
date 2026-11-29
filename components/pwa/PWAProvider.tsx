'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, X } from 'lucide-react';

// ── Service Worker Registration ──────────────────────────────────────────────

export function useServiceWorker() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    // In development, unregister any existing service worker so dev chunks & HMR are never cached
    if (process.env.NODE_ENV === 'development') {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((r) => r.unregister());
      });
      if ('caches' in window) {
        caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
      }
      return;
    }

    // Register the service worker in production
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        console.log('[upQue] Service worker registered:', reg.scope);
      })
      .catch((err) => {
        console.warn('[upQue] Service worker registration failed:', err);
      });

    // ── Background sync guard ────────────────────────────────────────────────
    // When the device reconnects after being offline, tell the SW to sync on
    // a background thread. Using a 2-second debounce prevents the main UI
    // thread from freezing if the device rapidly toggles online/offline.
    let wasOffline = !navigator.onLine;
    let syncTimer: ReturnType<typeof setTimeout> | null = null;

    const triggerBackgroundSync = () => {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(async () => {
        try {
          const sw = await navigator.serviceWorker.ready;
          // Use Background Sync API if available, otherwise post a message
          if ('sync' in sw) {
            await (sw as ServiceWorkerRegistration & { sync: { register(tag: string): Promise<void> } })
              .sync.register('upque-data-sync');
          } else {
            sw.active?.postMessage({ type: 'BACKGROUND_SYNC' });
          }
          console.log('[upQue] Background sync triggered after reconnect.');
        } catch (err) {
          console.warn('[upQue] Background sync failed:', err);
        }
      }, 2000); // 2-second debounce — wait for connection to stabilise
    };

    const handleOnline = () => {
      if (wasOffline) {
        triggerBackgroundSync();
      }
      wasOffline = false;
    };

    const handleOffline = () => {
      wasOffline = true;
      if (syncTimer) clearTimeout(syncTimer);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (syncTimer) clearTimeout(syncTimer);
    };
  }, []);
}


// ── Push Notification Permission ─────────────────────────────────────────────

export function usePushNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );

  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) return 'denied' as const;
    const result = await Notification.requestPermission();
    setPermission(result);
    return result;
  }, []);

  const sendLocalNotification = useCallback(
    (title: string, body: string, url?: string) => {
      if (permission !== 'granted') return;
      const reg = navigator.serviceWorker?.controller;
      if (reg) {
        // Use service worker for persistent notifications
        navigator.serviceWorker.ready.then((sw) => {
          sw.showNotification(title, {
            body,
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
            tag: `upque-${Date.now()}`,
            data: { url: url || '/dashboard' },
          });
        });
      } else {
        // Fallback to basic Notification API
        new Notification(title, { body, icon: '/icons/icon-192.png' });
      }
    },
    [permission]
  );

  return { permission, requestPermission, sendLocalNotification };
}

// ── PWA Install Prompt ───────────────────────────────────────────────────────

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PWAInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches
  );

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) {
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => setInstalled(true));

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setInstalled(true);
    setDeferredPrompt(null);
  };

  // Don't show if installed, dismissed, or no prompt available
  if (installed || dismissed || !deferredPrompt) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 60 }}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] w-[90vw] max-w-md"
      >
        <div className="bg-[#111] border border-indigo-500/30 rounded-2xl p-4 shadow-2xl shadow-indigo-500/10 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/25">
            <LogoIcon className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white">Install upQue</p>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Get push notifications, offline access, and native app feel.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleInstall}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-indigo-500/20"
            >
              <Download className="w-3.5 h-3.5" />
              Install
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="p-2 text-zinc-600 hover:text-zinc-400 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
