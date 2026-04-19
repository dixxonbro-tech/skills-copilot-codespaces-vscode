import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { Check, Loader2 } from "lucide-react";

export function OnboardingComplete() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    // Check for OAuth callback
    const checkSession = async () => {
      try {
        const supabase = createClient();
        // Get the session after OAuth redirect
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (session) {
          setSession(session);
          console.log("OAuth successful! User:", session.user);
          console.log("Access token:", session.access_token);

          // Here you would typically:
          // 1. Save the access token to sync calendar/contacts
          // 2. Redirect to the main dashboard

          setTimeout(() => {
            // Redirect to dashboard
            window.location.href = "/dashboard";
          }, 2000);
        } else {
          setError("No session found. Please try connecting again.");
        }
      } catch (err: any) {
        console.error("Session error:", err);
        setError(err.message || "Failed to complete authentication");
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  return (
    <div className="size-full flex items-center justify-center bg-gradient-to-br from-[#121212] via-[#1a1a1a] to-[#0d0d0d]">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-[var(--surface)] rounded-3xl p-12 text-center"
      >
        {loading ? (
          <>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="inline-block mb-6"
            >
              <Loader2 className="w-16 h-16 text-[var(--emerald)]" />
            </motion.div>
            <h2 className="text-2xl text-white mb-2">Finalizing connection...</h2>
            <p className="text-[var(--foreground-secondary)]">
              Securely importing your workspace data
            </p>
          </>
        ) : error ? (
          <>
            <div className="w-16 h-16 bg-[var(--red)]/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-[var(--red)] text-3xl">✕</span>
            </div>
            <h2 className="text-2xl text-white mb-2">Connection Failed</h2>
            <p className="text-[var(--foreground-secondary)] mb-6">{error}</p>
            <button
              onClick={() => window.location.href = "/"}
              className="px-6 py-3 bg-[var(--emerald)] text-white rounded-lg hover:bg-[var(--emerald-dark)] transition-colors"
            >
              Try Again
            </button>
          </>
        ) : (
          <>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.2 }}
              className="w-16 h-16 bg-[var(--emerald)] rounded-full flex items-center justify-center mx-auto mb-6"
            >
              <Check className="w-10 h-10 text-white" />
            </motion.div>
            <h2 className="text-2xl text-white mb-2">Successfully Connected!</h2>
            <p className="text-[var(--foreground-secondary)]">
              Redirecting to your command center...
            </p>
          </>
        )}
      </motion.div>
    </div>
  );
}
