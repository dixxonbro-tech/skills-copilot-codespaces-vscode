import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { default: 'VC Admin', template: '%s | upQue VC Admin' },
  description: 'upQue Vendor Community administration portal.',
  robots: 'noindex, nofollow', // Never appear in search results
};

export default function AdminVCLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#06060a] text-white">
      {children}
    </div>
  );
}
