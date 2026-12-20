import { LogoIcon } from '@/components/ui/LogoIcon';
import { BrandName } from '@/components/ui/BrandName';
import Link from 'next/link';
import { DEMO_DOMAIN_URL } from '@/lib/demo-data';

const footerLinks = {
  Product: [
    { label: 'Features', href: '/#features' },
    { label: 'Pricing', href: '/#pricing' },
    { label: 'Start Demo', href: DEMO_DOMAIN_URL },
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
    <footer className="relative border-t border-white/[0.06] bg-[#0a0a0f]/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-11">
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-6 sm:gap-8">
          {/* Brand column */}
          <div className="col-span-2 sm:col-span-4 md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2 mb-2.5">
              <div className="w-7 h-7 rounded-lg overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50 flex items-center justify-center shadow-md shadow-indigo-500/15">
                <LogoIcon className="w-full h-full object-cover" />
              </div>
              <BrandName className="text-base sm:text-lg text-white" />
            </Link>
            <p className="text-[12px] leading-relaxed text-zinc-400 max-w-xs">
              The all-in-one production orchestration engine for event agencies.
              Plan, coordinate, and execute flawlessly.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <Link
                href="/login"
                id="footer-planner-login"
                className="text-[12px] text-indigo-400/80 hover:text-indigo-300 transition-colors"
              >
                Planner Login
              </Link>
              <span className="text-white/15 text-[10px]">|</span>
              <Link
                href="/login/client"
                id="footer-client-portal"
                className="text-[12px] text-violet-400/80 hover:text-violet-300 transition-colors"
              >
                Client Portal
              </Link>
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-2.5">
                {category}
              </h4>
              <ul className="space-y-1.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[12px] text-zinc-500 hover:text-zinc-200 transition-colors"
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
        <div className="mt-7 sm:mt-9 pt-4 border-t border-white/[0.05] flex flex-row items-center justify-between gap-4">
          <p className="text-[11px] text-zinc-500">
            © {new Date().getFullYear()} upQue. All rights reserved.
          </p>
          <div className="flex items-center gap-4 sm:gap-5">
            <a href="https://twitter.com/upque" target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-zinc-300 transition-colors text-[11px]">
              Twitter
            </a>
            <a href="https://linkedin.com/company/upque" target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-zinc-300 transition-colors text-[11px]">
              LinkedIn
            </a>
            <a href="https://instagram.com/upque" target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-zinc-300 transition-colors text-[11px]">
              Instagram
            </a>
          </div>
        </div>

        <div className="h-[env(safe-area-inset-bottom,0px)]" />
      </div>
    </footer>
  );
}
