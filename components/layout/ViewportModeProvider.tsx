'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { pingAppwriteOnce } from '@/lib/appwrite';

export type ViewportMode = 'mobile' | 'tablet' | 'desktop';

interface ViewportModeContextValue {
  /** Current active layout mode (defaults to 'mobile' on initial load, auto-detects client browser) */
  mode: ViewportMode;
  /** Whether the user manually locked a mode override */
  isManualOverride: boolean;
  /** Manually cycle or set viewport mode ('auto' clears override) */
  setMode: (mode: ViewportMode | 'auto') => void;
  /** Whether the bottom taskbar is currently collapsed/hidden */
  taskbarHidden: boolean;
  /** Toggle or set bottom taskbar visibility across all versions */
  setTaskbarHidden: (hidden: boolean | ((prev: boolean) => boolean)) => void;
}

const ViewportModeContext = createContext<ViewportModeContextValue>({
  mode: 'mobile',
  isManualOverride: false,
  setMode: () => {},
  taskbarHidden: false,
  setTaskbarHidden: () => {},
});

export function useViewportMode() {
  return useContext(ViewportModeContext);
}

/**
 * Detects whether the requesting browser is a desktop browser vs tablet vs mobile.
 * Loads 'mobile' as the SSR default for fast mobile-first paint, then immediately
 * switches to 'desktop' (8.5x11 landscape density) when a desktop browser is detected.
 */
function detectBrowserMode(): ViewportMode {
  if (typeof window === 'undefined') return 'mobile';

  const w = window.innerWidth;
  const h = window.innerHeight;
  const ua = navigator.userAgent || '';
  const isMobileUA = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isTabletUA = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

  // Explicit mobile phone widths
  if (w < 640 || (isMobileUA && w < 900)) {
    return 'mobile';
  }

  // Tablet device or medium touch screen
  if ((isTabletUA && w < 1180) || (!hasFinePointer && w >= 640 && w < 1024)) {
    return 'tablet';
  }

  // Desktop browser (even when Windows display scaling is 125%–175% or window is landscape >= 700px)
  if (hasFinePointer && (w >= 720 || w > h)) {
    return 'desktop';
  }

  return w >= 1024 ? 'desktop' : w >= 640 ? 'tablet' : 'mobile';
}

export function ViewportModeProvider({ children }: { children: React.ReactNode }) {
  // Default to 'mobile' first per mobile-first requirement, then auto-detect on client mount
  const [mode, setModeState] = useState<ViewportMode>('mobile');
  const [override, setOverride] = useState<ViewportMode | null>(null);
  const [taskbarHidden, setTaskbarHiddenState] = useState<boolean>(false);

  const applyDOMAttributes = useCallback((activeMode: ViewportMode, isTaskbarHidden: boolean) => {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    html.dataset.viewport = activeMode;
    html.dataset.taskbarHidden = isTaskbarHidden ? 'true' : 'false';
    if (typeof window !== 'undefined') {
      html.dataset.orientation = window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait';
    }
  }, []);

  useEffect(() => {
    let savedOverride: ViewportMode | null = null;
    let savedTaskbar = false;
    try {
      const storedMode = localStorage.getItem('upque_viewport_override') as ViewportMode | null;
      if (storedMode === 'mobile' || storedMode === 'tablet' || storedMode === 'desktop') {
        savedOverride = storedMode;
      }
      savedTaskbar = localStorage.getItem('upque_taskbar_hidden') === '1';
    } catch {}

    const detected = savedOverride ?? detectBrowserMode();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOverride(savedOverride);
    setModeState(detected);
    setTaskbarHiddenState(savedTaskbar);
    applyDOMAttributes(detected, savedTaskbar);
    void pingAppwriteOnce();

    const handleResize = () => {
      const currentOverride = (() => {
        try {
          return localStorage.getItem('upque_viewport_override') as ViewportMode | null;
        } catch {
          return null;
        }
      })();
      const next = currentOverride ?? detectBrowserMode();
      setModeState(next);
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.viewport = next;
        document.documentElement.dataset.orientation =
          window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait';
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [applyDOMAttributes]);

  const setMode = useCallback((next: ViewportMode | 'auto') => {
    if (next === 'auto') {
      try { localStorage.removeItem('upque_viewport_override'); } catch {}
      const detected = detectBrowserMode();
      setOverride(null);
      setModeState(detected);
      applyDOMAttributes(detected, taskbarHidden);
    } else {
      try { localStorage.setItem('upque_viewport_override', next); } catch {}
      setOverride(next);
      setModeState(next);
      applyDOMAttributes(next, taskbarHidden);
    }
  }, [applyDOMAttributes, taskbarHidden]);

  const setTaskbarHidden = useCallback((updater: boolean | ((prev: boolean) => boolean)) => {
    setTaskbarHiddenState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try { localStorage.setItem('upque_taskbar_hidden', next ? '1' : '0'); } catch {}
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.taskbarHidden = next ? 'true' : 'false';
      }
      return next;
    });
  }, []);

  return (
    <ViewportModeContext.Provider
      value={{
        mode,
        isManualOverride: override !== null,
        setMode,
        taskbarHidden,
        setTaskbarHidden,
      }}
    >
      {children}
    </ViewportModeContext.Provider>
  );
}
