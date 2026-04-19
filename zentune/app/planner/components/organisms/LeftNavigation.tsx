import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Calendar,
  FileText,
  DollarSign,
  Settings,
  Sparkles
} from "lucide-react";

interface LeftNavigationProps {
  activeNav: string;
  onNavChange: (nav: string) => void;
}

const navItems = [
  { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { id: "timeline", icon: Calendar, label: "Events Ledger" },
  { id: "documents", icon: FileText, label: "Smart Documents" },
  { id: "financials", icon: DollarSign, label: "Financials" },
  { id: "ai", icon: Sparkles, label: "AI Assistant" },
  { id: "settings", icon: Settings, label: "Settings" }
];

export function LeftNavigation({ activeNav, onNavChange }: LeftNavigationProps) {
  return (
    <motion.div
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="w-20 bg-[#1E1E1E] border-r border-white/10 flex flex-col items-center py-8 gap-6"
    >
      {/* Logo */}
      <div className="w-12 h-12 bg-gradient-to-br from-[var(--emerald)] to-[var(--purple)] rounded-xl flex items-center justify-center mb-4">
        <Sparkles className="w-6 h-6 text-white" />
      </div>

      {/* Nav Items */}
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeNav === item.id;

        return (
          <motion.button
            key={item.id}
            onClick={() => onNavChange(item.id)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className="relative group"
            title={item.label}
          >
            <div
              className={`
                w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-200
                ${isActive
                  ? "bg-[var(--emerald)]/20 text-[var(--emerald)]"
                  : "text-white/40 hover:text-white/70 hover:bg-white/5"
                }
              `}
            >
              <Icon className="w-5 h-5" />
            </div>

            {/* Active Indicator */}
            {isActive && (
              <motion.div
                layoutId="activeNav"
                className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-8 bg-[var(--emerald)] rounded-r-full"
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              />
            )}

            {/* Tooltip */}
            <div className="absolute left-full ml-4 top-1/2 -translate-y-1/2 px-3 py-2 bg-[#2A2A2A] text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
              {item.label}
            </div>
          </motion.button>
        );
      })}
    </motion.div>
  );
}
