'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  CalendarDays, 
  FileText, 
  PieChart, 
  Users, 
  CreditCard, 
  Settings, 
  Sparkles,
  LayoutDashboard,
  Music
} from 'lucide-react';

const navItems = [
  { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { name: 'DJ Booth', href: '/dashboard/dj-booth', icon: Music },
  { name: 'Zynn AI', href: '/dashboard/zynn-ai', icon: Sparkles },
  { name: 'Events', href: '/dashboard/events', icon: CalendarDays },
  { name: 'Financials', href: '/dashboard/financials', icon: CreditCard },
  { name: 'Vendors & Staff', href: '/dashboard/vendors', icon: Users },
  { name: 'Documents', href: '/dashboard/documents', icon: FileText },
  { name: 'Analytics', href: '/dashboard/analytics', icon: PieChart },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 border-r border-white/10 bg-[#0a0a0a] h-screen flex flex-col sticky top-0">
      {/* Brand */}
      <div className="h-16 flex items-center px-6 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight text-white">Zyntune</span>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-500/10 text-indigo-400'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
              }`}
            >
              <item.icon className={`w-5 h-5 ${isActive ? 'text-indigo-400' : 'text-zinc-500'}`} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-white/10 space-y-1">
        <Link 
          href="/dashboard/settings"
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-400 hover:bg-white/5 hover:text-zinc-200 transition-colors"
        >
          <Settings className="w-5 h-5 text-zinc-500" />
          System Settings
        </Link>
      </div>
    </aside>
  );
}
