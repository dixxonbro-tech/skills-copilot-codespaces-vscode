import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fix Turbopack workspace root warning (multiple lockfiles detected)
  turbopack: {
    root: __dirname,
  },

  // Security & performance headers
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },

  // Allow images from Supabase storage and other expected origins
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "zyntune.site",
      },
    ],
  },

  // Redirect www -> non-www in production
  async redirects() {
    return [
      {
        source: "/(.*)",
        has: [{ type: "host", value: "www.zyntune.site" }],
        destination: "https://zyntune.site/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
