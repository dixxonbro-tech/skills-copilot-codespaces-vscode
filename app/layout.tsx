import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";


const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap", // Prevents FOIT for faster perceived load
});

// || (not ??) so that empty-string env vars also fall back to the default
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://zyntune.site";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover", // Supports notched/island devices
  themeColor: "#09090b",
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Zyntune | AI-Powered Event Management",
    template: "%s | Zyntune",
  },
  description:
    "Zyntune streamlines event coordination for Masterminds, Coordinators, DJs, Clients, and Vendors — powered by Zynn AI.",
  applicationName: "Zyntune",
  keywords: [
    "event management",
    "AI assistant",
    "DJ booking",
    "event coordination",
    "vendor management",
    "Zynn AI",
  ],
  authors: [{ name: "Zyntune", url: "https://zyntune.site" }],
  creator: "Zyntune",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: APP_URL,
    siteName: "Zyntune",
    title: "Zyntune | AI-Powered Event Management",
    description:
      "Streamline your events with Zynn AI — automated guest management, vendor coordination, and real-time timelines.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zyntune | AI-Powered Event Management",
    description:
      "Streamline your events with Zynn AI — automated guest management, vendor coordination, and real-time timelines.",
    site: "@zyntune",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/icons/icon-192.png",
  },
  manifest: "/manifest.json",
  alternates: {
    canonical: APP_URL,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
    ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
    : null;

  return (
    <html
      lang="en"
      className={`dark ${inter.variable} h-full antialiased`}
    >
      <head>
        {/* Preconnect to Supabase for faster auth + DB calls */}
        {supabaseHost && (
          <>
            <link rel="preconnect" href={supabaseHost} />
            <link rel="dns-prefetch" href={supabaseHost} />
          </>
        )}
        {/* Preconnect to Stripe JS */}
        <link rel="preconnect" href="https://js.stripe.com" />
        <link rel="dns-prefetch" href="https://js.stripe.com" />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        {children}
      </body>
    </html>
  );
}
