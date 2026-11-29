'use client';

import { MonitorSmartphone, Save, Copy, Check, Globe, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '@/lib/store';

export default function BookingWidgetSettings() {
  const { agencyId, addToast } = useAppStore();
  const [accepting, setAccepting] = useState(true);
  const [leadTime, setLeadTime] = useState(14);
  const [brandColor, setBrandColor] = useState('#4F46E5');
  const [copied, setCopied] = useState(false);
  const [selectedDate, setSelectedDate] = useState(16);
  const [showWeekends, setShowWeekends] = useState(true);

  const companyId = agencyId ?? 'your-agency-id';
  const widgetSrc = `https://upque.app/api/widget?agency=${companyId}&color=${encodeURIComponent(brandColor)}&lead_time=${leadTime}`;
  const embedCode = `<!-- upQue Booking Widget -->\n<script src="${widgetSrc}"></script>\n<div id="upque-booking" data-agency="${companyId}" data-color="${brandColor}" data-lead-time="${leadTime}"></div>`;

  const handleCopy = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    addToast('Embed code copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = () => {
    addToast('✅ Booking widget settings saved!', 'success');
  };

  const daysInMonth = 31;
  const firstDayOffset = 3;

  return (
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2 leading-tight">
            <MonitorSmartphone className="w-5 h-5 text-indigo-400" />
            Booking Widget Customization
          </h1>
          <p className="text-xs text-zinc-500">Configure inquiry availability rules, widget accent color, and external website embed snippet.</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/widget-preview?agency=${companyId}&color=${encodeURIComponent(brandColor)}&lead_time=${leadTime}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 text-zinc-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Test Live
          </a>
          <button
            onClick={handleSave}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-md shadow-indigo-500/20"
          >
            <Save className="w-3.5 h-3.5" /> Save Changes
          </button>
        </div>
      </div>

      {/* 2-Column Desktop Grid Fitted to Screen */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Left Table: Compact Grouped Controls */}
        <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Widget Rules & Embed</span>
            <span className={`text-[10px] font-bold ${accepting ? 'text-emerald-400' : 'text-amber-400'}`}>
              {accepting ? '● Live & Accepting' : '● Paused'}
            </span>
          </div>

          <div className="divide-y divide-white/5">
            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Availability Rules
            </div>

            <div className="px-4 py-2.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-zinc-200">Accepting New Bookings</p>
                <p className="text-[10px] text-zinc-500">Toggle off to pause incoming lead inquiries</p>
              </div>
              <button
                onClick={() => setAccepting(!accepting)}
                className={`w-9 h-5 rounded-full relative transition-colors ${accepting ? 'bg-emerald-500' : 'bg-white/10'}`}
              >
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${accepting ? 'left-4.5' : 'left-0.5'}`} />
              </button>
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-zinc-300">Minimum Lead Time (Days)</p>
                <p className="text-[10px] text-zinc-500">Buffer days before earliest bookable date</p>
              </div>
              <input
                type="number"
                value={leadTime}
                onChange={(e) => setLeadTime(Number(e.target.value))}
                min={1}
                max={180}
                className="w-20 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-mono text-white text-right focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <div className="px-4 py-2.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-zinc-200">Allow Weekend Bookings</p>
                <p className="text-[10px] text-zinc-500">Enable Saturday & Sunday slots on calendar</p>
              </div>
              <button
                onClick={() => setShowWeekends(!showWeekends)}
                className={`w-9 h-5 rounded-full relative transition-colors ${showWeekends ? 'bg-emerald-500' : 'bg-white/10'}`}
              >
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${showWeekends ? 'left-4.5' : 'left-0.5'}`} />
              </button>
            </div>

            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Widget Accent Color
            </div>

            <div className="px-4 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="w-6 h-6 rounded border border-white/10 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={brandColor}
                  onChange={(e) => setBrandColor(e.target.value)}
                  className="w-24 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-mono text-zinc-200 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5">
                {['#4F46E5', '#7C3AED', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setBrandColor(c)}
                    className={`w-5 h-5 rounded-md border transition-all ${brandColor === c ? 'border-white scale-110' : 'border-transparent opacity-75 hover:opacity-100'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500 flex items-center justify-between">
              <span>HTML Embed Snippet</span>
              <button
                onClick={handleCopy}
                className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 normal-case flex items-center gap-1"
              >
                {copied ? <><Check className="w-3 h-3 text-emerald-400" /> Copied</> : <><Copy className="w-3 h-3" /> Copy Snippet</>}
              </button>
            </div>

            <div className="p-3 bg-black/50">
              <pre className="text-[11px] font-mono text-zinc-400 overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">
                {embedCode}
              </pre>
            </div>
          </div>
        </div>

        {/* Right Panel: Compact Interactive Live Preview */}
        <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-indigo-400" /> Interactive Embed Preview
            </span>
            <span className="text-[10px] font-mono text-zinc-500">October 2026</span>
          </div>

          <div className="p-3.5">
            <div className="bg-white rounded-xl p-4 text-black shadow-lg">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Book a Consultation</h3>
                  <p className="text-[11px] text-gray-500">Select an available date below</p>
                </div>
                {!accepting && (
                  <span className="px-2 py-0.5 bg-amber-100 border border-amber-300 rounded text-amber-800 text-[10px] font-bold">
                    Paused
                  </span>
                )}
              </div>

              <div className="border border-gray-200 rounded-lg p-2.5">
                <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                    <div key={d} className="font-semibold text-gray-400 py-0.5">{d}</div>
                  ))}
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
                      <button
                        type="button"
                        key={day}
                        disabled={isDisabled}
                        onClick={() => !isDisabled && setSelectedDate(day)}
                        className={`py-1.5 rounded-md text-xs transition-all ${
                          isSelected
                            ? 'text-white font-bold shadow-sm'
                            : isDisabled
                              ? 'text-gray-300 cursor-not-allowed'
                              : 'text-gray-700 hover:bg-gray-100'
                        }`}
                        style={isSelected ? { backgroundColor: brandColor } : undefined}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-[10px] text-gray-400">Powered by <strong className="text-gray-600">upQue</strong></span>
                <button
                  type="button"
                  className="px-4 py-1.5 text-white rounded-lg text-xs font-bold transition-opacity hover:opacity-90"
                  style={{ backgroundColor: brandColor }}
                >
                  Continue → Oct {selectedDate}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
