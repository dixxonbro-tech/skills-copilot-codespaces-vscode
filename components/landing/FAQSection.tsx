'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus } from 'lucide-react';

const faqs = [
  {
    question: 'How is Zyntune different from other event management tools?',
    answer: 'Zyntune is purpose-built for production agencies, not just event registration. It combines multi-tenant role management, financial ledgers, vendor ecosystems, AI-powered timelines, and offline-first architecture into a single platform — replacing the 5-6 tools most agencies cobble together.',
  },
  {
    question: 'Can my clients access the platform?',
    answer: 'Absolutely. Clients get their own branded portal where they can view timelines, upload mood board content, approve documents, and communicate with your team. They never see internal financials or vendor data.',
  },
  {
    question: 'Does Zyntune work offline?',
    answer: 'Yes. Zyntune uses an offline-first architecture that stores all critical data locally. You can manage events, update tasks, and view documents with zero connectivity. All changes sync automatically when you reconnect.',
  },
  {
    question: 'What integrations are available?',
    answer: 'Zyntune integrates with QuickBooks for accounting, Stripe for payments, and supports import/export from common event planning tools. Our API is available on the Enterprise plan for custom integrations.',
  },
  {
    question: 'Is my data secure?',
    answer: 'Data security is our top priority. Zyntune is SOC 2 Type II certified, uses end-to-end encryption, and provides role-based access controls. Multi-tenant architecture ensures complete data isolation between agencies.',
  },
  {
    question: 'Can I cancel anytime?',
    answer: 'Yes. There are no long-term contracts. You can upgrade, downgrade, or cancel your plan at any time. If you cancel, you retain access through the end of your billing period and can export all your data.',
  },
];

function FAQItem({ faq, isOpen, toggle }: { faq: typeof faqs[0]; isOpen: boolean; toggle: () => void }) {
  return (
    <div className="border-b border-white/[0.06] last:border-0">
      <button
        onClick={toggle}
        className="flex items-center justify-between w-full py-4 sm:py-5 text-left group"
      >
        <span className={`text-[14px] sm:text-[15px] font-medium transition-colors pr-4 ${isOpen ? 'text-white' : 'text-white/60 group-hover:text-white/80'}`}>
          {faq.question}
        </span>
        <div className={`flex-shrink-0 w-6 h-6 rounded-full border border-white/10 flex items-center justify-center transition-colors ${isOpen ? 'bg-indigo-500/20 border-indigo-500/30' : ''}`}>
          {isOpen ? (
            <Minus className="w-3 h-3 text-indigo-400" />
          ) : (
            <Plus className="w-3 h-3 text-white/40" />
          )}
        </div>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <p className="pb-4 sm:pb-5 text-[13px] sm:text-[14px] leading-relaxed text-white/40 max-w-2xl">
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
    <section id="faq" className="relative py-16 sm:py-24 md:py-32">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10 sm:mb-14"
        >
          <p className="text-[12px] sm:text-[13px] font-semibold uppercase tracking-widest text-cyan-400 mb-3">
            FAQ
          </p>
          <h2 className="text-[26px] sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Questions?
            <span className="text-white/40"> Answers.</span>
          </h2>
        </motion.div>

        {/* Accordion */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="rounded-xl sm:rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 sm:px-6 md:px-8"
        >
          {faqs.map((faq, i) => (
            <FAQItem
              key={i}
              faq={faq}
              isOpen={openIndex === i}
              toggle={() => setOpenIndex(openIndex === i ? null : i)}
            />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
