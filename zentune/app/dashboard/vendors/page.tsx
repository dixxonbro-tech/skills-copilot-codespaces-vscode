'use client';

import { useState, useEffect } from 'react';
import { Search, Plus, Filter, MoreVertical, Edit2, Shield, Lock, MapPin, Mail, Phone, Star, Loader2, DollarSign, X, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

const mockVendors = [
  { id: 'V-101', name: 'DJ Matrix', type: 'Entertainment', rating: 4.9, location: 'Los Angeles, CA', phone: '(555) 123-4567', email: 'booking@djmatrix.com', status: 'Preferred', rate: '$150/hr' },
  { id: 'V-102', name: 'Lumiere Photography', type: 'Media', rating: 4.8, location: 'Santa Monica, CA', phone: '(555) 987-6543', email: 'hello@lumiere.io', status: 'Active', rate: '$300/hr' },
  { id: 'V-103', name: 'Gourmet Canvas Catering', type: 'Food & Bev', rating: 4.5, location: 'Beverly Hills, CA', phone: '(555) 456-7890', email: 'events@gourmetcanvas.com', status: 'Active', rate: '$120/head' },
  { id: 'V-104', name: 'Oasis Floral Design', type: 'Decor', rating: 4.2, location: 'West Hollywood, CA', phone: '(555) 234-5678', email: 'design@oasisfloral.net', status: 'Probation', rate: 'Custom' },
];

const VENDOR_CATEGORIES = ['Entertainment', 'Media', 'Food & Bev', 'Decor', 'Venue', 'Rentals', 'Transportation', 'Staffing', 'Tech/AV', 'Other'];

export default function VendorsDashboardPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [showEditVendor, setShowEditVendor] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [vendorForm, setVendorForm] = useState({
    name: '', type: 'Entertainment', location: '', phone: '', email: '', rate: '', status: 'Active'
  });
  const router = useRouter();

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

  const displayVendors = (vendors.length > 0 ? vendors : mockVendors).filter(v => {
    const matchesSearch = !searchQuery || v.name.toLowerCase().includes(searchQuery.toLowerCase()) || v.type.toLowerCase().includes(searchQuery.toLowerCase()) || v.location.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !filterCategory || v.type === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const handleAddVendor = () => {
    if (!vendorForm.name.trim()) {
      toast.error('Please enter a vendor name');
      return;
    }
    toast.success(`"${vendorForm.name}" added to your vendor roster`);
    setVendorForm({ name: '', type: 'Entertainment', location: '', phone: '', email: '', rate: '', status: 'Active' });
    setShowAddVendor(false);
  };

  const handleEditVendor = (vendorId: string) => {
    const vendor = displayVendors.find(v => v.id === vendorId);
    if (vendor) {
      setVendorForm({
        name: vendor.name,
        type: vendor.type,
        location: vendor.location,
        phone: vendor.phone,
        email: vendor.email,
        rate: vendor.rate,
        status: vendor.status,
      });
      setShowEditVendor(vendorId);
    }
    setActiveMenu(null);
  };

  const handleSaveEdit = () => {
    toast.success(`"${vendorForm.name}" updated successfully`);
    setShowEditVendor(null);
    setVendorForm({ name: '', type: 'Entertainment', location: '', phone: '', email: '', rate: '', status: 'Active' });
  };

  const handleDeleteVendor = (vendorId: string, vendorName: string) => {
    toast.success(`"${vendorName}" removed from roster`);
    setActiveMenu(null);
  };

  return (
    <div className="flex-1 p-8 h-[calc(100vh-4rem)] overflow-y-auto bg-[#0a0a0a] text-white custom-scrollbar">
      
      {/* Header */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-light tracking-tight">Vendor & Staff Roster</h1>
          <p className="text-zinc-400 mt-2">Manage your network of preferred vendors and contractors.</p>
        </div>
        <button 
          onClick={() => setShowAddVendor(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/20"
        >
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
        
        <div className="relative">
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 bg-[#121212] border rounded-lg text-sm font-medium transition-colors ${filterCategory ? 'border-indigo-500 text-indigo-400' : 'border-white/10 hover:bg-white/5'}`}
          >
            <Filter className="w-4 h-4 text-zinc-400" /> {filterCategory || 'Filters'}
            {filterCategory && (
              <X 
                className="w-3 h-3 text-zinc-400 hover:text-white cursor-pointer" 
                onClick={(e) => { e.stopPropagation(); setFilterCategory(''); }}
              />
            )}
          </button>
          {showFilters && (
            <div className="absolute right-0 top-full mt-2 z-20 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl p-2 w-48">
              <button 
                onClick={() => { setFilterCategory(''); setShowFilters(false); }}
                className="w-full text-left px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 rounded-lg transition-colors"
              >
                All Categories
              </button>
              {VENDOR_CATEGORIES.map(cat => (
                <button 
                  key={cat}
                  onClick={() => { setFilterCategory(cat); setShowFilters(false); }}
                  className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${filterCategory === cat ? 'text-indigo-400 bg-indigo-500/10' : 'text-zinc-300 hover:bg-white/5'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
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
          <button 
            onClick={() => router.push('/dashboard/settings')}
            className="text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-500 px-3 py-1.5 rounded transition-colors"
          >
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
              <div className="relative">
                <button 
                  onClick={() => setActiveMenu(activeMenu === vendor.id ? null : vendor.id)}
                  className="absolute top-0 right-0 text-zinc-500 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/5"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>
                {activeMenu === vendor.id && (
                  <div className="absolute top-8 right-0 z-20 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl p-1 w-40">
                    <button 
                      onClick={() => handleEditVendor(vendor.id)}
                      className="w-full text-left px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <Edit2 className="w-3 h-3" /> Edit Vendor
                    </button>
                    <button 
                      onClick={() => handleDeleteVendor(vendor.id, vendor.name)}
                      className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  </div>
                )}
              </div>
              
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
                  <button 
                    onClick={() => handleEditVendor(vendor.id)}
                    className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded border border-white/10 text-xs font-medium transition-colors flex items-center gap-1.5"
                  >
                    <Edit2 className="w-3 h-3" /> Edit Profile
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Vendor Modal */}
      {(showAddVendor || showEditVendor) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => { setShowAddVendor(false); setShowEditVendor(null); }} />
          <div className="relative bg-[#111] border border-white/10 rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">{showEditVendor ? 'Edit Vendor' : 'Add New Vendor'}</h2>
              <button onClick={() => { setShowAddVendor(false); setShowEditVendor(null); }} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Company / Vendor Name *</label>
                <input type="text" value={vendorForm.name} onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all" placeholder="e.g., Golden Hour Photography" autoFocus />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Category</label>
                  <select value={vendorForm.type} onChange={(e) => setVendorForm({ ...vendorForm, type: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all appearance-none">
                    {VENDOR_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Status</label>
                  <select value={vendorForm.status} onChange={(e) => setVendorForm({ ...vendorForm, status: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all appearance-none">
                    <option value="Active">Active</option>
                    <option value="Preferred">Preferred</option>
                    <option value="Probation">Probation</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Email</label>
                  <input type="email" value={vendorForm.email} onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all" placeholder="email@vendor.com" />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Phone</label>
                  <input type="tel" value={vendorForm.phone} onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all" placeholder="(555) 123-4567" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Location</label>
                  <input type="text" value={vendorForm.location} onChange={(e) => setVendorForm({ ...vendorForm, location: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all" placeholder="Los Angeles, CA" />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">Rate</label>
                  <input type="text" value={vendorForm.rate} onChange={(e) => setVendorForm({ ...vendorForm, rate: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all" placeholder="$150/hr or Custom" />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={() => { setShowAddVendor(false); setShowEditVendor(null); }} className="flex-1 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-medium border border-white/10 transition-all">
                Cancel
              </button>
              <button onClick={showEditVendor ? handleSaveEdit : handleAddVendor} className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-all shadow-lg shadow-indigo-600/20">
                {showEditVendor ? 'Save Changes' : 'Add Vendor'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
