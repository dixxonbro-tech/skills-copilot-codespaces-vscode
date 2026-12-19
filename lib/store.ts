import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type UserRole = 'Mastermind' | 'Coordinator' | 'DJ' | 'Client' | 'Vendor';
export type SubscriptionTier = 'none' | 'SP1' | 'A1' | 'Z1' | 'Z3';
export type SubscriptionStatus = 'active' | 'inactive' | 'past_due' | 'canceled' | 'trialing';

// ── iQue Automation Settings ──────────────────────────────────────────────────

export type AutomationSection =
  | 'events'
  | 'communications'
  | 'financials'
  | 'vendors'
  | 'staff'
  | 'crm';

export interface AutomationItem {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
}

export interface AutomationSectionConfig {
  id: AutomationSection;
  label: string;
  icon: string;           // lucide icon name
  enabled: boolean;       // master toggle for the whole section
  automations: AutomationItem[];
}

export type iQueAutomations = Record<AutomationSection, AutomationSectionConfig>;

export const DEFAULT_AUTOMATIONS: iQueAutomations = {
  events: {
    id: 'events',
    label: 'Event Pipeline',
    icon: 'Calendar',
    enabled: true,
    automations: [
      { id: 'deposit_to_engaged',   label: 'Deposit → Engaged Transition',  description: 'Move event from Prospect to Engaged automatically when Stripe deposit is confirmed.', enabled: true },
      { id: 'staff_kit_send',       label: 'Staff Welcome Kit',              description: 'Auto-send role-based welcome kit when staff are assigned to an event.',              enabled: true },
      { id: 'day_of_briefing',      label: 'Day-Of Briefing Dispatch',       description: 'Auto-distribute day-of briefing packs 24 hours before event start.',              enabled: true },
      { id: 'post_event_followup',  label: 'Post-Event Follow-Up',           description: 'Send automated thank-you and review request after event is marked Completed.',      enabled: false },
    ],
  },
  communications: {
    id: 'communications',
    label: 'Communications',
    icon: 'MessageSquare',
    enabled: true,
    automations: [
      { id: 'inquiry_auto_reply',   label: 'Inquiry Auto-Reply',             description: 'Instantly reply to new client inquiries with a branded acknowledgment.',           enabled: true },
      { id: 'quote_nudge',          label: 'Quote View Nudge',               description: 'Alert coordinator when a prospect views their quote 3+ times in 24 hours.',         enabled: true },
      { id: 'vendor_reminder',      label: 'Vendor Deadline Reminders',      description: 'Auto-remind vendors of upcoming submission or delivery deadlines.',               enabled: false },
    ],
  },
  financials: {
    id: 'financials',
    label: 'Financials',
    icon: 'DollarSign',
    enabled: true,
    automations: [
      { id: 'invoice_auto_send',    label: 'Invoice Auto-Send',              description: 'Automatically generate and send invoices based on contract milestones.',            enabled: true },
      { id: 'overdue_escalation',   label: 'Overdue Invoice Escalation',     description: 'Escalate overdue invoices to Mastermind after 3 failed reminders.',              enabled: true },
      { id: 'margin_alert',         label: 'Margin Drop Alert',              description: 'Alert when event margin falls below the configured minimum threshold.',            enabled: true },
    ],
  },
  vendors: {
    id: 'vendors',
    label: 'Vendor Management',
    icon: 'Package',
    enabled: false,
    automations: [
      { id: 'vendor_approval',      label: 'Auto-Approval Queue',            description: 'Automatically move vetted vendors to approved status after background check.',     enabled: false },
      { id: 'vendor_contract_send', label: 'Contract Auto-Dispatch',         description: 'Send vendor contract template immediately upon approval.',                        enabled: false },
    ],
  },
  staff: {
    id: 'staff',
    label: 'Staff & Scheduling',
    icon: 'Users',
    enabled: true,
    automations: [
      { id: 'staff_scheduling',     label: 'Smart Staff Scheduling',         description: 'Auto-suggest staff assignments based on availability and event requirements.',      enabled: true },
      { id: 'shift_reminders',      label: 'Shift Reminders',                description: 'Send automated shift reminders 48 hours and 2 hours before event.',               enabled: true },
    ],
  },
  crm: {
    id: 'crm',
    label: 'CRM & Leads',
    icon: 'TrendingUp',
    enabled: true,
    automations: [
      { id: 'lead_scoring',         label: 'AI Lead Scoring',                description: 'Score incoming leads based on event type, budget, and engagement signals.',        enabled: true },
      { id: 'pipeline_nudge',       label: 'Pipeline Stage Nudge',           description: 'Prompt coordinator action when a lead sits in the same stage for 7+ days.',        enabled: false },
    ],
  },
};

