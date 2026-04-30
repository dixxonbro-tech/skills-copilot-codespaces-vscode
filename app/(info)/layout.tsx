import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { ReactNode } from 'react';

export default function InfoLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen bg-[#09090b] text-white relative selection:bg-indigo-500/30">
      {/* Background Ambience */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-[300px] bg-gradient-to-b from-indigo-900/10 to-transparent" />
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/5 blur-[150px] rounded-full" />
      </div>

      <Navbar />
      <main className="flex-1 w-full max-w-4xl mx-auto px-6 lg:px-8 pb-24 pt-32 relative z-10">
        {children}
      </main>
      <Footer />
    </div>
  );
}
