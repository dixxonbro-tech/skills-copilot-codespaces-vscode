'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, X, Send, Bot, Loader2, History, Check, Shield, Info, 
  MessageSquare, Zap, FileText, DollarSign, Users, Calendar, 
  BarChart3, Settings, ClipboardList, Store, Keyboard
} from 'lucide-react';

// ─── Context Detection ──────────────────────────────────────────
type ZynnContext = 'dashboard' | 'events' | 'financials' | 'tasks' | 'vendors' | 'analytics' | 'documents' | 'settings' | 'team' | 'general';

const CONTEXT_CONFIG: Record<ZynnContext, { 
  label: string; 
  icon: React.ElementType; 
  color: string;
  welcome: string; 
  suggestions: string[];
}> = {
  dashboard: {
    label: 'Command Center',
    icon: Zap,
    color: 'from-purple-500 to-indigo-600',
    welcome: "I'm watching your agency's pulse. What would you like me to help with today?",
    suggestions: ['Summarize today\'s tasks', 'Show upcoming events', 'Revenue snapshot'],
  },
  events: {
    label: 'Event Planning',
    icon: Calendar,
    color: 'from-emerald-500 to-teal-600',
    welcome: "I can help you plan, organize, and track your events. What do you need?",
    suggestions: ['Create event checklist', 'Suggest timeline for wedding', 'Vendor recommendations'],
  },
  financials: {
    label: 'Financial Command',
    icon: DollarSign,
    color: 'from-amber-500 to-orange-600',
    welcome: "I'm analyzing your financials. Need help with margins, invoices, or vendor splits?",
    suggestions: ['Analyze profit margins', 'Draft invoice for client', 'Optimize vendor costs'],
  },
  tasks: {
    label: 'Task Engine',
    icon: ClipboardList,
    color: 'from-indigo-500 to-blue-600',
    welcome: "I can generate task lists, prioritize your workload, and automate follow-ups.",
    suggestions: ['Generate tasks for new event', 'Prioritize my to-do list', 'Create follow-up reminders'],
  },
  vendors: {
    label: 'Vendor Roster',
    icon: Store,
    color: 'from-blue-500 to-cyan-600',
    welcome: "Need help evaluating vendors, negotiating rates, or finding new ones?",
    suggestions: ['Compare vendor rates', 'Draft vendor outreach email', 'Rate card template'],
  },
  analytics: {
    label: 'Analytics',
    icon: BarChart3,
    color: 'from-pink-500 to-rose-600',
    welcome: "I can break down your performance data and surface actionable insights.",
    suggestions: ['Monthly performance summary', 'Revenue trend analysis', 'Client retention rate'],
  },
  documents: {
    label: 'Documents',
    icon: FileText,
    color: 'from-violet-500 to-purple-600',
    welcome: "I can help draft contracts, proposals, and other documents for your events.",
    suggestions: ['Draft event contract', 'Generate proposal template', 'Add force majeure clause'],
  },
  settings: {
    label: 'Settings',
    icon: Settings,
    color: 'from-zinc-500 to-zinc-600',
    welcome: "Need help configuring your agency settings or integrations?",
    suggestions: ['Setup Stripe integration', 'Configure booking widget', 'Team permission guide'],
  },
  team: {
    label: 'Team Management',
    icon: Users,
    color: 'from-emerald-500 to-green-600',
    welcome: "I can help you manage roles, draft onboarding messages, or plan team capacity.",
    suggestions: ['Draft team welcome email', 'Role permission breakdown', 'Capacity planning'],
  },
  general: {
    label: 'General',
    icon: Bot,
    color: 'from-indigo-500 to-purple-600',
    welcome: "Hi! I'm Zynn, your AI assistant. How can I help you today?",
    suggestions: ['What can you do?', 'Help me get started', 'Best practices for events'],
  },
};