export type TaskStatus = 'Todo' | 'In Progress' | 'Done';

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  dueDate: string;
  eventId?: string;
  isAiGenerated: boolean;
  priority?: 'High' | 'Medium' | 'Low';
}

// ── State slices ──────────────────────────────────────────────────────────────

interface UserState {
  userId: string | null;
  setUserId: (id: string | null) => void;
  userName: string | null;
  setUserName: (name: string | null) => void;
  userEmail: string | null;
  setUserEmail: (email: string | null) => void;
  role: UserRole;
  setRole: (role: UserRole) => void;
  isDevSandbox: boolean;
  setIsDevSandbox: (isDevSandbox: boolean) => void;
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
  /** iQue confidence threshold for auto-acting (0–100) */
  iQueConfidenceThreshold: number;
  setIQueConfidenceThreshold: (pct: number) => void;
}

interface SyncState {
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  lastSyncedAt: string | null;
  setLastSyncedAt: (date: string) => void;
  pendingChangesCount: number;
  setPendingChangesCount: (count: number) => void;
}

export interface DashboardPreferences {
  lite_mode: boolean;
  show_financials: boolean;
  show_ticketing: boolean;
  multi_tenant_access: boolean;
  advanced_vendor_routing: boolean;
}

interface PreferencesState {
  liteMode: boolean;
  setLiteMode: (liteMode: boolean) => void;
  dashboardPreferences: DashboardPreferences | null;
  setDashboardPreferences: (prefs: DashboardPreferences | null) => void;
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface AutomationState {
  iQueAutomations: iQueAutomations;
  toggleSection: (section: AutomationSection) => void;
  toggleAutomation: (section: AutomationSection, automationId: string) => void;
  isAutomationPanelOpen: boolean;
  setAutomationPanelOpen: (open: boolean) => void;
}

interface AppState extends UserState, AgencyState, SyncState, AutomationState, PreferencesState {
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
  resetSessionState: () => void;
}

// ── Store ─────────────────────────────────────────────────────────────────────

// ── Automation persistence (debounced) ───────────────────────────────────────
// Fires 1 second after the last toggle to avoid spamming the API.
let _persistTimer: ReturnType<typeof setTimeout> | null = null;
function schedulePersistAutomations(automations: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  if (_persistTimer) clearTimeout(_persistTimer);
  _persistTimer = setTimeout(async () => {
    try {
      const { data: { session } } = await import('./supabase').then(m => m.supabase.auth.getSession());
      if (!session?.access_token) return;
      await fetch('/api/agency-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ automations }),
      });
    } catch { /* non-blocking */ }
  }, 1000);
}

