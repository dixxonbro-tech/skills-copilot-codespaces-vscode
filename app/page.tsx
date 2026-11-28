import dynamic from 'next/dynamic';
import Navbar from '@/components/landing/Navbar';
import HeroSection from '@/components/landing/HeroSection';
import PricingSection from '@/components/landing/PricingSection';

/**
 * Section order (optimized for conversion & reduced scroll fatigue):
 *   Hero → Logo Cloud → Features → How It Works → Pricing → Testimonials → FAQ → CTA → Footer
 *
 * Server Component root reduces client hydration payload; below-fold sections
 * remain code-split with compact intrinsic fallback heights.
 */
const LogoCloud    = dynamic(() => import('@/components/landing/LogoCloud'),    { loading: () => <div className="h-14" /> });
const FeaturesGrid = dynamic(() => import('@/components/landing/FeaturesGrid'), { loading: () => <div className="h-36" /> });
const HowItWorks   = dynamic(() => import('@/components/landing/HowItWorks'),   { loading: () => <div className="h-36" /> });
const Testimonials = dynamic(() => import('@/components/landing/Testimonials'), { loading: () => <div className="h-36" /> });
const FAQSection   = dynamic(() => import('@/components/landing/FAQSection'),   { loading: () => <div className="h-36" /> });
const CTASection   = dynamic(() => import('@/components/landing/CTASection'),   { loading: () => <div className="h-28" /> });
const Footer       = dynamic(() => import('@/components/landing/Footer'),       { loading: () => <div className="h-28" /> });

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
