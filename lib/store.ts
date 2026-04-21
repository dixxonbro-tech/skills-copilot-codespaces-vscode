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

interface AppState extends UserState, SyncState {
  activeEventId: string | null;
  setActiveEventId: (id: string | null) => void;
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
