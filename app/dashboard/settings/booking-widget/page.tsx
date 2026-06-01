'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, MonitorSmartphone, Code, Save, Copy, Check, Globe, Palette, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useAppStore } from '@/lib/store';

export default function BookingWidgetSettings() {
  const { agencyId, addToast } = useAppStore();
  const [accepting, setAccepting] = useState(true);
  const [leadTime, setLeadTime] = useState(14);
  const [brandColor, setBrandColor] = useState('#6366f1');
  const [copied, setCopied] = useState(false);
  const [selectedDate, setSelectedDate] = useState(14);
  const [showWeekends, setShowWeekends] = useState(true);

  const companyId = agencyId ?? 'your-agency-id';
  const widgetSrc = `https://zyntune.site/api/widget?agency=${companyId}&color=${encodeURIComponent(brandColor)}&lead_time=${leadTime}`;
  const embedCode = `<!-- Zyntune Booking Widget -->\n<script src="${widgetSrc}"></script>\n<div id="zyntune-booking" data-agency="${companyId}" data-color="${brandColor}" data-lead-time="${leadTime}"></div>`;
  const testUrl = `https://zyntune.site/api/widget?agency=${companyId}&color=${encodeURIComponent(brandColor)}&lead_time=${leadTime}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    addToast('Embed code copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = () => {
    addToast('✅ Booking widget settings saved!', 'success');
  };

  // Generate calendar days for preview
  const daysInMonth = 31;
  const firstDayOffset = 3; // Wednesday start for Oct 2026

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
          {/* Availability */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm"
          >
            <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-5">
              <Calendar className="w-5 h-5 text-indigo-400" />
              Availability
            </h2>
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-zinc-300">Accepting new bookings</span>
                  <p className="text-[10px] text-zinc-600 mt-0.5">Toggle off to pause incoming inquiries</p>
                </div>
                <button
                  onClick={() => setAccepting(!accepting)}
                  className={`w-12 h-6 rounded-full relative transition-colors ${accepting ? 'bg-emerald-500' : 'bg-zinc-700'}`}
                >
                  <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${accepting ? 'right-1' : 'left-1'}`} />
                </button>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-400">Lead Time (Days)</label>
                <p className="text-[10px] text-zinc-600">Minimum days before an event date that bookings can be made</p>
                <input
                  type="number"
                  value={leadTime}
                  onChange={(e) => setLeadTime(Number(e.target.value))}
                  min={1}
                  max={180}
                  className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50 transition-colors"
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-zinc-300">Show weekends</span>
                  <p className="text-[10px] text-zinc-600 mt-0.5">Allow weekend dates on the calendar</p>
                </div>
                <button
                  onClick={() => setShowWeekends(!showWeekends)}
                  className={`w-12 h-6 rounded-full relative transition-colors ${showWeekends ? 'bg-emerald-500' : 'bg-zinc-700'}`}
                >
                  <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${showWeekends ? 'right-1' : 'left-1'}`} />
                </button>
              </div>
            </div>
          </motion.div>

          {/* Branding */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm"
          >
            <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
              <Palette className="w-5 h-5 text-indigo-400" />
              Branding
            </h2>
            <div className="space-y-3">
              <label className="text-sm font-medium text-zinc-400">Primary Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="w-10 h-10 rounded-lg border border-white/10 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="flex-1 bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 text-sm font-mono focus:outline-none focus:border-indigo-500/50"
                />
              </div>
              <div className="flex gap-2 mt-2">
                {['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setBrandColor(c)}
                    className={`w-8 h-8 rounded-lg border-2 transition-all ${brandColor === c ? 'border-white scale-110' : 'border-transparent hover:border-white/30'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </motion.div>

          {/* Embed Code */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm"
          >
            <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
              <Code className="w-5 h-5 text-indigo-400" />
              Embed Code
            </h2>
            <p className="text-sm text-zinc-400 mb-4">Copy this snippet to embed the booking widget on your own website.</p>
            <div className="relative">
              <pre className="bg-black/60 p-4 rounded-xl text-sm text-zinc-300 overflow-x-auto border border-white/5 whitespace-pre-wrap break-all">
                {embedCode}
              </pre>
              <button
                onClick={handleCopy}
                className={`absolute top-2 right-2 flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-all ${
                  copied
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'
                }`}
              >
                {copied ? <><Check className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy</>}
              </button>
            </div>
          </motion.div>
          
          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-colors shadow-lg shadow-indigo-500/25"
            >
              <Save className="w-4 h-4" />
              Save Changes
            </button>
            <a
              href={`/widget-preview?agency=${companyId}&color=${encodeURIComponent(brandColor)}&lead_time=${leadTime}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl text-sm font-bold transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Test Live
            </a>
          </div>
        </div>

        {/* Live Preview Panel */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="p-2 border border-white/10 rounded-3xl bg-black/40 backdrop-blur-sm relative h-full min-h-[500px] sticky top-24"
        >
          <div className="absolute top-0 left-1/2 -translate-x-1/2 px-4 py-1 bg-white/10 rounded-b-xl text-xs font-medium text-zinc-400 border-b border-x border-white/10 backdrop-blur-md z-10 flex items-center gap-1.5">
            <Globe className="w-3 h-3" />
            Live Preview
          </div>
          <div className="w-full h-full bg-white rounded-[20px] overflow-hidden p-6 pt-12 text-black">
            <h3 className="text-2xl font-bold mb-2">Book a Consultation</h3>
            <p className="text-gray-500 mb-6">Select a date and time that works for you.</p>
            
            {!accepting && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm font-medium text-center">
                ⚠️ Currently not accepting new bookings
              </div>
            )}
            
            {/* Calendar */}
            <div className="border border-gray-200 rounded-xl p-4">
              <div className="flex justify-between items-center mb-4">
                <span className="font-semibold text-lg">October 2026</span>
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center cursor-pointer hover:bg-gray-200 transition-colors">&lt;</div>
                  <div className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center cursor-pointer hover:bg-gray-200 transition-colors">&gt;</div>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-sm">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                  <div key={d} className="font-medium text-gray-400 py-1">{d}</div>
                ))}
                {/* Offset for first day */}
                {Array.from({ length: firstDayOffset }).map((_, i) => (
                  <div key={`offset-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const colIndex = (firstDayOffset + i) % 7;
                  const isWeekend = colIndex === 0 || colIndex === 6;
                  const isPast = day <= leadTime;
                  const isDisabled = isPast || (isWeekend && !showWeekends);
                  const isSelected = day === selectedDate;

                  return (
                    <div
                      key={day}
                      onClick={() => !isDisabled && setSelectedDate(day)}
                      className={`p-2 rounded-lg text-sm transition-all ${
                        isSelected
                          ? 'text-white font-bold shadow-md'
                          : isDisabled
                          ? 'text-gray-300 cursor-not-allowed'
                          : 'hover:bg-gray-100 cursor-pointer'
                      }`}
                      style={isSelected ? { backgroundColor: brandColor } : undefined}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>
            
            <button
              className="w-full mt-6 py-3 text-white rounded-xl font-medium transition-all hover:opacity-90"
              style={{ backgroundColor: brandColor }}
            >
              Continue
            </button>

            <p className="text-center text-[10px] text-gray-400 mt-3">
              Powered by <span className="font-bold">Zyntune</span>
            </p>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