function detectContext(pathname: string): ZynnContext {
  if (pathname.includes('/events')) return 'events';
  if (pathname.includes('/financials')) return 'financials';
  if (pathname.includes('/tasks')) return 'tasks';
  if (pathname.includes('/vendors')) return 'vendors';
  if (pathname.includes('/analytics')) return 'analytics';
  if (pathname.includes('/documents')) return 'documents';
  if (pathname.includes('/settings')) return 'settings';
  if (pathname.includes('/team')) return 'team';
  if (pathname === '/dashboard') return 'dashboard';
  return 'general';
}

// ─── Message Types ──────────────────────────────────────────────
type Message = {
  id: string;
  role: 'zynn' | 'user';
  content: string;
  action?: {
    type: string;
    text: string;
    data?: any;
  };
  status?: 'pending' | 'approved' | 'rejected';
};

// ─── Tier Feature Access Map ─────────────────────────────────────
type Tier = 'starter' | 'professional' | 'enterprise';

const TIER_FEATURES: Record<string, { minTier: Tier; nav: string; label: string }> = {
  'events':          { minTier: 'starter',      nav: '/dashboard/events',     label: 'Events Pipeline' },
  'basic_docs':      { minTier: 'starter',      nav: '/dashboard/documents',  label: 'Document Templates' },
  'vendors':         { minTier: 'starter',      nav: '/dashboard/vendors',    label: 'Vendor Directory' },
  'tasks':           { minTier: 'professional', nav: '/dashboard/tasks',      label: 'Zynn Task Engine' },
  'financials':      { minTier: 'professional', nav: '/dashboard/financials', label: 'Financial Dashboard' },
  'advanced_docs':   { minTier: 'professional', nav: '/dashboard/documents',  label: 'E-Signature Contracts' },
  'client_portal':   { minTier: 'professional', nav: '/signing',             label: 'Client Portal' },
  'analytics':       { minTier: 'enterprise',   nav: '/dashboard/analytics',  label: 'Deep Analytics & ROI' },
  'vendor_checks':   { minTier: 'enterprise',   nav: '/dashboard/vendors',    label: 'Vendor Background Checks' },
  'custom_training': { minTier: 'enterprise',   nav: '/dashboard/settings',   label: 'Custom Zynn Training' },
  'white_label':     { minTier: 'enterprise',   nav: '/dashboard/settings',   label: 'White-Labeled Portal' },
  'team':            { minTier: 'professional', nav: '/dashboard/team',       label: 'Team Management' },
  'settings':        { minTier: 'starter',      nav: '/dashboard/settings',   label: 'System Settings' },
  'booking':         { minTier: 'starter',      nav: '/dashboard/settings/booking-widget', label: 'Booking Widget' },
};

const TIER_ORDER: Tier[] = ['starter', 'professional', 'enterprise'];
const tierMeetsMin = (current: Tier, required: Tier) => TIER_ORDER.indexOf(current) >= TIER_ORDER.indexOf(required);

