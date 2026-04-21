import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type UserRole = 'Mastermind' | 'Coordinator' | 'DJ' | 'Client' | 'Vendor';

interface UserState {
  role: UserRole;
  setRole: (role: UserRole) => void;
  userId: string | null;
  setUserId: (id: string | null) => void;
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

interface AppState extends UserState, SyncState {
  activeEventId: string | null;
  setActiveEventId: (id: string | null) => void;
  toasts: Toast[];
  addToast: (message: string, type: ToastType) => void;
  removeToast: (id: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // User State
      role: 'Mastermind',
      setRole: (role) => set({ role }),
      userId: null,
      setUserId: (userId) => set({ userId }),

      // Sync State
      isOnline: true,
      setIsOnline: (isOnline) => set({ isOnline }),
      lastSyncedAt: null,
      setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),
      pendingChangesCount: 0,
      setPendingChangesCount: (pendingChangesCount) => set({ pendingChangesCount }),

      // App Context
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
      removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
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
