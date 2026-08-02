'use client';

import dynamic from 'next/dynamic';
import Navbar from '@/components/landing/Navbar';
import HeroSection from '@/components/landing/HeroSection';
import PricingSection from '@/components/landing/PricingSection';

/**
 * Section order (optimized for conversion):
 *   Hero → Logo Cloud → Features → How It Works → Pricing → Testimonials → FAQ → CTA → Footer
 *
 * Changes vs original:
 *  - Pricing moved up (was 7th, now 5th) — visible without excessive scrolling
 *  - StatsSection removed — placeholder marketing stats hurt trust for a new product
 *  - All dynamic imports now have a fallback div to prevent silent cascade failures
 */

// Below-fold sections — dynamically imported to split the JS bundle and improve LCP
const LogoCloud    = dynamic(() => import('@/components/landing/LogoCloud'),    { ssr: true, loading: () => <div className="h-20" /> });
const FeaturesGrid = dynamic(() => import('@/components/landing/FeaturesGrid'), { ssr: true, loading: () => <div className="h-48" /> });
const HowItWorks   = dynamic(() => import('@/components/landing/HowItWorks'),   { ssr: true, loading: () => <div className="h-48" /> });
const Testimonials = dynamic(() => import('@/components/landing/Testimonials'), { ssr: true, loading: () => <div className="h-48" /> });
const FAQSection   = dynamic(() => import('@/components/landing/FAQSection'),   { ssr: true, loading: () => <div className="h-48" /> });
const CTASection   = dynamic(() => import('@/components/landing/CTASection'),   { ssr: true, loading: () => <div className="h-32" /> });
const Footer       = dynamic(() => import('@/components/landing/Footer'),       { ssr: true, loading: () => <div className="h-32" /> });

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-[#09090b] text-white relative">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <LogoCloud />
        <FeaturesGrid />
        <HowItWorks />
        <PricingSection />
        <Testimonials />
        <FAQSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
