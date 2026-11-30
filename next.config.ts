import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongodb", "node-appwrite"],
  // Security & performance headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" }, // Changed to SAMEORIGIN for widget embedding internally
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; img-src 'self' data: https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com; style-src 'self' 'unsafe-inline'; frame-src 'self' https://*.stripe.com; connect-src 'self' https://cloud.appwrite.io https://*.cloud.appwrite.io wss://cloud.appwrite.io wss://*.cloud.appwrite.io https://*.supabase.co wss://*.supabase.co https://api.stripe.com;"
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
      {
        source: "/api/(.*)",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
        ],
      },
      {
        // Public icons and images — 24h cache with stale-while-revalidate
        // Note: /_next/static/* is managed natively by Next.js (immutable in prod, no-store in dev)
        source: "/(icons|images)/(.*)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
    ];
  },

  // Allow images from Appwrite Cloud, Supabase storage and other expected origins
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cloud.appwrite.io",
      },
      {
        protocol: "https",
        hostname: "**.cloud.appwrite.io",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "upque.app",
      },
      {
        protocol: "https",
        hostname: "vc.upque.app",
      },
    ],
  },

  // Redirect www -> non-www in production
  async redirects() {
    return [
      {
        source: "/(.*)",
        has: [{ type: "host", value: "www.upque.app" }],
        destination: "https://upque.app/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
