import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ViewportModeProvider } from "@/components/layout/ViewportModeProvider";


const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap", // Prevents FOIT for faster perceived load
});

// || (not ??) so that empty-string env vars also fall back to the default
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://upque.app";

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
    default: "upQue | AI-Powered Event Management",
    template: "%s | upQue",
  },
  description:
    "upQue streamlines event coordination for Masterminds, Coordinators, DJs, Clients, and Vendors — powered by iQue.",
  applicationName: "upQue",
  keywords: [
    "event management",
    "AI assistant",
    "DJ booking",
    "event coordination",
    "vendor management",
    "iQue",
  ],
  authors: [{ name: "upQue", url: "https://upque.app" }],
  creator: "upQue",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: APP_URL,
    siteName: "upQue",
    title: "upQue | AI-Powered Event Management",
    description:
      "Streamline your events with iQue — automated guest management, vendor coordination, and real-time timelines.",
  },
  twitter: {
    card: "summary_large_image",
    title: "upQue | AI-Powered Event Management",
    description:
      "Streamline your events with iQue — automated guest management, vendor coordination, and real-time timelines.",
    site: "@upque",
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
    icon: [
      { url: "/favicon.ico?v=2", sizes: "any" },
      { url: "/icons/icon-192.png?v=2", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: "/icons/icon-192.png?v=2",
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
      data-viewport="mobile"
      data-taskbar-hidden="false"
      suppressHydrationWarning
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
        {process.env.NODE_ENV === "development" && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){try{var k='__upque_dev_cache_bust_v3';if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1');var p=[];if('serviceWorker' in navigator){p.push(navigator.serviceWorker.getRegistrations().then(function(r){return Promise.all(r.map(function(x){return x.unregister()}))}))}if('caches' in window){p.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(c){return caches.delete(c)}))}))}window.addEventListener('load',function(){var els=document.querySelectorAll('script[src*="/_next/static/"],link[href*="/_next/static/"]');Promise.all(p.concat(Array.from(els).map(function(el){var u=el.src||el.href;return u?fetch(u,{cache:'reload'}).catch(function(){}):Promise.resolve()}))).then(function(){location.reload()})})}catch(e){}})();`,
            }}
          />
        )}
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <ViewportModeProvider>
          {children}
        </ViewportModeProvider>
      </body>
    </html>
  );
}
