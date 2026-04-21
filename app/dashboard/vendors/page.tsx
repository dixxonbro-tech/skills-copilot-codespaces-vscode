'use client';

import { Users, UserPlus, Search, Bot, Sparkles } from 'lucide-react';

export default function VendorsPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <Users className="w-8 h-8 text-purple-400" />
            Vendors & Staff
          </h1>
          <p className="text-zinc-400 mt-1">Manage your professional network and agency team.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/25">
          <UserPlus className="w-4 h-4" />
          Add New
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        <input 
          type="text" 
          placeholder="Search vendors, staff, or specialties..." 
          className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
        />
      </div>

      {/* Zynn AI Scout Recommendation */}
      <div className="p-6 border border-indigo-500/20 rounded-2xl bg-indigo-500/5 backdrop-blur-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4">
          <Sparkles className="w-6 h-6 text-indigo-400 opacity-20 group-hover:opacity-100 transition-opacity" />
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Bot className="w-5 h-5 text-indigo-400" />
              Zynn AI Scout
            </h3>
            <p className="text-sm text-zinc-400 max-w-xl">
              I've identified a gap in your "Lighting & AV" coverage for the October season. 
              Based on your budget and preferred brand style, I recommend reaching out to <span className="text-indigo-400 font-bold">Lumina Pro Audio</span>.
            </p>
          </div>
          <button className="px-6 py-2 bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg text-sm font-bold transition-all shadow-lg shadow-indigo-500/20 whitespace-nowrap">
            Scout Details
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          { name: 'Elite Catering NY', role: 'Catering', status: 'Preferred', color: 'bg-emerald-500' },
          { name: 'Grand Estate Venue', role: 'Venue', status: 'Verified', color: 'bg-blue-500' },
          { name: 'DJ Marcus', role: 'Lead DJ', status: 'Staff', color: 'bg-indigo-500' },
          { name: 'Floral Dreams', role: 'Decor', status: 'Pending', color: 'bg-amber-500' },
        ].map((vendor, i) => (
          <div key={i} className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm group hover:border-indigo-500/50 transition-all">
            <div className="flex items-center gap-4 mb-6">
              <div className={`w-12 h-12 rounded-full ${vendor.color}/20 flex items-center justify-center text-xl font-bold ${vendor.color.replace('bg-', 'text-')}`}>
                {vendor.name[0]}
              </div>
              <div>
                <h4 className="font-bold text-white group-hover:text-indigo-400 transition-colors">{vendor.name}</h4>
                <p className="text-xs text-zinc-500">{vendor.role} • {vendor.status}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-lg text-xs font-bold transition-all">
                Message
              </button>
              <button className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-lg text-xs font-bold transition-all">
                Manage
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
