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
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#09090b]/80 backdrop-blur-xl border-b border-white/[0.06] shadow-lg shadow-black/20'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 lg:px-8 h-[64px] sm:h-[72px]">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group">
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:shadow-indigo-500/40 transition-shadow">
            <LogoIcon className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-white" />
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/20 to-transparent" />
          </div>
          <BrandName className="text-[20px] sm:text-[22px] bg-gradient-to-r from-white to-white/80 bg-clip-text text-transparent" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="relative px-4 py-2 text-[14px] font-medium text-white/60 hover:text-white transition-colors rounded-lg hover:bg-white/[0.04]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop CTA — 2 buttons only */}
        <div className="hidden md:flex items-center gap-2">
          <Link
            href="/login"
            id="nav-login-desktop"
            className="text-[13px] font-medium text-white/60 hover:text-white/90 border border-white/[0.12] hover:border-white/[0.2] hover:bg-white/[0.05] rounded-full px-4 py-2 transition-all"
          >
            Login
          </Link>
          <Link
            href="/onboarding"
            id="nav-signup-desktop"
            className="group relative inline-flex h-10 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-6 text-[14px] font-semibold text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Get Started →</span>
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          </Link>
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 -mr-2 text-white/70 hover:text-white transition-colors active:scale-95"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu — Full-screen overlay for touch-friendly experience */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden fixed inset-0 top-[64px] bg-[#09090b]/98 backdrop-blur-2xl z-40 overflow-y-auto overscroll-contain"
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.25, delay: 0.05 }}
              className="px-6 py-8 flex flex-col gap-1 min-h-[calc(100vh-64px)]"
            >
              {/* Nav Links — Large touch targets */}
              {navLinks.map((link, i) => (
                <motion.div
                  key={link.label}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + i * 0.04 }}
                >
                  <Link
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-4 text-[17px] font-medium text-white/70 hover:text-white hover:bg-white/[0.04] rounded-xl transition-colors active:bg-white/[0.06]"
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}

              {/* CTA Buttons — Spacious for mobile touch */}
              <div className="mt-auto pt-6 border-t border-white/[0.06] flex flex-col gap-3">
                <Link
                  href="/login"
                  id="nav-login-mobile"
                  onClick={() => setMobileOpen(false)}
                  className="border border-white/[0.12] bg-white/[0.04] text-white/80 hover:text-white hover:bg-white/[0.07] rounded-xl h-[52px] flex items-center justify-center text-[16px] font-medium transition-all active:scale-[0.98]"
                >
                  Login
                </Link>
                <Link
                  href="/onboarding"
                  id="nav-signup-mobile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center h-[52px] rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-[16px] font-semibold text-white shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-transform"
                >
                  Get Started
                </Link>
              </div>

              {/* Bottom spacer for safe area */}
              <div className="h-[env(safe-area-inset-bottom,16px)]" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