// ─── Simulated AI Responses ──────────────────────────────────────
function generateResponse(input: string, context: ZynnContext): Message {
  const id = `zynn-${Date.now()}`;
  const lower = input.toLowerCase();
  const currentTier: Tier = 'professional'; // TODO: pull from MastermindContext

  // ── 1. NAVIGATION & FEATURE GUIDE ──
  if (lower.includes('where') || lower.includes('how do i') || lower.includes('find') || lower.includes('navigate') || lower.includes('show me') || lower.includes('go to') || lower.includes('take me')) {
    // Match user intent to a feature
    for (const [key, feat] of Object.entries(TIER_FEATURES)) {
      const keywords = feat.label.toLowerCase().split(/[\s&]+/);
      if (keywords.some(k => k.length > 3 && lower.includes(k))) {
        if (!tierMeetsMin(currentTier, feat.minTier)) {
          return {
            id, role: 'zynn',
            content: `🔒 **${feat.label}** requires the **${feat.minTier.charAt(0).toUpperCase() + feat.minTier.slice(1)}** tier.\n\nYour current plan is **${currentTier.charAt(0).toUpperCase() + currentTier.slice(1)}**. You can upgrade in **Settings → Integrations** to unlock this feature.`,
            action: { type: 'navigate', text: `Go to Settings to upgrade → ${feat.minTier}` },
            status: 'pending'
          };
        }
        return {
          id, role: 'zynn',
          content: `📍 **${feat.label}** is available on your plan!\n\nNavigate to **${feat.nav.replace('/dashboard/', '')}** from the sidebar, or I can take you there directly.`,
          action: { type: 'navigate', text: `Navigate to ${feat.label}` },
          status: 'pending'
        };
      }
    }
    return {
      id, role: 'zynn',
      content: "Here's a quick map of your dashboard:\n\n• **Events** — Create & manage event pipeline\n• **Tasks** — AI-generated to-do engine *(Pro+)*\n• **Financials** — Invoices, splits & margins *(Pro+)*\n• **Vendors** — Your vendor & staff roster\n• **Documents** — Contracts & proposals\n• **Analytics** — Deep ROI tracking *(Enterprise)*\n• **Team** — Roles & permissions *(Pro+)*\n• **Settings** — Profile, integrations, booking widget\n\nJust tell me what you're looking for and I'll guide you there!"
    };
  }

  // ── 2. DOCUMENT GENERATION ──
  if (lower.includes('draft') || lower.includes('generate') || lower.includes('write') || lower.includes('create') || lower.includes('template')) {
    if (lower.includes('contract') || lower.includes('agreement')) {
      return {
        id, role: 'zynn',
        content: "I'll draft a professional service agreement. Here's the structure:\n\n**1. Engagement** — Scope of services & event details\n**2. Investment** — Total budget, deposit %, payment schedule\n**3. Cancellation** — Refund policy & force majeure\n**4. Responsibilities** — Client obligations & timelines\n**5. Liability** — Insurance & limitation clauses\n**6. Signatures** — Digital execution block\n\nI'll pre-fill it with your agency name and standard terms.",
        action: { type: 'generate_document', text: 'Generate Master Service Agreement' },
        status: 'pending'
      };
    }
    if (lower.includes('proposal')) {
      return {
        id, role: 'zynn',
        content: "I'll create a branded event proposal with:\n\n• **Cover Page** — Agency branding & event name\n• **Vision Statement** — Creative direction overview\n• **Service Packages** — Tiered pricing options\n• **Timeline** — Key milestones & deadlines\n• **Investment Summary** — Itemized cost breakdown\n• **Next Steps** — CTA with booking link\n\nWhich event should I base this on?",
        action: { type: 'generate_document', text: 'Generate Event Proposal Template' },
        status: 'pending'
      };
    }
    if (lower.includes('invoice')) {
      return {
        id, role: 'zynn',
        content: "I'll generate a Stripe-ready invoice with:\n\n• **Client Details** — Name, email, billing address\n• **Line Items** — Services rendered with unit pricing\n• **Tax Calculation** — Auto-applied based on jurisdiction\n• **Payment Terms** — Net 30 with late fee policy\n• **Branding** — Your agency logo & colors\n\nShall I include a 10% service fee and standard tax?",
        action: { type: 'generate_invoice', text: 'Generate invoice with service fee + tax' },
        status: 'pending'
      };
    }
    // Tasks context
    if (lower.includes('task') || context === 'tasks') {
      return {
        id, role: 'zynn',
        content: "I'll generate a full task set based on your event type:\n\n✅ Confirm venue reservation\n✅ Send vendor contracts for signatures\n✅ Finalize guest list & seating chart\n✅ Schedule venue walkthrough\n✅ Order rentals & supplies\n✅ Coordinate day-of staffing\n✅ Send client reminder (2 weeks)\n✅ Final vendor confirmation call\n\nShall I create these as individual tasks?",
        action: { type: 'generate_tasks', text: 'Create 8 event preparation tasks' },
        status: 'pending'
      };
    }
    if (lower.includes('email') || lower.includes('outreach')) {
      return {
        id, role: 'zynn',
        content: "Here's a professional vendor outreach template:\n\n---\n**Subject:** Partnership Inquiry — [Agency Name] Events\n\nHi [Vendor Name],\n\nI'm reaching out from [Agency Name]. We specialize in [event types] and are expanding our preferred vendor network.\n\nWe'd love to discuss:\n• Your availability for upcoming events\n• Rate cards and package options\n• Portfolio/references\n\nWould you have 15 minutes this week for a quick call?\n\nBest regards,\n[Your Name]\n\n---\n\nWant me to customize this for a specific vendor?"
      };
    }
  }

  // ── 3. ANALYTICS & REPORTS ──
  if (lower.includes('analytic') || lower.includes('report') || lower.includes('summary') || lower.includes('snapshot') || lower.includes('performance') || lower.includes('revenue') || lower.includes('roi')) {
    if (!tierMeetsMin(currentTier, 'professional')) {
      return {
        id, role: 'zynn',
        content: "📊 Analytics requires the **Professional** tier or higher.\n\nUpgrade your plan to access:\n• Revenue trend analysis\n• Profit margin breakdowns\n• Client retention metrics\n• Event ROI calculations"
      };
    }
    if (lower.includes('revenue') || lower.includes('snapshot')) {
      return {
        id, role: 'zynn',
        content: "📊 **Revenue Snapshot — Q4 2026**\n\n| Metric | Value | Trend |\n|--------|-------|-------|\n| Total Revenue | $245,000 | ↑ 18% |\n| Active Events | 12 | ↑ 3 |\n| Avg. Event Value | $20,417 | ↑ 5% |\n| Profit Margin | 22% | → Stable |\n| Outstanding Invoices | $34,500 | 3 pending |\n\n**Top Revenue Source:** Weddings (62%)\n**Fastest Growing:** Corporate events (↑ 45%)\n\nWant me to export this as a PDF report?"
      };
    }
    if (lower.includes('margin') || lower.includes('profit') || lower.includes('expense')) {
      return {
        id, role: 'zynn',
        content: "💰 **Profit Margin Analysis**\n\n| Category | Revenue | Costs | Margin |\n|----------|---------|-------|--------|\n| Weddings | $152K | $112K | 26.3% |\n| Corporate | $58K | $48K | 17.2% |\n| Social | $35K | $29K | 17.1% |\n\n**Insight:** Your wedding margins are strong at 26.3%. Corporate events have the most room for improvement — catering costs are 40% of spend vs. industry avg of 32%.\n\nShall I suggest specific cost optimizations?",
        action: { type: 'suggest_split', text: 'Optimize corporate event vendor allocation' },
        status: 'pending'
      };
    }
    return {
      id, role: 'zynn',
      content: "📈 **Monthly Performance Summary**\n\n• **Events Completed:** 4 (all rated 4.5+ by clients)\n• **Revenue:** $67,800 (↑ 12% from last month)\n• **New Leads:** 8 (5 converted to bookings)\n• **Task Completion Rate:** 94%\n• **Vendor Satisfaction:** 4.7/5.0\n• **Client Retention:** 89%\n\nYour agency is performing above industry benchmarks in revenue growth and client satisfaction. The main area for improvement is lead conversion (62% vs. target 75%).\n\nWant me to drill into any specific metric?"
    };
  }

  // ── 4. CONTEXT-SPECIFIC RESPONSES ──
  if (context === 'financials') {
    if (lower.includes('margin') || lower.includes('profit')) {
      return {
        id, role: 'zynn',
        content: 'Your average profit margin is 22%. Catering is your largest expense at 35%. Reducing vendor costs by 5% would improve margins to ~26%.',
        action: { type: 'suggest_split', text: 'Optimize vendor cost allocation by 5%' },
        status: 'pending'
      };
    }
    if (lower.includes('invoice') || lower.includes('bill')) {
      return {
        id, role: 'zynn',
        content: 'I can draft an invoice based on your active event with service fees and tax calculations included.',
        action: { type: 'update_invoice', text: 'Generate invoice with 10% service fee + 8.5% tax' },
        status: 'pending'
      };
    }
    if (lower.includes('split') || lower.includes('vendor')) {
      return {
        id, role: 'zynn',
        content: "Here's your current vendor split for the active event:\n\n• **Venue** — 35% ($15,750)\n• **Catering** — 28% ($12,600)\n• **Entertainment** — 12% ($5,400)\n• **Decor/Florals** — 10% ($4,500)\n• **Photography** — 8% ($3,600)\n• **Your Margin** — 7% ($3,150)\n\nI'd recommend negotiating catering down by 3% to boost your margin to 10%."
      };
    }
  }

  if (context === 'events') {
    if (lower.includes('checklist') || lower.includes('timeline')) {
      return {
        id, role: 'zynn',
        content: "Here's a standard event planning timeline:\n\n• **12 weeks out** — Book venue & primary vendors\n• **8 weeks** — Finalize menu, décor, entertainment\n• **4 weeks** — Confirm all vendors, send reminders\n• **2 weeks** — Final walkthrough, seating chart\n• **1 week** — Day-of timeline, emergency contacts\n• **Day of** — Setup coordination & real-time adjustments\n\nWant me to generate specific tasks for any phase?"
      };
    }
  }

  if (context === 'vendors') {
    if (lower.includes('compare') || lower.includes('rate') || lower.includes('cost')) {
      return {
        id, role: 'zynn',
        content: "Here's your vendor rate comparison:\n\n| Category | Avg Rate | Your Best |\n|----------|----------|----------|\n| DJ/Entertainment | $150/hr | DJ Matrix |\n| Photography | $300/hr | Lumiere |\n| Catering | $120/head | Gourmet Canvas |\n| Florals | Custom | Oasis Floral |\n\nYour preferred vendors are competitively priced. Want me to draft a rate negotiation email?"
      };
    }
  }

  // ── 5. HELP & ONBOARDING ──
  if (lower.includes('help') || lower.includes('what can you do') || lower.includes('get started') || lower.includes('how to')) {
    return {
      id, role: 'zynn',
      content: "I'm Zynn — your AI-powered agency assistant. Here's what I can do:\n\n🔧 **Navigate** — \"Where do I find invoices?\" \"Show me analytics\"\n📝 **Generate** — \"Draft a contract\" \"Write a vendor email\" \"Create tasks\"\n📊 **Analyze** — \"Revenue snapshot\" \"Profit margins\" \"Monthly report\"\n🎯 **Advise** — \"Optimize my costs\" \"Best practices for weddings\"\n🔐 **Tier Guide** — \"What's in my plan?\" \"What features do I unlock?\"\n\nI adapt to whichever page you're on. Try asking me anything!"
    };
  }

  if (lower.includes('plan') || lower.includes('tier') || lower.includes('upgrade') || lower.includes('pricing')) {
    const tierName = currentTier.charAt(0).toUpperCase() + currentTier.slice(1);
    return {
      id, role: 'zynn',
      content: `You're on the **${tierName}** plan. Here's what each tier includes:\n\n**Starter** ($49/mo)\n• Up to 5 events/mo • Basic templates • Vendor directory\n\n**Professional** ($149/mo) ← *Your plan*\n• Unlimited events • E-signatures • Full financials\n• Client portal • Zynn Task Engine • Team management\n\n**Enterprise** ($399/mo)\n• Everything in Pro • Deep analytics & ROI\n• Custom Zynn training • White-labeled portal\n• Vendor background checks • Dedicated account manager\n\nWant to explore upgrading to unlock more features?`
    };
  }

  // ── 6. GENERAL FALLBACK ──
  const fallbacks = [
    "That's a great question. Based on your current setup, I'd recommend reviewing your event pipeline — you have 3 events in active planning. Want me to prioritize them?",
    "I can definitely help with that. Let me analyze your data and provide specific recommendations. Anything else on your mind?",
    "Great idea! I've seen agencies boost efficiency by 30% with that approach. Let me draft action steps for you.",
    "I'm here to help! Try asking me to draft a document, pull a report, or navigate to a specific feature. I adapt to whichever page you're viewing."
  ];
  
  return {
    id, role: 'zynn',
    content: fallbacks[Math.floor(Math.random() * fallbacks.length)]
  };
}

