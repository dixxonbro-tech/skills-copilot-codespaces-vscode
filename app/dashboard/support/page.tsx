'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HelpCircle, Search, PlayCircle, MessageSquare, Mail,
  ChevronDown, ChevronRight, BookOpen, Video, FileText,
  CheckCircle2, Zap, Shield, Users, Settings, CreditCard,
  ExternalLink, ThumbsUp, ThumbsDown, ArrowRight, Bot, Send
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Article {
  id: string;
  title: string;
  category: string;
  readTime: string;
  popular?: boolean;
}

interface FAQ {
  q: string;
  a: string;
  category: string;
}

interface Tutorial {
  id: string;
  title: string;
  duration: string;
  category: string;
  thumb: string;
}

// ── Mock data ─────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: 'all',         label: 'All Topics',       icon: BookOpen    },
  { id: 'getting-started', label: 'Getting Started',  icon: Zap     },
  { id: 'events',      label: 'Events & Timelines', icon: CheckCircle2},
  { id: 'billing',     label: 'Billing & Plans',   icon: CreditCard  },
  { id: 'vendors',     label: 'Vendors & Staff',   icon: Users       },
  { id: 'settings',    label: 'Account & Settings', icon: Settings   },
  { id: 'security',    label: 'Privacy & Security', icon: Shield     },
];

const ARTICLES: Article[] = [
  { id: '1', title: 'Setting up your first event from scratch',            category: 'getting-started', readTime: '4 min read', popular: true  },
  { id: '2', title: 'How to use the Active Event Timeline Editor',          category: 'events',          readTime: '6 min read', popular: true  },
  { id: '3', title: 'Understanding vendor staff tags in the timeline',      category: 'events',          readTime: '3 min read'                  },
  { id: '4', title: 'Inviting coordinators and assigning roles',            category: 'vendors',         readTime: '5 min read', popular: true  },
  { id: '5', title: 'Connecting Stripe for payout management',              category: 'billing',         readTime: '7 min read'                  },
  { id: '6', title: 'How Zynn AI makes decisions — understanding triage',   category: 'getting-started', readTime: '8 min read', popular: true  },
  { id: '7', title: 'Enabling offline mode and syncing changes',            category: 'settings',        readTime: '4 min read'                  },
  { id: '8', title: 'Two-factor authentication setup guide',                category: 'security',        readTime: '3 min read'                  },
  { id: '9', title: 'Exporting event reports and timelines to PDF',         category: 'events',          readTime: '2 min read'                  },
  { id:'10', title: 'Managing plan upgrades and ZT Card capacity',          category: 'billing',         readTime: '5 min read'                  },
];

const FAQS: FAQ[] = [
  { q: 'What is the difference between Mastermind and Coordinator roles?',                  a: 'Mastermind is the agency owner with full platform access including billing, analytics, and system settings. Coordinators are staff members who manage events and vendors but cannot access billing or company settings.', category: 'getting-started' },
  { q: 'How does the Day-of Timeline differ from the Editor?',                              a: 'The Editor is for building and editing the timeline in advance. The Day-of (Live) view is a locked, real-time execution view that vendors and staff use during the actual event — it cannot be edited while live.', category: 'events' },
  { q: 'Can clients see my full financial data?',                                           a: 'No. Clients only see their own invoice and payment history in the Client Portal. All agency-level financials, profit margins, and vendor costs are hidden from the client view.', category: 'billing' },
  { q: 'What happens if I lose internet connection during an event?',                       a: 'Zyntune supports offline-first operations. The timeline and critical event data are cached locally. Any updates made offline will sync automatically when connection is restored. You\'ll see the sync indicator in the top bar.', category: 'events' },
  { q: 'How does Zynn AI decide which vendor gaps to flag?',                                a: 'Zynn AI cross-references your event timeline, assigned vendor roster, and historical booking patterns. It flags gaps based on typical vendor types required for the event type and time blocks without assignments.', category: 'getting-started' },
];

const TUTORIALS: Tutorial[] = [
  { id: '1', title: 'Zyntune Platform Tour (5 min)',               duration: '5:12', category: 'getting-started', thumb: '🎬' },
  { id: '2', title: 'Building Your First Event Timeline',          duration: '8:34', category: 'events',          thumb: '⏱️' },
  { id: '3', title: 'Client Portal Walkthrough',                   duration: '4:50', category: 'events',          thumb: '👤' },
  { id: '4', title: 'Using the Collaboration Station',             duration: '6:15', category: 'events',          thumb: '🤝' },
  { id: '5', title: 'Setting Up Vendor Assignments',               duration: '7:02', category: 'vendors',         thumb: '👥' },
  { id: '6', title: 'Understanding Zynn AI Triage',                duration: '9:18', category: 'getting-started', thumb: '🤖' },
];

