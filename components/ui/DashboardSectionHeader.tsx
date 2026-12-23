'use client';

import Link from 'next/link';

export interface SectionTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ElementType;
  badge?: string | number;
  href?: string;
}

interface DashboardSectionHeaderProps<T extends string = string> {
  icon?: React.ElementType;
  iconColor?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  actions?: React.ReactNode;
  tabs?: SectionTabItem<T>[];
  activeTab?: T;
  onTabChange?: (tab: T) => void;
  tabRight?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Shared condensed, organized section header modeled after the System Settings layout:
 * - Compact title + subtitle + right-aligned action strip on row 1
 * - Inline segmented pill navigation + secondary controls neatly below on row 2
 * - Zero header overlap across mobile, tablet, and desktop
 */
export default function DashboardSectionHeader<T extends string = string>({
  icon: Icon,
  iconColor = 'text-indigo-400',
  title,
  subtitle,
  badge,
  actions,
  tabs,
  activeTab,
  onTabChange,
  tabRight,
  children,
}: DashboardSectionHeaderProps<T>) {
  return (
    <div className="flex flex-col gap-3 pb-3 border-b border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2 leading-tight tracking-tight">
              {Icon && <Icon className={`w-5 h-5 shrink-0 ${iconColor}`} />}
              <span className="truncate">{title}</span>
            </h1>
            {badge && (
              <span className="text-[9.5px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5 truncate">{subtitle}</p>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
        )}
      </div>

      {(tabs?.length || tabRight || children) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {tabs && tabs.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 bg-[#0b0b10] border border-white/10 p-1 rounded-xl">
              {tabs.map((tab) => {
                const TabIcon = tab.icon;
                const active = activeTab === tab.id;
                const cls = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-all ${
                  active
                    ? 'bg-indigo-600/25 border-indigo-400/50 text-white shadow-sm shadow-indigo-500/15'
                    : 'bg-transparent border-transparent text-zinc-300 hover:text-white hover:bg-white/[0.06]'
                }`;
                if (tab.href) {
                  return (
                    <Link key={tab.id} href={tab.href} className={cls}>
                      {TabIcon && <TabIcon className="w-3.5 h-3.5 shrink-0" />}
                      <span>{tab.label}</span>
                      {tab.badge !== undefined && (
                        <span className="text-[10px] font-black px-1.5 py-0.2 rounded bg-white/10 text-zinc-200">
                          {tab.badge}
                        </span>
                      )}
                    </Link>
                  );
                }
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange?.(tab.id)}
                    className={cls}
                  >
                    {TabIcon && <TabIcon className="w-3.5 h-3.5 shrink-0" />}
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span className="text-[10px] font-black px-1.5 py-0.2 rounded bg-white/10 text-zinc-200">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {children}
          {tabRight && <div className="flex flex-wrap items-center gap-2 ml-auto">{tabRight}</div>}
        </div>
      )}
    </div>
  );
}
