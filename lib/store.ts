import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type UserRole = 'Mastermind' | 'Coordinator' | 'DJ' | 'Client' | 'Vendor';
export type SubscriptionTier = 'none' | 'Z1' | 'Z3';
export type SubscriptionStatus = 'active' | 'inactive' | 'past_due' | 'canceled' | 'trialing';

// ── State slices ──────────────────────────────────────────────────────────────

interface UserState {
  userId: string | null;
  setUserId: (id: string | null) => void;
  role: UserRole;
  setRole: (role: UserRole) => void;
}

interface AgencyState {
  agencyId: string | null;
  setAgencyId: (id: string | null) => void;
  agencyName: string | null;
  setAgencyName: (name: string | null) => void;
  subscriptionTier: SubscriptionTier;
  setSubscriptionTier: (tier: SubscriptionTier) => void;
  subscriptionStatus: SubscriptionStatus;
  setSubscriptionStatus: (status: SubscriptionStatus) => void;
  /** Minimum margin % alert threshold (set in Settings → Resilience & AI) */
  minMarginAlertPct: number;
  setMinMarginAlertPct: (pct: number) => void;
  /** Zynn AI confidence threshold for auto-acting (0–100) */
  zynnConfidenceThreshold: number;
  setZynnConfidenceThreshold: (pct: number) => void;
}

interface SyncState {
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  lastSyncedAt: string | null;
  setLastSyncedAt: (date: string) => void;
  pendingChangesCount: number;
  setPendingChangesCount: (count: number) => void;
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface AppState extends UserState, AgencyState, SyncState {
  activeEventId: string | null;
  setActiveEventId: (id: string | null) => void;
  toasts: Toast[];
  addToast: (message: string, type: ToastType) => void;
  removeToast: (id: string) => void;
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // User state
      userId: null,
      setUserId: (userId) => set({ userId }),
      role: 'Mastermind',
      setRole: (role) => set({ role }),

      // Agency state
      agencyId: null,
      setAgencyId: (agencyId) => set({ agencyId }),
      agencyName: null,
      setAgencyName: (agencyName) => set({ agencyName }),
      subscriptionTier: 'none',
      setSubscriptionTier: (subscriptionTier) => set({ subscriptionTier }),
      subscriptionStatus: 'inactive',
      setSubscriptionStatus: (subscriptionStatus) => set({ subscriptionStatus }),
      minMarginAlertPct: 20,
      setMinMarginAlertPct: (minMarginAlertPct) => set({ minMarginAlertPct }),
      zynnConfidenceThreshold: 85,
      setZynnConfidenceThreshold: (zynnConfidenceThreshold) => set({ zynnConfidenceThreshold }),

      // Sync / resilience state
      isOnline: true,
      setIsOnline: (isOnline) => set({ isOnline }),
      lastSyncedAt: null,
      setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),
      pendingChangesCount: 0,
      setPendingChangesCount: (pendingChangesCount) => set({ pendingChangesCount }),

      // App context
      activeEventId: null,
      setActiveEventId: (activeEventId) => set({ activeEventId }),

      // Toasts
      toasts: [],
      addToast: (message, type) => {
        const id = Math.random().toString(36).substring(2, 9);
        set((state) => ({ toasts: [...state.toasts, { id, message, type }] }));
        setTimeout(() => {
          set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
        }, 3000);
      },
      removeToast: (id) =>
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'zyntune-storage',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return localStorage;
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        };
      }),
    }
  )
);
