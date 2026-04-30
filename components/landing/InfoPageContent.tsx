'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface InfoPageContentProps {
  title: string;
  subtitle?: string;
  lastUpdated?: string;
  children: ReactNode;
}

export default function InfoPageContent({ title, subtitle, lastUpdated, children }: InfoPageContentProps) {
  return (
    <div className="w-full">
      {/* Header section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-12"
      >
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-4 leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-lg text-white/50 max-w-2xl">
            {subtitle}
          </p>
        )}
        {lastUpdated && (
          <p className="text-sm font-medium text-indigo-400/80 mt-4">
            Last Updated: {lastUpdated}
          </p>
        )}
      </motion.div>

      {/* Content section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 sm:p-8 md:p-10"
      >
        <div className="prose prose-invert prose-indigo max-w-none text-white/70">
          {children}
        </div>
      </motion.div>
    </div>
  );
}
