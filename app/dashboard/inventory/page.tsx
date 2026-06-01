'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState, useMemo } from 'react';
import { useInventory, type UIInventoryItem } from '@/hooks/useInventory';
import { motion, AnimatePresence } from 'framer-motion';
import { Package, Search, Plus, AlertTriangle, CheckCircle2, BarChart3, Filter, Grid, List, Edit3, Trash2, ArrowUp, ArrowDown, Tag, Palette, Move, Eye, ChevronDown, X, Save, Check, Copy } from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

type ItemCategory = 'Decor' | 'Furniture' | 'Linens' | 'Lighting' | 'Tableware' | 'Signage' | 'Floral Props';
type ItemStatus   = 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Reserved';

interface InventoryItem {
  id: string;
  name: string;
  category: ItemCategory;
  qty: number;
  minQty: number;
  reserved: number;
  color?: string;
  status: ItemStatus;
  eventAssigned?: string;
  kitGroup?: string;
  sku: string;
}

interface DecorKit {
  id: string;
  name: string;
  theme: string;
  emoji: string;
  items: string[]; // item IDs
  color: string;
}

// ── Mock data ─────────────────────────────────────────────────────────────────

const RICH_INVENTORY: InventoryItem[] = [
  { id: '1', sku: 'DCR-001', name: 'Acrylic Seating Chart Frame',   category: 'Signage',      qty: 8,   minQty: 2, reserved: 3, color: 'Clear',         status: 'In Stock',    eventAssigned: 'Smith-Johnson Wedding', kitGroup: 'Modern Elegance' },
  { id: '2', sku: 'DCR-002', name: 'Gold Candelabra (3-arm)',        category: 'Decor',        qty: 12,  minQty: 4, reserved: 6, color: 'Gold',           status: 'In Stock',    eventAssigned: 'Smith-Johnson Wedding', kitGroup: 'Garden Romantic' },
  { id: '3', sku: 'LIN-001', name: 'Ivory Satin Tablecloth (90")',   category: 'Linens',       qty: 3,   minQty: 5, reserved: 0, color: 'Ivory',          status: 'Low Stock'   },
  { id: '4', sku: 'LIT-001', name: 'Edison String Light (50ft)',     category: 'Lighting',     qty: 20,  minQty: 5, reserved: 10, color: 'Warm White',    status: 'In Stock',    kitGroup: 'Rustic Outdoor'          },
  { id: '5', sku: 'FRN-001', name: 'Chiavari Chair (Gold)',          category: 'Furniture',    qty: 150, minQty: 50, reserved: 100, color: 'Gold',         status: 'In Stock',   eventAssigned: 'Davis Anniversary'  },
  { id: '6', sku: 'FRN-002', name: 'Farm Table (8ft)',               category: 'Furniture',    qty: 8,   minQty: 2, reserved: 5,  color: 'Natural Wood',  status: 'Low Stock',  kitGroup: 'Rustic Outdoor'          },
  { id: '7', sku: 'TBL-001', name: 'Mercury Glass Votive (4")',      category: 'Tableware',    qty: 0,   minQty: 20, reserved: 0, color: 'Silver',         status: 'Out of Stock'                                       },
  { id: '8', sku: 'FLR-001', name: 'Eucalyptus Garland (6ft)',       category: 'Floral Props', qty: 15,  minQty: 3, reserved: 8,  color: 'Sage Green',    status: 'In Stock',   kitGroup: 'Garden Romantic'         },
  { id: '9', sku: 'SIG-001', name: 'Neon "Mr & Mrs" Sign',           category: 'Signage',      qty: 2,   minQty: 1, reserved: 1,  color: 'White',         status: 'In Stock'    },
  { id:'10', sku: 'DCR-003', name: 'Pampas Grass Bundle (Large)',    category: 'Decor',        qty: 1,   minQty: 3, reserved: 1, color: 'Cream',           status: 'Low Stock',  kitGroup: 'Boho Luxe'               },
];

