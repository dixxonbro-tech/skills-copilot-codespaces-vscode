'use client';

import dynamic from 'next/dynamic';
import Navbar from '@/components/landing/Navbar';
import HeroSection from '@/components/landing/HeroSection';
import PricingSection from '@/components/landing/PricingSection';

// Below-fold sections — dynamically imported to split the JS bundle and improve LCP
const LogoCloud    = dynamic(() => import('@/components/landing/LogoCloud'),    { ssr: true });
const FeaturesGrid = dynamic(() => import('@/components/landing/FeaturesGrid'), { ssr: true });
const HowItWorks   = dynamic(() => import('@/components/landing/HowItWorks'),   { ssr: true });
const StatsSection = dynamic(() => import('@/components/landing/StatsSection'), { ssr: true });
const Testimonials = dynamic(() => import('@/components/landing/Testimonials'), { ssr: true });
const FAQSection   = dynamic(() => import('@/components/landing/FAQSection'),   { ssr: true });
const CTASection   = dynamic(() => import('@/components/landing/CTASection'),   { ssr: true });
const Footer       = dynamic(() => import('@/components/landing/Footer'),       { ssr: true });

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-[#09090b] text-white relative">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <LogoCloud />
        <FeaturesGrid />
        <HowItWorks />
        <StatsSection />
        <Testimonials />
        <PricingSection />
        <FAQSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
