import { Metadata } from 'next';
import Navbar from '@/components/landing/Navbar';
import PricingSection from '@/components/landing/PricingSection';
import Footer from '@/components/landing/Footer';
import CTASection from '@/components/landing/CTASection';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Simple, transparent pricing for event production agencies. Run unlimited events for one flat monthly rate.',
};

export default function PricingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground relative">
      <Navbar />
      <main className="flex-1 pt-24 sm:pt-32 pb-16">
        <PricingSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
