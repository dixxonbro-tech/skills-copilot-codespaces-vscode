'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, MonitorSmartphone, Code, Save } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function BookingWidgetSettings() {
  const [accepting, setAccepting] = useState(true);

  const handleCopyEmbed = () => {
    navigator.clipboard?.writeText('<script src="https://zyntune.com/widget.js"></script>\n<div id="zyntune-booking" data-company-id="12345"></div>');
    toast.success('Embed code copied to clipboard');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/settings" className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-zinc-400">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <MonitorSmartphone className="w-8 h-8 text-indigo-400" />
            Booking Widget Customization
          </h1>
          <p className="text-zinc-400 mt-1">Set your availability and customize the external embed widget.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Settings Panel */}
        <div className="space-y-6">
          <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-indigo-400" />
              Availability
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-300">Accepting new bookings</span>
                <button 
                  onClick={() => { setAccepting(!accepting); toast.success(accepting ? 'Bookings paused' : 'Bookings resumed'); }}
                  className={`w-12 h-6 rounded-full relative transition-colors ${accepting ? 'bg-emerald-500' : 'bg-zinc-600'}`}
                >
                  <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${accepting ? 'right-1' : 'left-1'}`} />
                </button>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-400">Lead Time (Days)</label>
                <input type="number" defaultValue={14} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
              </div>
            </div>
          </div>

          <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
              <Code className="w-5 h-5 text-indigo-400" />
              Embed Code
            </h2>
            <p className="text-sm text-zinc-400 mb-4">Copy this snippet to embed the booking widget on your own website.</p>
            <div className="relative">
              <pre className="bg-black/60 p-4 rounded-xl text-sm text-zinc-300 overflow-x-auto border border-white/5">
                {`<script src="https://zyntune.com/widget.js"></script>\n<div id="zyntune-booking" data-company-id="12345"></div>`}
              </pre>
              <button 
                onClick={handleCopyEmbed}
                className="absolute top-2 right-2 px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded text-xs font-medium transition-colors"
              >
                Copy
              </button>
            </div>
          </div>
          
          <button 
            onClick={() => toast.success('Booking widget settings saved')}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-colors shadow-lg shadow-indigo-500/25"
          >
            <Save className="w-4 h-4" />
            Save Changes
          </button>
        </div>

        {/* Live Preview Panel (Elegance approach: show exactly what the client sees) */}
        <div className="p-2 border border-white/10 rounded-3xl bg-black/40 backdrop-blur-sm relative h-full min-h-[500px]">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 px-4 py-1 bg-white/10 rounded-b-xl text-xs font-medium text-zinc-400 border-b border-x border-white/10 backdrop-blur-md">
            Live Preview
          </div>
          <div className="w-full h-full bg-white rounded-[20px] overflow-hidden p-6 pt-12 text-black">
            <h3 className="text-2xl font-bold mb-2">Book a Consultation</h3>
            <p className="text-gray-500 mb-6">Select a date and time that works for you.</p>
            
            {/* Mock Calendar Widget inside the preview */}
            <div className="border border-gray-200 rounded-xl p-4">
              <div className="flex justify-between items-center mb-4">
                <span className="font-semibold text-lg">October 2026</span>
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center">&lt;</div>
                  <div className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center">&gt;</div>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2 text-center text-sm">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <div key={d} className="font-medium text-gray-400">{d}</div>)}
                {/* Dummy days */}
                {Array.from({length: 31}).map((_, i) => (
                  <div key={i} className={`p-2 rounded-lg ${i === 14 ? 'bg-indigo-600 text-white' : i < 10 ? 'text-gray-300' : 'hover:bg-gray-100 cursor-pointer'}`}>
                    {i + 1}
                  </div>
                ))}
              </div>
            </div>
            
            <button 
              onClick={() => toast.info('This is a preview — clients will see this on your website')}
              className="w-full mt-6 py-3 bg-black text-white rounded-xl font-medium"
            >
              Continue
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
