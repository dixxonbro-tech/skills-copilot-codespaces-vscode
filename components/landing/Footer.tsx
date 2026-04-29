'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';

const footerLinks = {
  Product: [
    { label: 'Features', href: '#features' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'Integrations', href: '#' },
    { label: 'Changelog', href: '#' },
  ],
  Company: [
    { label: 'About', href: '#' },
    { label: 'Blog', href: '#' },
    { label: 'Careers', href: '#' },
    { label: 'Contact', href: '#' },
  ],
  Resources: [
    { label: 'Documentation', href: '#' },
    { label: 'Help Center', href: '#' },
    { label: 'API Reference', href: '#' },
    { label: 'Community', href: '#' },
  ],
  Legal: [
    { label: 'Privacy Policy', href: '#' },
    { label: 'Terms of Service', href: '#' },
    { label: 'Cookie Policy', href: '#' },
    { label: 'DPA', href: '#' },
  ],
};

export default function Footer() {
  return (
    <footer className="relative border-t border-white/[0.06] bg-[#09090b]/60">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 md:py-20">
        {/* Top: Logo + Link Columns */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-10 md:gap-8">
          {/* Brand column */}
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-lg text-white">Zyntune</span>
            </Link>
            <p className="text-[13px] leading-relaxed text-white/30 max-w-xs">
              The all-in-one production orchestration engine for event agencies.
              Plan, coordinate, and execute flawlessly.
            </p>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-[12px] font-semibold uppercase tracking-widest text-white/40 mb-4">
                {category}
              </h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[13px] text-white/30 hover:text-white/60 transition-colors"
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
        <div className="mt-16 pt-6 border-t border-white/[0.04] flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-[12px] text-white/20">
            © {new Date().getFullYear()} Zyntune. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <a href="https://twitter.com/zyntune" target="_blank" rel="noopener noreferrer" className="text-white/20 hover:text-white/40 transition-colors text-[12px]">
              Twitter
            </a>
            <a href="https://linkedin.com/company/zyntune" target="_blank" rel="noopener noreferrer" className="text-white/20 hover:text-white/40 transition-colors text-[12px]">
              LinkedIn
            </a>
            <a href="https://instagram.com/zyntune" target="_blank" rel="noopener noreferrer" className="text-white/20 hover:text-white/40 transition-colors text-[12px]">
              Instagram
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