const DEV_SEED_TASKS: Task[] =
  process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_DEV_BYPASS === 'true'
    ? [
        { id: 't1', title: 'Finalize catering menu', description: 'Need to get final approval from Sarah on the vegan options.', status: 'Todo', dueDate: 'Oct 10, 2026', eventId: '1', isAiGenerated: true },
        { id: 't2', title: 'Book AV equipment', status: 'In Progress', dueDate: 'Nov 01, 2026', eventId: '2', isAiGenerated: true },
        { id: 't3', title: 'Send out invitations', status: 'Done', dueDate: 'Sep 15, 2026', eventId: '1', isAiGenerated: false },
        { id: 't4', title: 'Confirm security detail', description: 'Coordinate with local PD for the festival perimeter.', status: 'Todo', dueDate: 'Jul 01, 2026', eventId: '3', isAiGenerated: true },
      ]
    : [];

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // User state
      userId: null,
      setUserId: (userId) => set({ userId }),
      userName: null,
      setUserName: (userName) => set({ userName }),
      userEmail: null,
      setUserEmail: (userEmail) => set({ userEmail }),
      role: 'Mastermind',
      setRole: (role) => set({ role }),
      isDevSandbox: false,
      setIsDevSandbox: (isDevSandbox) => set({ isDevSandbox }),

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
      iQueConfidenceThreshold: 85,
      setIQueConfidenceThreshold: (iQueConfidenceThreshold) => set({ iQueConfidenceThreshold }),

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

      // Dashboard Preferences
      liteMode: false,
      setLiteMode: (liteMode) => set({ liteMode }),
      dashboardPreferences: null,
      setDashboardPreferences: (dashboardPreferences) => set({ dashboardPreferences }),

      // iQue Automation Settings
      iQueAutomations: DEFAULT_AUTOMATIONS,
      isAutomationPanelOpen: false,
      setAutomationPanelOpen: (isAutomationPanelOpen) => set({ isAutomationPanelOpen }),
      toggleSection: (section) => {
        set((state) => ({
          iQueAutomations: {
            ...state.iQueAutomations,
            [section]: {
              ...state.iQueAutomations[section],
              enabled: !state.iQueAutomations[section].enabled,
            },
          },
        }));
        // Debounced persist — avoids hammering the API on rapid clicks
        schedulePersistAutomations(get().iQueAutomations);
      },
      toggleAutomation: (section, automationId) => {
        set((state) => ({
          iQueAutomations: {
            ...state.iQueAutomations,
            [section]: {
              ...state.iQueAutomations[section],
              automations: state.iQueAutomations[section].automations.map((a) =>
                a.id === automationId ? { ...a, enabled: !a.enabled } : a
              ),
            },
          },
        }));
        schedulePersistAutomations(get().iQueAutomations);
      },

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
      tasks: DEV_SEED_TASKS,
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
      resetSessionState: () => {
        set({
          userId: null,
          userName: null,
          userEmail: null,
          role: 'Mastermind',
          isDevSandbox: false,
          agencyId: null,
          agencyName: null,
          subscriptionTier: 'none',
          subscriptionStatus: 'inactive',
          activeEventId: null,
          liteMode: false,
          dashboardPreferences: null,
          iQueAutomations: DEFAULT_AUTOMATIONS,
          tasks: [],
          toasts: [],
          isTaskModalOpen: false,
          editingTask: null,
          isAutomationPanelOpen: false,
        });
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem('upque-storage');
          } catch {
            // ignore
          }
        }
      },
    }),
    {
      name: 'upque-storage',
      partialize: (state) => ({
        userId: state.userId,
        userName: state.userName,
        userEmail: state.userEmail,
        role: state.role,
        isDevSandbox: state.isDevSandbox,
        agencyId: state.agencyId,
        agencyName: state.agencyName,
        subscriptionTier: state.subscriptionTier,
        subscriptionStatus: state.subscriptionStatus,
        minMarginAlertPct: state.minMarginAlertPct,
        iQueConfidenceThreshold: state.iQueConfidenceThreshold,
        activeEventId: state.activeEventId,
        liteMode: state.liteMode,
        dashboardPreferences: state.dashboardPreferences,
        iQueAutomations: state.iQueAutomations,
        tasks: state.tasks,
      }),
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
