import { motion } from "framer-motion";
import { ExternalLink } from "lucide-react";

/**
 * Quick navigation component for testing different views
 * Remove this in production
 */
export function ViewSwitcher() {
  const views = [
    { name: "Onboarding", path: "/" },
    { name: "Dashboard", path: "/dashboard" },
    { name: "Client Portal", path: "/portal" },
    { name: "Vendor View", path: "/vendor" },
    { name: "DJ Live", path: "/dj" },
    { name: "Signing Portal", path: "/signing" },
    { name: "Signing Flow ⭐", path: "/signing-flow" },
    { name: "Booking Page", path: "/booking" }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-4 right-4 bg-[#1E1E1E] border border-white/10 rounded-xl p-4 shadow-2xl z-50"
    >
      <div className="flex items-center gap-2 mb-3">
        <ExternalLink className="w-4 h-4 text-[var(--emerald)]" />
        <h3 className="text-sm text-white font-medium">Quick Navigation</h3>
      </div>
      <div className="grid grid-cols-2 gap-2 max-h-96 overflow-y-auto">
        {views.map((view) => (
          <a
            key={view.path}
            href={view.path}
            className="px-3 py-2 bg-white/5 hover:bg-[var(--emerald)]/20 border border-white/10 hover:border-[var(--emerald)] rounded-lg text-xs text-white transition-all text-center"
          >
            {view.name}
          </a>
        ))}
      </div>
      <p className="text-xs text-[var(--foreground-secondary)] mt-3 text-center">
        Dev Tool - Remove in production
      </p>
    </motion.div>
  );
}