// ── Chat component ────────────────────────────────────────────────────────────

function LiveChatPanel() {
  const [messages, setMessages] = useState([
    { from: 'agent', text: 'Hi there! I\'m Maya from the Zyntune support team. How can I help you today?', time: 'Just now' },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const send = () => {
    if (!input.trim()) return;
    const userMsg = { from: 'user', text: input.trim(), time: 'Just now' };
    setMessages((p) => [...p, userMsg]);
    setInput('');
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages((p) => [...p, {
        from: 'agent',
        text: 'Great question! Let me look into that for you. In the meantime, you might find our article "Setting up your first event" helpful — it covers similar topics.',
        time: 'Just now',
      }]);
    }, 2000);
  };

  return (
    <div className="flex flex-col h-96">
      <div className="flex items-center gap-3 p-4 border-b border-white/10">
        <div className="relative">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-black">M</div>
          <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-zinc-900" />
        </div>
        <div>
          <p className="text-sm font-bold text-white">Maya — Support Agent</p>
          <p className="text-[10px] text-emerald-400 font-bold">● Online now</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed ${
              m.from === 'user'
                ? 'bg-indigo-600 text-white rounded-br-sm'
                : 'bg-white/5 border border-white/10 text-zinc-300 rounded-bl-sm'
            }`}>
              {m.text}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white/5 border border-white/10 rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-xl px-3 py-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="Type your message..."
            className="flex-1 bg-transparent text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none"
          />
          <button onClick={send} className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-all">
            <Send className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function SupportHubPage() {
  const [category,    setCategory]    = useState('all');
  const [search,      setSearch]      = useState('');
  const [openFaq,     setOpenFaq]     = useState<number | null>(null);
  const [activeView,  setActiveView]  = useState<'articles' | 'videos' | 'chat' | 'contact'>('articles');
  const [chatOpen,    setChatOpen]    = useState(false);

  const filteredArticles = ARTICLES.filter((a) => {
    const matchCat = category === 'all' || a.category === category;
    const matchSearch = a.title.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const filteredFaqs = FAQS.filter((f) =>
    category === 'all' || f.category === category
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black tracking-tight text-white">Support Hub</h1>
        <p className="text-zinc-400 mt-1">Troubleshooting guides, how-to videos, live chat, and more.</p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search articles, guides, and FAQs..."
          className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-6 py-4 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
        />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Video,        label: 'Video Tutorials',   desc: '15+ guides',        color: 'from-purple-500/10 to-pink-500/10',    border: 'border-purple-500/20',    text: 'text-purple-400',    action: () => setActiveView('videos')  },
          { icon: MessageSquare,label: 'Live Chat',          desc: 'Avg wait < 2 min',  color: 'from-emerald-500/10 to-teal-500/10',   border: 'border-emerald-500/20',   text: 'text-emerald-400',  action: () => setChatOpen(true)        },
          { icon: Mail,         label: 'Email Support',      desc: 'Reply in 24 hrs',   color: 'from-blue-500/10 to-indigo-500/10',    border: 'border-blue-500/20',      text: 'text-blue-400',     action: () => setActiveView('contact') },
          { icon: Bot,          label: 'Ask Zynn AI',        desc: 'Instant answers',   color: 'from-indigo-500/10 to-purple-500/10',  border: 'border-indigo-500/20',    text: 'text-indigo-400',   action: () => setActiveView('chat')    },
        ].map((item) => (
          <button
            key={item.label}
            onClick={item.action}
            className={`p-5 rounded-2xl border bg-gradient-to-br ${item.color} ${item.border} text-left hover:scale-[1.02] transition-all group`}
          >
            <item.icon className={`w-6 h-6 mb-3 ${item.text}`} />
            <p className="text-sm font-bold text-white">{item.label}</p>
            <p className="text-[10px] text-zinc-500 mt-0.5">{item.desc}</p>
          </button>
        ))}
      </div>

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
        {CATEGORIES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setCategory(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap transition-all shrink-0 ${
              category === id
                ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Articles + FAQs */}
        <div className="lg:col-span-2 space-y-6">
          {/* Articles */}
          <div>
            <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest mb-4">
              {filteredArticles.length} Article{filteredArticles.length !== 1 ? 's' : ''}
            </h2>
            <div className="space-y-2">
              {filteredArticles.map((article, i) => (
                <motion.button
                  key={article.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="w-full flex items-center justify-between p-4 border border-white/10 bg-white/5 hover:border-indigo-500/30 hover:bg-white/8 rounded-xl transition-all group text-left"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-zinc-500 group-hover:text-indigo-400 transition-colors shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-zinc-200 group-hover:text-white transition-colors">{article.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-zinc-600">{article.readTime}</span>
                        {article.popular && (
                          <span className="text-[9px] font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded-full uppercase tracking-widest">
                            Popular
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-indigo-400 transition-colors shrink-0" />
                </motion.button>
              ))}
            </div>
          </div>

          {/* FAQs */}
          {filteredFaqs.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest mb-4">Frequently Asked</h2>
              <div className="space-y-2">
                {filteredFaqs.map((faq, i) => (
                  <div key={i} className="border border-white/10 rounded-xl overflow-hidden">
                    <button
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      className="w-full flex items-center justify-between p-4 text-left hover:bg-white/5 transition-colors"
                    >
                      <span className="text-sm font-medium text-zinc-200 pr-4">{faq.q}</span>
                      {openFaq === i ? (
                        <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                      )}
                    </button>
                    <AnimatePresence>
                      {openFaq === i && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="px-4 pb-4 pt-0 border-t border-white/5">
                            <p className="text-sm text-zinc-400 leading-relaxed">{faq.a}</p>
                            <div className="flex items-center gap-3 mt-3">
                              <span className="text-[10px] text-zinc-600">Was this helpful?</span>
                              <button className="p-1 hover:text-emerald-400 text-zinc-600 transition-colors"><ThumbsUp className="w-3.5 h-3.5" /></button>
                              <button className="p-1 hover:text-red-400 text-zinc-600 transition-colors"><ThumbsDown className="w-3.5 h-3.5" /></button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Video tutorials */}
          <div className="p-5 border border-white/10 rounded-2xl bg-white/5">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <PlayCircle className="w-4 h-4 text-purple-400" /> Video Tutorials
            </h3>
            <div className="space-y-2">
              {TUTORIALS.slice(0, 4).map((t) => (
                <button
                  key={t.id}
                  className="w-full flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-black/20 hover:border-purple-500/30 hover:bg-purple-500/5 transition-all group text-left"
                >
                  <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-lg shrink-0">
                    {t.thumb}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-zinc-200 group-hover:text-white transition-colors truncate">{t.title}</p>
                    <p className="text-[10px] text-zinc-600 mt-0.5">{t.duration}</p>
                  </div>
                  <PlayCircle className="w-4 h-4 text-zinc-600 group-hover:text-purple-400 transition-colors shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Live chat */}
          <div className="border border-emerald-500/20 bg-emerald-500/5 rounded-2xl overflow-hidden">
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-emerald-400" /> Live Support
                </h3>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-[10px] font-bold text-emerald-400">3 agents online</span>
                </div>
              </div>
              {!chatOpen ? (
                <button
                  onClick={() => setChatOpen(true)}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-bold transition-all"
                >
                  Start Live Chat
                </button>
              ) : (
                <LiveChatPanel />
              )}
            </div>
          </div>

          {/* Contact options */}
          <div className="p-5 border border-white/10 rounded-2xl bg-white/5 space-y-3">
            <h3 className="text-sm font-bold text-white">Other Ways to Reach Us</h3>
            <a
              href="mailto:support@zyntune.site"
              className="flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-black/20 hover:border-blue-500/30 transition-all group"
            >
              <Mail className="w-4 h-4 text-blue-400" />
              <div>
                <p className="text-xs font-bold text-white">Email Support</p>
                <p className="text-[10px] text-zinc-500">support@zyntune.site</p>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-zinc-600 ml-auto group-hover:text-blue-400 transition-colors" />
            </a>
            <div className="flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-black/20">
              <HelpCircle className="w-4 h-4 text-zinc-500" />
              <div>
                <p className="text-xs font-bold text-zinc-300">Response time</p>
                <p className="text-[10px] text-zinc-500">Within 24 business hours</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
