'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { BrandName } from '@/components/ui/BrandName';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

const navLinks = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Testimonials', href: '#testimonials' },
  { label: 'FAQ', href: '#faq' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0a0a0f]/90 backdrop-blur-2xl border-b border-white/[0.08] shadow-lg shadow-black/25'
          : 'bg-[#09090b]/40 backdrop-blur-md border-b border-white/[0.04]'
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 lg:px-8 h-14 sm:h-16">
        {/* Logo — dark Arrow Q mark with subtle indigo ring */}
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group">
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50 group-hover:ring-indigo-400/80 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:shadow-indigo-500/35 transition-all">
            <LogoIcon className="w-full h-full object-cover" />
          </div>
          <BrandName className="text-[19px] sm:text-[21px] text-white" />
        </Link>

        {/* Desktop & Tablet Nav — sleek centered pill matching menu bar look */}
        <nav className="hidden md:flex items-center gap-0.5 rounded-full bg-white/[0.03] border border-white/[0.07] px-1.5 py-1">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="px-3.5 py-1.5 text-[13px] font-medium text-zinc-400 hover:text-white transition-colors rounded-full hover:bg-white/[0.06]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop CTA */}
        <div className="hidden md:flex items-center gap-2">
          <Link
            href="/login"
            id="nav-login-desktop"
            className="text-[13px] font-medium text-zinc-300 hover:text-white border border-white/[0.1] hover:border-indigo-500/40 hover:bg-white/[0.04] rounded-full px-4 py-1.5 transition-all"
          >
            Login
          </Link>
          <Link
            href="/onboarding"
            id="nav-signup-desktop"
            className="group relative inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-[13px] font-semibold text-white shadow-md shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Get Started →</span>
          </Link>
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 -mr-2 text-zinc-300 hover:text-white transition-colors active:scale-95"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu — Compact & responsive */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="md:hidden fixed inset-x-0 top-14 bg-[#0a0a0f]/98 backdrop-blur-2xl border-b border-white/[0.08] z-40 shadow-2xl"
          >
            <div className="px-4 py-4 flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3.5 py-2.5 text-[15px] font-medium text-zinc-300 hover:text-white hover:bg-white/[0.05] rounded-xl transition-colors"
                >
                  {link.label}
                </Link>
              ))}

              <div className="mt-3 pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  id="nav-login-mobile"
                  onClick={() => setMobileOpen(false)}
                  className="border border-white/[0.12] bg-white/[0.04] text-zinc-200 hover:text-white rounded-xl h-11 flex items-center justify-center text-[14px] font-medium transition-all"
                >
                  Login
                </Link>
                <Link
                  href="/onboarding"
                  id="nav-signup-mobile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-[14px] font-semibold text-white shadow-lg shadow-indigo-500/25 transition-transform"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