/** Derive page-local InventoryItem status from quantity vs threshold */
function deriveStatus(qty: number, minQty: number): ItemStatus {
  if (qty === 0) return 'Out of Stock';
  if (qty <= minQty) return 'Low Stock';
  return 'In Stock';
}

/** Map hook's UIInventoryItem → page-local InventoryItem */
function toLocalItem(ui: UIInventoryItem): InventoryItem {
  const reserved = Math.max(0, ui.quantity - ui.availableQty);
  const qty = ui.quantity;
  const minQty = ui.lowStockThreshold;
  return {
    id: ui.id,
    name: ui.name,
    sku: ui.sku,
    category: (ui.category.charAt(0).toUpperCase() + ui.category.slice(1)) as ItemCategory,
    qty,
    minQty,
    reserved,
    status: deriveStatus(qty, minQty),
  };
}

const DECOR_KITS: DecorKit[] = [
  { id: 'k1', name: 'Garden Romantic',  theme: 'Dusty Rose & Sage, soft candlelight, lush florals',     emoji: '🌸', items: ['2','8'],        color: 'from-rose-500/10 to-emerald-500/10 border-rose-500/20'    },
  { id: 'k2', name: 'Modern Elegance',  theme: 'Black, white & gold — clean lines, acrylic accents',    emoji: '✨', items: ['1'],            color: 'from-zinc-500/10 to-amber-500/10 border-zinc-500/20'      },
  { id: 'k3', name: 'Rustic Outdoor',   theme: 'Natural wood, Edison lights, greenery',                  emoji: '🏡', items: ['4','6'],        color: 'from-amber-500/10 to-stone-500/10 border-amber-500/20'    },
  { id: 'k4', name: 'Boho Luxe',        theme: 'Pampas grass, macramé, terracotta & cream',              emoji: '🌾', items: ['10'],           color: 'from-orange-500/10 to-rose-500/10 border-orange-500/20'   },
];

const CATEGORIES: (ItemCategory | 'All')[] = ['All', 'Decor', 'Furniture', 'Linens', 'Lighting', 'Tableware', 'Signage', 'Floral Props'];

