import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type UserRole = 'Mastermind' | 'Coordinator' | 'DJ' | 'Client' | 'Vendor';
export type SubscriptionTier = 'none' | 'Z1' | 'Z3';
export type SubscriptionStatus = 'active' | 'inactive' | 'past_due' | 'canceled' | 'trialing';

export type TaskStatus = 'Todo' | 'In Progress' | 'Done';

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  dueDate: string;
  eventId?: string;
  isAiGenerated: boolean;
}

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

  tasks: Task[];
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTask: (task: Task) => void;
  deleteTask: (taskId: string) => void;

  isTaskModalOpen: boolean;
  editingTask: Task | null;
  openTaskModal: (task?: Task | null, defaultStatus?: TaskStatus) => void;
  closeTaskModal: () => void;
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

      // Tasks
      tasks: [
        { id: 't1', title: 'Finalize catering menu', description: 'Need to get final approval from Sarah on the vegan options.', status: 'Todo', dueDate: 'Oct 10, 2026', eventId: '1', isAiGenerated: true },
        { id: 't2', title: 'Book AV equipment', status: 'In Progress', dueDate: 'Nov 01, 2026', eventId: '2', isAiGenerated: true },
        { id: 't3', title: 'Send out invitations', status: 'Done', dueDate: 'Sep 15, 2026', eventId: '1', isAiGenerated: false },
        { id: 't4', title: 'Confirm security detail', description: 'Coordinate with local PD for the festival perimeter.', status: 'Todo', dueDate: 'Jul 01, 2026', eventId: '3', isAiGenerated: true },
      ],
      setTasks: (tasks) => set({ tasks }),
      addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),
      updateTask: (task) => set((state) => ({ tasks: state.tasks.map((t) => (t.id === task.id ? task : t)) })),
      deleteTask: (taskId) => set((state) => ({ tasks: state.tasks.filter((t) => t.id !== taskId) })),

      // Task Modal
      isTaskModalOpen: false,
      editingTask: null,
      openTaskModal: (task = null, defaultStatus = 'Todo') => set({ 
        isTaskModalOpen: true, 
        editingTask: task?.id ? task : { id: '', title: '', status: defaultStatus, dueDate: '', isAiGenerated: false }
      }),
      closeTaskModal: () => set({ isTaskModalOpen: false, editingTask: null }),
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
