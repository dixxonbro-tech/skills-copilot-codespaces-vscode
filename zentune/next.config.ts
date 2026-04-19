import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Compress responses (gzip/brotli)
  compress: true,

  // Image optimization
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 days
    deviceSizes: [375, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Strict mode for better React performance
  reactStrictMode: true,

  // Enable experimental features for performance
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ["lucide-react", "motion"],
  },
};

export default nextConfig;