const statusConfig: Record<ItemStatus, { color: string; bg: string; border: string }> = {
  'In Stock':     { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  'Low Stock':    { color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20'   },
  'Out of Stock': { color: 'text-red-400',      bg: 'bg-red-500/10',     border: 'border-red-500/20'     },
  'Reserved':     { color: 'text-blue-400',     bg: 'bg-blue-500/10',    border: 'border-blue-500/20'    },
};

// ── Kit Customizer ────────────────────────────────────────────────────────────

function DecorKitCustomizer({
  kits,
  inventory,
}: {
  kits: DecorKit[];
  inventory: InventoryItem[];
}) {
  const [selectedKit, setSelectedKit] = useState<DecorKit | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Decor Kits</p>
        <button className="flex items-center gap-1 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors">
          <Plus className="w-3 h-3" /> New Kit
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {kits.map((kit) => {
          const kitItems = inventory.filter((i) => kit.items.includes(i.id));
          const isSelected = selectedKit?.id === kit.id;
          return (
            <motion.button
              key={kit.id}
              layout
              onClick={() => setSelectedKit(isSelected ? null : kit)}
              className={`p-4 rounded-2xl border bg-gradient-to-br text-left transition-all hover:scale-[1.01] ${kit.color} ${
                isSelected ? 'ring-1 ring-indigo-500/50' : ''
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <span className="text-2xl">{kit.emoji}</span>
                <div className="flex gap-1">
                  <button
                    onClick={(e) => { e.stopPropagation(); }}
                    className="p-1 hover:bg-white/10 rounded-lg text-zinc-600 hover:text-white transition-all"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); }}
                    className="p-1 hover:bg-white/10 rounded-lg text-zinc-600 hover:text-white transition-all"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <p className="text-sm font-bold text-white">{kit.name}</p>
              <p className="text-[10px] text-zinc-400 mt-0.5 leading-relaxed">{kit.theme}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[9px] font-bold text-zinc-500">{kitItems.length} items</span>
                {kitItems.some((i) => i.status === 'Low Stock' || i.status === 'Out of Stock') && (
                  <span className="flex items-center gap-0.5 text-[9px] font-bold text-amber-400">
                    <AlertTriangle className="w-2.5 h-2.5" /> Stock Alert
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence>
        {selectedKit && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 border border-indigo-500/20 bg-indigo-500/5 rounded-2xl space-y-2">
              <p className="text-xs font-bold text-indigo-300">{selectedKit.emoji} {selectedKit.name} — Kit Contents</p>
              {inventory
                .filter((i) => selectedKit.items.includes(i.id))
                .map((item) => {
                  const sc = statusConfig[item.status];
                  return (
                    <div key={item.id} className="flex items-center justify-between p-2.5 bg-black/30 rounded-xl border border-white/5">
                      <p className="text-xs text-zinc-300">{item.name}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-500">×{item.qty}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${sc.color} ${sc.bg} ${sc.border}`}>
                          {item.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              <button className="w-full py-2 border border-dashed border-white/15 hover:border-indigo-500/40 text-zinc-600 hover:text-indigo-400 rounded-xl text-[10px] font-bold transition-all flex items-center justify-center gap-1">
                <Plus className="w-3 h-3" /> Add Item to Kit
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function InventoryManagerPage() {
  const { items: hookItems, loading, usingMockData, adjustQuantity } = useInventory();

  // Fall back to rich mock data for demo; map hook items when authenticated
  const items = useMemo<InventoryItem[]>(() => {
    if (usingMockData) return RICH_INVENTORY;
    return hookItems.map(toLocalItem);
  }, [hookItems, usingMockData]);
  const [category, setCategory] = useState<ItemCategory | 'All'>('All');
  const [search,   setSearch]   = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [tab,      setTab]      = useState<'inventory' | 'kits'>('inventory');

  const filtered = items.filter((item) => {
    const matchCat    = category === 'All' || item.category === category;
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase()) ||
                        item.sku.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const lowStockCount = items.filter((i) => i.status === 'Low Stock' || i.status === 'Out of Stock').length;
  const totalItems    = items.reduce((s, i) => s + i.qty, 0);
  const reservedItems = items.reduce((s, i) => s + i.reserved, 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-white flex items-center gap-3">
            <Package className="w-7 h-7 text-indigo-400" />
            Inventory Manager
          </h1>
          <p className="text-zinc-400 mt-1">Track decor, furniture, and equipment across all events.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
          <Plus className="w-4 h-4" /> Add Item
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Items',    value: items.length,  icon: Package,      color: 'text-indigo-400'  },
          { label: 'Units in Stock', value: totalItems,    icon: BarChart3,    color: 'text-emerald-400' },
          { label: 'Reserved',       value: reservedItems, icon: Tag,          color: 'text-blue-400'    },
          { label: 'Needs Attention',value: lowStockCount, icon: AlertTriangle, color: 'text-amber-400', alert: lowStockCount > 0 },
        ].map((s) => (
          <div
            key={s.label}
            className={`p-4 rounded-2xl border bg-white/5 ${s.alert ? 'border-amber-500/20' : 'border-white/10'}`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{s.label}</p>
                <p className={`text-2xl font-black mt-1 ${s.color}`}>{s.value}</p>
              </div>
              <s.icon className={`w-5 h-5 mt-1 ${s.color} ${s.alert ? 'animate-pulse' : ''}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {[
          { id: 'inventory', label: 'All Inventory', icon: Package  },
          { id: 'kits',      label: 'Decor Kits',    icon: Palette  },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border transition-all ${
              tab === id
                ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'kits' ? (
        <DecorKitCustomizer kits={DECOR_KITS} inventory={items} />
      ) : (
        <>
          {/* Alerts */}
          {lowStockCount > 0 && (
            <div className="flex items-center gap-3 p-4 border border-amber-500/20 bg-amber-500/5 rounded-xl">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <p className="text-xs text-zinc-300">
                <span className="font-bold text-amber-300">{lowStockCount} items</span> are at or below minimum stock levels.
                {' '}<button className="text-amber-400 hover:text-amber-300 font-bold underline">View all alerts →</button>
              </p>
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or SKU..."
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>
            <div className="flex items-center gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat as any)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all border ${
                    category === cat
                      ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                      : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 p-1 bg-white/5 border border-white/10 rounded-xl">
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-all ${viewMode === 'list' ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                <Grid className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Inventory table / grid */}
          {viewMode === 'list' ? (
            <div className="border border-white/10 rounded-2xl overflow-hidden">
              <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-white/5 border-b border-white/10 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                <span className="col-span-4">Item</span>
                <span className="col-span-2">SKU / Category</span>
                <span className="col-span-1 text-center">Qty</span>
                <span className="col-span-1 text-center">Reserved</span>
                <span className="col-span-2">Status</span>
                <span className="col-span-2">Assigned To</span>
              </div>
              <div className="divide-y divide-white/5">
                <AnimatePresence>
                  {filtered.map((item, i) => {
                    const sc = statusConfig[item.status];
                    const available = item.qty - item.reserved;
                    const isLow     = item.qty <= item.minQty;
                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.03 }}
                        className="grid grid-cols-12 gap-4 px-5 py-3.5 hover:bg-white/5 transition-colors group"
                      >
                        <div className="col-span-4 flex items-center gap-3">
                          {isLow && <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                          <div>
                            <p className="text-sm font-medium text-zinc-200 group-hover:text-white transition-colors">{item.name}</p>
                            {item.color && (
                              <p className="text-[10px] text-zinc-600 flex items-center gap-1 mt-0.5">
                                <Palette className="w-2.5 h-2.5" /> {item.color}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="col-span-2 flex flex-col justify-center">
                          <p className="text-[10px] font-black text-zinc-600">{item.sku}</p>
                          <p className="text-[10px] text-zinc-500">{item.category}</p>
                        </div>
                        <div className="col-span-1 flex items-center justify-center">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => { if (!usingMockData) { adjustQuantity(item.id, -1); } }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-400"
                            >
                              <ArrowDown className="w-2.5 h-2.5" />
                            </button>
                            <span className="text-sm font-black text-white tabular-nums w-8 text-center">{item.qty}</span>
                            <button
                              onClick={() => { if (!usingMockData) { adjustQuantity(item.id, 1); } }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity w-5 h-5 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-zinc-400"
                            >
                              <ArrowUp className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </div>
                        <div className="col-span-1 flex items-center justify-center">
                          <span className={`text-sm font-black tabular-nums ${item.reserved > 0 ? 'text-blue-400' : 'text-zinc-600'}`}>
                            {item.reserved}
                          </span>
                        </div>
                        <div className="col-span-2 flex items-center">
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${sc.color} ${sc.bg} ${sc.border}`}>
                            {item.status}
                          </span>
                        </div>
                        <div className="col-span-2 flex items-center">
                          <p className="text-[10px] text-zinc-500 truncate">
                            {item.eventAssigned || item.kitGroup || '—'}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((item, i) => {
                const sc  = statusConfig[item.status];
                const isLow = item.qty <= item.minQty;
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className="p-5 border border-white/10 rounded-2xl bg-white/5 group hover:border-indigo-500/20 transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="text-sm font-bold text-white">{item.name}</p>
                        <p className="text-[10px] text-zinc-600 mt-0.5">{item.sku} · {item.category}</p>
                      </div>
                      {isLow && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-2xl font-black text-white tabular-nums">{item.qty}</p>
                        <p className="text-[10px] text-zinc-600">{item.reserved} reserved</p>
                      </div>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${sc.color} ${sc.bg} ${sc.border}`}>
                        {item.status}
                      </span>
                    </div>
                    {(item.eventAssigned || item.kitGroup) && (
                      <p className="text-[10px] text-zinc-600 mt-2 truncate">📌 {item.eventAssigned || item.kitGroup}</p>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
