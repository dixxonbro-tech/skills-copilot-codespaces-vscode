'use client';

import { useState, useEffect } from 'react';
import { Search, Plus, Filter, MoreVertical, Edit2, Shield, Lock, MapPin, Mail, Phone, Star, Loader2, DollarSign } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const mockVendors = [
  { id: 'V-101', name: 'DJ Matrix', type: 'Entertainment', rating: 4.9, location: 'Los Angeles, CA', phone: '(555) 123-4567', email: 'booking@djmatrix.com', status: 'Preferred', rate: '$150/hr' },
  { id: 'V-102', name: 'Lumiere Photography', type: 'Media', rating: 4.8, location: 'Santa Monica, CA', phone: '(555) 987-6543', email: 'hello@lumiere.io', status: 'Active', rate: '$300/hr' },
  { id: 'V-103', name: 'Gourmet Canvas Catering', type: 'Food & Bev', rating: 4.5, location: 'Beverly Hills, CA', phone: '(555) 456-7890', email: 'events@gourmetcanvas.com', status: 'Active', rate: '$120/head' },
  { id: 'V-104', name: 'Oasis Floral Design', type: 'Decor', rating: 4.2, location: 'West Hollywood, CA', phone: '(555) 234-5678', email: 'design@oasisfloral.net', status: 'Probation', rate: 'Custom' },
];

export default function VendorsDashboardPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVendors = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('role', 'vendor');
      
      if (data && data.length > 0) {
        setVendors(data.map(d => ({
          id: d.id.slice(0, 8),
          name: d.full_name || 'Unnamed Vendor',
          type: 'Vendor',
          rating: 4.5,
          location: 'Local',
          phone: '(555) 000-0000',
          email: 'contact@vendor.com',
          status: 'Active',
          rate: 'Custom'
        })));
      }
      setLoading(false);
    };

    fetchVendors();
  }, []);

  const displayVendors = vendors.length > 0 ? vendors : mockVendors;

  return (
    <div className="flex-1 p-8 h-[calc(100vh-4rem)] overflow-y-auto bg-[#0a0a0a] text-white custom-scrollbar">
      
      {/* Header */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-light tracking-tight">Vendor & Staff Roster</h1>
          <p className="text-zinc-400 mt-2">Manage your network of preferred vendors and contractors.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/20">
          <Plus className="w-4 h-4" /> Add Vendor
        </button>
      </div>

      {/* Action Bar */}
      <div className="flex gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input 
            type="text" 
            placeholder="Search by name, category, or location..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#121212] border border-white/10 rounded-lg py-2 px-4 pl-10 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
          />
        </div>
        
        <button className="flex items-center gap-2 px-4 py-2 bg-[#121212] border border-white/10 hover:bg-white/5 rounded-lg text-sm font-medium transition-colors">
          <Filter className="w-4 h-4 text-zinc-400" /> Filters
        </button>
      </div>

      {/* Enterprise Feature Banner */}
      <div className="mb-8 p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 relative overflow-hidden group flex items-start gap-4">
        <div className="absolute top-4 right-4 p-1.5 rounded-md bg-amber-500/20">
          <Lock className="w-4 h-4 text-amber-500" />
        </div>
        <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
          <Shield className="w-5 h-5 text-amber-500" />
        </div>
        <div>
          <h3 className="font-medium text-amber-500 mb-1">Vendor Background Checks & Compliance</h3>
          <p className="text-sm text-amber-500/70 mb-3 max-w-2xl">Enterprise Tier Required. Automatically verify business licenses, insurance documents, and run automated background checks on all new vendors added to your roster.</p>
          <button className="text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-500 px-3 py-1.5 rounded transition-colors">
            Upgrade Plan
          </button>
        </div>
      </div>

      {/* Vendor Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64 text-zinc-500">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {displayVendors.map((vendor) => (
            <div key={vendor.id} className="bg-[#121212] border border-white/10 rounded-2xl p-6 hover:border-indigo-500/50 transition-colors group relative">
              <button className="absolute top-6 right-6 text-zinc-500 hover:text-white transition-colors">
                <MoreVertical className="w-5 h-5" />
              </button>
              
              <div className="flex items-start gap-4 mb-6">
                <div className="w-14 h-14 rounded-full bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30 text-xl font-medium text-indigo-300">
                  {vendor.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-medium">{vendor.name}</h3>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                      vendor.status === 'Preferred' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                      vendor.status === 'Active' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                      'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                      {vendor.status}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-400 flex items-center gap-1.5 mb-2">
                    <span className="text-indigo-400 font-medium">{vendor.type}</span>
                    •
                    <span className="flex items-center text-amber-400">
                      <Star className="w-3 h-3 fill-current mr-1" /> {vendor.rating}
                    </span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm mb-6 pb-6 border-b border-white/10">
                <div className="space-y-3 text-zinc-300">
                  <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-zinc-500" /> {vendor.location}</p>
                  <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-zinc-500" /> {vendor.phone}</p>
                </div>
                <div className="space-y-3 text-zinc-300">
                  <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-zinc-500" /> <span className="truncate">{vendor.email}</span></p>
                  <p className="flex items-center gap-2"><DollarSign className="w-4 h-4 text-zinc-500" /> <span className="font-mono">{vendor.rate}</span></p>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <div className="text-xs text-zinc-500 font-mono">ID: {vendor.id}</div>
                <div className="flex gap-2">
                  <button className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded border border-white/10 text-xs font-medium transition-colors flex items-center gap-1.5">
                    <Edit2 className="w-3 h-3" /> Edit Profile
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
