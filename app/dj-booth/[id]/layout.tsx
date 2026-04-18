import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Zyntune | DJ Booth (Live)',
  description: 'Live event dashboard for DJs and co-coordinators.',
};

export default function DJBoothLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Extremely dark background, high contrast text, preventing accidental scrolls
    <div className="min-h-screen bg-black text-white overflow-hidden flex flex-col selection:bg-indigo-500/30">
      {children}
    </div>
  );
}
