import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/app/planner/components/ui/sonner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  title: {
    default: "Zyntune | AI-Powered Event Management",
    template: "%s | Zyntune",
  },
  description:
    "Zyntune is the all-in-one AI event management platform for coordinators. Manage events, vendors, finances, contracts, and day-of timelines — powered by Zynn AI.",
  keywords: [
    "event management software",
    "AI event planner",
    "wedding coordinator app",
    "event timeline",
    "vendor management",
    "event financials",
  ],
  authors: [{ name: "Zyntune" }],
  creator: "Zyntune",
  metadataBase: new URL("https://zyntune.com"),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://zyntune.com",
    title: "Zyntune | AI-Powered Event Management",
    description:
      "The intelligent platform for event coordinators. Manage everything from a single dashboard — powered by Zynn AI.",
    siteName: "Zyntune",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zyntune | AI-Powered Event Management",
    description:
      "The intelligent platform for event coordinators. Manage everything from a single dashboard.",
    creator: "@zyntune",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0a0a0a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
