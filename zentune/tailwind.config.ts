import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        zen: {
          bg: "#121212",        // The deep dark void
          card: "#1E1E1E",      // Elevated panels
          text: "#F5F5F5",     // High-contrast primary text
          muted: "#A3A3A3",    // Secondary text
          emerald: "#10B981",  // Planner / Success / Live Accent
          purple: "#8B5CF6",   // Client / Projection Accent
          alert: "#EF4444",    // Critical / Live DJ Accent
        }
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
    },
  },
  plugins: [],
};
export default config;
