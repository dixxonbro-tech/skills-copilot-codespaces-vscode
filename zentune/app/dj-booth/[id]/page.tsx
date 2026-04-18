'use client';

import { use } from 'react';
import LiveTimeline from '@/components/dj/LiveTimeline';
import EventLeadComms from '@/components/dj/EventLeadComms';
import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';

export default function DJBoothPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const eventId = resolvedParams.id;

  return (
    <div className="flex h-screen w-full bg-black">
      {/* Tiny sidebar for exit and branding (keeps the main area uncluttered) */}
      <div className="w-16 border-r border-white/10 flex flex-col items-center py-6 bg-[#050505]">
        <Link href={`/dashboard/events/${eventId}`} className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-colors text-zinc-400 mb-auto">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        
        <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-indigo-400" />
        </div>
      </div>

      {/* Main Content Area */}
      <LiveTimeline />

      {/* Communications Panel */}
      <EventLeadComms />
    </div>
  );
}