// ─── Global Zynn FAB Component ──────────────────────────────────
export function GlobalZynnFAB() {
  const pathname = usePathname();
  const context = detectContext(pathname);
  const config = CONTEXT_CONFIG[context];
  
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [pulseVisible, setPulseVisible] = useState(true);
  const [hasUnread, setHasUnread] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const prevContextRef = useRef(context);

  // Reset messages when context changes
  useEffect(() => {
    if (prevContextRef.current !== context) {
      setMessages([{
        id: `welcome-${Date.now()}`,
        role: 'zynn',
        content: config.welcome
      }]);
      prevContextRef.current = context;
    }
  }, [context, config.welcome]);

  // Initial welcome
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{
        id: 'welcome-init',
        role: 'zynn',
        content: config.welcome
      }]);
    }
  }, []);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
      setHasUnread(false);
    }
  }, [isOpen]);

  // Hide pulse after 10s
  useEffect(() => {
    const timer = setTimeout(() => setPulseVisible(false), 10000);
    return () => clearTimeout(timer);
  }, []);

  // ⌘+J keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'j') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMsg: Message = { id: `user-${Date.now()}`, role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const response = generateResponse(currentInput, context);
      setMessages(prev => [...prev, response]);
      setIsTyping(false);
      if (!isOpen) setHasUnread(true);
    }, 1200 + Math.random() * 800);
  }, [input, isTyping, context, isOpen]);

  const handleSuggestion = (text: string) => {
    setInput(text);
    setTimeout(() => {
      const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
      const userMsg: Message = { id: `user-${Date.now()}`, role: 'user', content: text };
      setMessages(prev => [...prev, userMsg]);
      setInput('');
      setIsTyping(true);

      setTimeout(() => {
        const response = generateResponse(text, context);
        setMessages(prev => [...prev, response]);
        setIsTyping(false);
      }, 1200 + Math.random() * 800);
    }, 100);
  };

  const handleActionReview = (msgId: string, action: Message['action'], decision: 'approved' | 'rejected') => {
    setMessages(prev => prev.map(msg => 
      msg.id === msgId ? { ...msg, status: decision } : msg
    ));
    
    if (decision === 'approved') {
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: `confirm-${Date.now()}`,
          role: 'zynn',
          content: `✅ Done! I've applied "${action?.text}" to your ${config.label}. The changes are now reflected in your workspace.`
        }]);
      }, 600);
    }
  };

  return (
    <>
      {/* ── Floating Action Button ────────────────────────────── */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', damping: 15, stiffness: 200 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-8 right-8 z-[60] group"
          >
            {/* Pulse ring */}
            {pulseVisible && (
              <span className="absolute inset-0 rounded-full bg-indigo-500/30 animate-ping" />
            )}
            
            {/* Unread dot */}
            {hasUnread && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-[#0a0a0a] z-10" />
            )}
            
            <div className={`relative w-14 h-14 rounded-full bg-gradient-to-br ${config.color} flex items-center justify-center shadow-2xl shadow-indigo-500/30 group-hover:scale-110 group-active:scale-95 transition-transform`}>
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            
            {/* Tooltip */}
            <div className="absolute bottom-full right-0 mb-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              <div className="bg-black/90 text-white text-xs font-medium px-3 py-1.5 rounded-lg whitespace-nowrap flex items-center gap-2 border border-white/10">
                <Sparkles className="w-3 h-3 text-indigo-400" />
                Ask Zynn
                <kbd className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded font-mono">⌘J</kbd>
              </div>
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* ── Slide-out Panel ─────────────────────────────────── */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/20 z-[59] backdrop-blur-[2px]"
            />
            
            {/* Panel */}
            <motion.div
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 250 }}
              className="fixed right-0 top-0 bottom-0 w-[420px] max-w-[95vw] bg-[#0c0c0c] border-l border-white/10 flex flex-col z-[60] shadow-[-30px_0_60px_rgba(0,0,0,0.6)]"
            >
              {/* ── Header ── */}
              <div className={`p-4 border-b border-white/10 bg-gradient-to-r ${config.color} bg-opacity-10`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${config.color} flex items-center justify-center shadow-lg`}>
                      <Bot className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-white font-bold text-sm tracking-tight">Zynn AI</h3>
                      <p className="text-[11px] text-white/60 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                        {config.label} Mode
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-[10px] text-white/40 bg-white/10 px-2 py-1 rounded font-mono flex items-center gap-1">
                      <Keyboard className="w-3 h-3" /> ⌘J
                    </div>
                    <button 
                      onClick={() => setIsOpen(false)}
                      className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* ── Quick Actions / Suggestions ── */}
              {messages.length <= 1 && (
                <div className="px-4 py-3 border-b border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold mb-2">Suggested Prompts</p>
                  <div className="flex flex-wrap gap-2">
                    {config.suggestions.map((suggestion, i) => (
                      <button
                        key={i}
                        onClick={() => handleSuggestion(suggestion)}
                        className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-xs text-zinc-300 hover:text-white transition-all hover:border-indigo-500/30"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Messages ── */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {messages.map((msg) => (
                  <motion.div 
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                  >
                    {msg.role === 'zynn' && (
                      <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${config.color} flex items-center justify-center shrink-0 shadow-md`}>
                        <Sparkles className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                    <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-tr-sm' 
                        : 'bg-white/[0.06] text-zinc-200 border border-white/10 rounded-tl-sm'
                    }`}>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      
                      {msg.action && (
                        <div className="mt-3 p-3 bg-black/40 rounded-xl border border-white/10">
                          <p className="text-[10px] text-zinc-500 uppercase font-bold mb-2 tracking-widest">Proposed Action</p>
                          <p className="text-sm text-zinc-300 italic border-l-2 border-indigo-500 pl-3 mb-3">"{msg.action.text}"</p>
                          
                          {msg.status === 'pending' && (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleActionReview(msg.id, msg.action, 'approved')}
                                className="flex-1 py-2 flex items-center justify-center gap-1.5 bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 text-xs font-medium rounded-lg hover:bg-emerald-500/25 transition-colors"
                              >
                                <Check className="w-3 h-3" /> Approve
                              </button>
                              <button
                                onClick={() => handleActionReview(msg.id, msg.action, 'rejected')}
                                className="flex-1 py-2 flex items-center justify-center gap-1.5 bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-medium rounded-lg hover:bg-red-500/20 transition-colors"
                              >
                                <X className="w-3 h-3" /> Reject
                              </button>
                            </div>
                          )}

                          {msg.status === 'approved' && (
                            <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg">
                              <Check className="w-3 h-3" /> Applied successfully
                            </div>
                          )}

                          {msg.status === 'rejected' && (
                            <div className="flex items-center gap-1.5 text-xs text-zinc-500 bg-white/5 px-3 py-1.5 rounded-lg">
                              <X className="w-3 h-3" /> Dismissed
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
                
                {isTyping && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex gap-3"
                  >
                    <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${config.color} flex items-center justify-center shrink-0`}>
                      <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
                    </div>
                    <div className="bg-white/[0.06] border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3">
                      <div className="flex gap-1.5">
                        <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </motion.div>
                )}
                
                <div ref={messagesEndRef} />
              </div>

              {/* ── Input Area ── */}
              <form onSubmit={handleSubmit} className="p-4 border-t border-white/10 bg-black/30 shrink-0">
                <div className="relative flex items-end bg-[#161616] border border-white/10 rounded-xl focus-within:border-indigo-500/50 transition-colors p-2">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmit(e);
                      }
                    }}
                    placeholder={`Ask Zynn about ${config.label.toLowerCase()}...`}
                    className="w-full bg-transparent border-none text-sm text-white focus:outline-none resize-none min-h-[40px] max-h-[120px] custom-scrollbar py-1 px-2 placeholder-zinc-600"
                    rows={1}
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || isTyping}
                    className="w-8 h-8 shrink-0 flex items-center justify-center bg-indigo-600 rounded-lg text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-indigo-500 transition-colors ml-2"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[10px] text-zinc-600 text-center mt-2">
                  Zynn AI • Contextual assistance for {config.label}
                </p>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
