import { motion } from "framer-motion";
import { useState } from "react";
import { X, Link2, Music, DollarSign, Users, Sparkles, Copy, Check, Loader2 } from "lucide-react";
import { TimelineAction } from "../pages/Dashboard";
import { Button } from "../atoms/Button";
import { projectId, publicAnonKey } from "../../../../utils/supabase/info";

interface InspectorPanelProps {
  action: TimelineAction;
  onClose: () => void;
  onUpdate: (action: TimelineAction) => void;
}

export function InspectorPanel({ action, onClose, onUpdate }: InspectorPanelProps) {
  const [cue, setCue] = useState(action.cue || "");
  const [portalCopied, setPortalCopied] = useState(false);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);

  const handleGeneratePortalLink = async () => {
    setIsGeneratingLink(true);

    try {
      // Generate magic link for the first assigned vendor
      // In a real implementation, you'd let the user select which vendor
      const vendor = action.assignedTo[0];

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4dd0d41/generate-vendor-link`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            eventId: "miller-wedding-2026", // In production, this would be dynamic
            vendorId: vendor.name.toLowerCase().replace(/\s+/g, "-"),
            plannerId: "current-user-id", // In production, this would be the authenticated user
            vendorName: vendor.name,
            vendorRole: vendor.role,
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        navigator.clipboard.writeText(result.magicLink);
        setPortalCopied(true);
        setTimeout(() => setPortalCopied(false), 3000);
      } else {
        console.error("Failed to generate magic link:", result.error);
        alert("Failed to generate vendor link. Please try again.");
      }
    } catch (error) {
      console.error("Error generating magic link:", error);
      alert("An error occurred while generating the link.");
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const handleSaveCue = () => {
    onUpdate({ ...action, cue });
  };

  return (
    <motion.div
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="w-96 bg-[#1E1E1E] border-l border-white/10 flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="p-6 border-b border-white/10">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h2 className="text-xl text-white mb-2">{action.title}</h2>
            <p className="text-sm text-[var(--foreground-secondary)]">{action.time}</p>
          </div>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {action.aiGenerated && (
          <div className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-[var(--emerald)]/10 to-[var(--purple)]/10 border border-[var(--emerald)]/20 rounded-lg">
            <Sparkles className="w-4 h-4 text-[var(--emerald)]" />
            <span className="text-sm text-[var(--emerald)]">AI-Generated Moment</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Assigned Team */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-[var(--foreground-secondary)]" />
            <h3 className="text-sm text-[var(--foreground-secondary)]">Assigned Team</h3>
          </div>
          <div className="space-y-2">
            {action.assignedTo.map((person) => (
              <div
                key={person.name}
                className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/5"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--emerald)] to-[var(--purple)] flex items-center justify-center text-sm text-white font-medium">
                  {person.avatar}
                </div>
                <div className="flex-1">
                  <p className="text-sm text-white">{person.name}</p>
                  <p className="text-xs text-[var(--foreground-secondary)]">{person.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Role Routing / Portal Link */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Link2 className="w-4 h-4 text-[var(--foreground-secondary)]" />
            <h3 className="text-sm text-[var(--foreground-secondary)]">Client/Vendor Portal</h3>
          </div>
          <p className="text-xs text-white/60 mb-3">
            Generate a magic link to share this moment's details with vendors or clients
          </p>
          <Button
            variant="portal"
            onClick={handleGeneratePortalLink}
            disabled={isGeneratingLink}
            className="w-full flex items-center justify-center gap-2"
          >
            {isGeneratingLink ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : portalCopied ? (
              <>
                <Check className="w-4 h-4" />
                Link Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Generate Vendor Link
              </>
            )}
          </Button>
          {action.assignedTo.length > 0 && (
            <p className="text-xs text-[var(--foreground-secondary)] text-center mt-2">
              Link will be generated for: <strong className="text-white">{action.assignedTo[0].name}</strong>
            </p>
          )}
        </div>

        {/* Cue Input */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Music className="w-4 h-4 text-[var(--foreground-secondary)]" />
            <h3 className="text-sm text-[var(--foreground-secondary)]">Music Cue / MC Script</h3>
          </div>
          <textarea
            value={cue}
            onChange={(e) => setCue(e.target.value)}
            onBlur={handleSaveCue}
            placeholder="Enter song title, Spotify URI, or MC instructions..."
            className="w-full min-h-[120px] px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white text-sm placeholder:text-white/30 focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/20 resize-none"
          />
          {action.aiSuggestion && (
            <div className="mt-2 text-xs text-[var(--emerald)] flex items-start gap-2">
              <Sparkles className="w-3 h-3 mt-0.5" />
              <span>{action.aiSuggestion}</span>
            </div>
          )}
        </div>

        {/* Vendor/Financial Info */}
        {action.vendor && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <DollarSign className="w-4 h-4 text-[var(--foreground-secondary)]" />
              <h3 className="text-sm text-[var(--foreground-secondary)]">Vendor & Contract</h3>
            </div>
            <div className="p-4 bg-white/5 rounded-lg border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-white">{action.vendor.name}</span>
                <span className={`
                  px-2 py-1 text-xs rounded-full
                  ${action.vendor.status === "paid"
                    ? "bg-[var(--emerald)]/20 text-[var(--emerald)]"
                    : action.vendor.status === "pending"
                    ? "bg-yellow-500/20 text-yellow-500"
                    : "bg-[var(--red)]/20 text-[var(--red)]"
                  }
                `}>
                  {action.vendor.status.charAt(0).toUpperCase() + action.vendor.status.slice(1)}
                </span>
              </div>

              {action.vendor.amount && (
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="text-xs text-[var(--foreground-secondary)]">Contract Amount</span>
                  <span className="text-sm text-white font-medium">{action.vendor.amount}</span>
                </div>
              )}

              {action.vendor.status === "overdue" && (
                <div className="pt-3 border-t border-white/10">
                  <Button variant="primary" className="w-full text-sm">
                    Send Payment Reminder
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
