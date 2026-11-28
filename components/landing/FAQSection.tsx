'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus } from 'lucide-react';

const faqs = [
  {
    question: 'How is upQue different from other event management tools?',
    answer: 'upQue is purpose-built for production agencies, not just event registration. It combines multi-tenant role management, financial ledgers, vendor ecosystems, AI-powered timelines, and offline-first architecture into a single platform — replacing the 5-6 tools most agencies cobble together.',
  },
  {
    question: 'Can my clients access the platform?',
    answer: 'Absolutely. Clients get their own branded portal where they can view timelines, upload mood board content, approve documents, and communicate with your team. They never see internal financials or vendor data.',
  },
  {
    question: 'Does upQue work offline?',
    answer: 'Yes. upQue uses an offline-first architecture that stores all critical data locally. You can manage events, update tasks, and view documents with zero connectivity. All changes sync automatically when you reconnect.',
  },
  {
    question: 'What integrations are available?',
    answer: 'upQue integrates with QuickBooks for accounting, Stripe for payments, and supports import/export from common event planning tools. Our API is available on the Enterprise plan for custom integrations.',
  },
  {
    question: 'Is my data secure?',
    answer: 'Data security is our top priority. upQue is SOC 2 Type II certified, uses end-to-end encryption, and provides role-based access controls. Multi-tenant architecture ensures complete data isolation between agencies.',
  },
  {
    question: 'Can I cancel anytime?',
    answer: 'Yes. There are no long-term contracts. You can upgrade, downgrade, or cancel your plan at any time. If you cancel, you retain access through the end of your billing period and can export all your data.',
  },
];

function FAQItem({ faq, isOpen, toggle }: { faq: typeof faqs[0]; isOpen: boolean; toggle: () => void }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#0c0c12]/80 px-4 hover:border-indigo-500/25 transition-colors">
      <button
        onClick={toggle}
        className="flex items-center justify-between w-full py-3.5 text-left group"
      >
        <span className={`text-[13.5px] sm:text-[14px] font-medium transition-colors pr-3 ${isOpen ? 'text-white' : 'text-zinc-300 group-hover:text-white'}`}>
          {faq.question}
        </span>
        <div className={`shrink-0 w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${isOpen ? 'bg-indigo-500/20 border-indigo-500/40' : 'border-white/10'}`}>
          {isOpen ? (
            <Minus className="w-3 h-3 text-indigo-400" />
          ) : (
            <Plus className="w-3 h-3 text-zinc-400" />
          )}
        </div>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="pb-3.5 text-[12.5px] sm:text-[13px] leading-relaxed text-zinc-400">
              {faq.answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="relative py-10 sm:py-14 md:py-16 border-t border-white/[0.04]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="text-center mb-6 sm:mb-8"
        >
          <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-widest text-indigo-400 mb-2">
            FAQ
          </p>
          <h2 className="text-[24px] sm:text-3xl md:text-4xl font-bold tracking-tight text-white">
            Questions? <span className="text-zinc-500">Answers.</span>
          </h2>
        </motion.div>

        {/* 2-column grid on md+ cuts vertical FAQ scroll height in half */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 items-start">
          {faqs.map((faq, i) => (
            <FAQItem
              key={i}
              faq={faq}
              isOpen={openIndex === i}
              toggle={() => setOpenIndex(openIndex === i ? null : i)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
