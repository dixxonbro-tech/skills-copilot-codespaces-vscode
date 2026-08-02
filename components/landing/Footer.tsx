'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { BrandName } from '@/components/ui/BrandName';
import Link from 'next/link';
;

const footerLinks = {
  Product: [
    { label: 'Features', href: '/#features' },
    { label: 'Pricing', href: '/#pricing' },
    { label: 'Integrations', href: '/integrations' },
    { label: 'Changelog', href: '/changelog' },
  ],
  Company: [
    { label: 'About', href: '/about' },
    { label: 'Blog', href: '/blog' },
    { label: 'Careers', href: '/careers' },
    { label: 'Contact', href: '/contact' },
  ],
  Resources: [
    { label: 'Documentation', href: '/docs' },
    { label: 'Help Center', href: '/help' },
    { label: 'API Reference', href: '/api-reference' },
    { label: 'Community', href: '/community' },
  ],
  Legal: [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
    { label: 'Cookie Policy', href: '/cookies' },
    { label: 'DPA', href: '/dpa' },
  ],
};

export default function Footer() {
  return (
    <footer className="relative border-t border-white/[0.06] bg-[#09090b]/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-20">
        {/* Top: Logo + Link Columns */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8 sm:gap-10 md:gap-8">
          {/* Brand column */}
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-2 sm:gap-2.5 mb-4">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <LogoIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
              </div>
              <BrandName className="text-base sm:text-lg text-white" />
            </Link>
            <p className="text-[12px] sm:text-[13px] leading-relaxed text-white/30 max-w-xs">
              The all-in-one production orchestration engine for event agencies.
              Plan, coordinate, and execute flawlessly.
            </p>
            <div className="mt-4 flex items-center gap-4">
              <Link
                href="/login"
                id="footer-planner-login"
                className="text-[12px] text-violet-400/50 hover:text-violet-400/80 transition-colors"
              >
                Planner Login
              </Link>
              <span className="text-white/10 text-[10px]">|</span>
              <Link
                href="/login/client"
                id="footer-client-portal"
                className="text-[12px] text-rose-400/50 hover:text-rose-400/80 transition-colors"
              >
                Client Portal
              </Link>
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-widest text-white/40 mb-3 sm:mb-4">
                {category}
              </h4>
              <ul className="space-y-2 sm:space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[12px] sm:text-[13px] text-white/30 hover:text-white/60 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 sm:mt-16 pt-5 sm:pt-6 border-t border-white/[0.04] flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-[11px] sm:text-[12px] text-white/20">
            © {new Date().getFullYear()} upQue. All rights reserved.
          </p>
          <div className="flex items-center gap-5 sm:gap-6">
            <a href="https://twitter.com/upque" target="_blank" rel="noopener noreferrer" className="text-white/20 hover:text-white/40 transition-colors text-[11px] sm:text-[12px]">
              Twitter
            </a>
            <a href="https://linkedin.com/company/upque" target="_blank" rel="noopener noreferrer" className="text-white/20 hover:text-white/40 transition-colors text-[11px] sm:text-[12px]">
              LinkedIn
            </a>
            <a href="https://instagram.com/upque" target="_blank" rel="noopener noreferrer" className="text-white/20 hover:text-white/40 transition-colors text-[11px] sm:text-[12px]">
              Instagram
            </a>
          </div>
        </div>

        {/* Safe area spacer for mobile */}
        <div className="h-[env(safe-area-inset-bottom,0px)]" />
      </div>
    </footer>
  );
}
