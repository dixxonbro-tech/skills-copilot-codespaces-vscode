'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutGrid, Plus, Users, MapPin, Move, ZoomIn, ZoomOut, RotateCcw, Save, Download, Circle, Square, RectangleHorizontal, ChevronDown, Trash2, Edit3, Eye } from 'lucide-react';
import { useState, useRef } from 'react';
import { useAppStore } from '@/lib/store';

// ── Types ────────────────────────────────────────────────────────────────────

type TableShape = 'round' | 'rectangle' | 'cocktail';

interface TableItem {
  id: string;
  name: string;
  shape: TableShape;
  seats: number;
  x: number; // percent
  y: number; // percent
  guests: string[];
  rotation: number;
}

interface FloorElement {
  id: string;
  type: 'stage' | 'dancefloor' | 'bar' | 'entrance' | 'dj-booth' | 'photo-booth' | 'buffet';
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

// ── Shape Config ─────────────────────────────────────────────────────────────

const SHAPE_CONFIG: Record<TableShape, { icon: React.ElementType; label: string; defaultSeats: number }> = {
  round:      { icon: Circle,              label: 'Round',     defaultSeats: 8 },
  rectangle:  { icon: RectangleHorizontal, label: 'Rectangle', defaultSeats: 10 },
  cocktail:   { icon: Circle,              label: 'Cocktail',  defaultSeats: 4 },
};

const ELEMENT_COLORS: Record<FloorElement['type'], { bg: string; border: string; text: string }> = {
  stage:        { bg: 'bg-rose-500/20',    border: 'border-rose-500/30',    text: 'text-rose-300' },
  dancefloor:   { bg: 'bg-purple-500/20',  border: 'border-purple-500/30',  text: 'text-purple-300' },
  bar:          { bg: 'bg-amber-500/20',   border: 'border-amber-500/30',   text: 'text-amber-300' },
  entrance:     { bg: 'bg-emerald-500/20', border: 'border-emerald-500/30', text: 'text-emerald-300' },
  'dj-booth':   { bg: 'bg-indigo-500/20',  border: 'border-indigo-500/30',  text: 'text-indigo-300' },
  'photo-booth':{ bg: 'bg-sky-500/20',     border: 'border-sky-500/30',     text: 'text-sky-300' },
  buffet:       { bg: 'bg-orange-500/20',  border: 'border-orange-500/30',  text: 'text-orange-300' },
};

// ── Mock Data ────────────────────────────────────────────────────────────────

const INITIAL_TABLES: TableItem[] = [
  { id: 't1', name: 'Table 1', shape: 'round',     seats: 8,  x: 20, y: 30, guests: ['James & Rachel Morris', 'Patricia Hammond', 'Robert & Carol Hughes', 'Eleanor Watts'], rotation: 0 },
  { id: 't2', name: 'Table 2', shape: 'round',     seats: 8,  x: 40, y: 30, guests: ['Dr. Kevin Park & Amy Park', 'Natalie Torres', 'Sandra Collins'], rotation: 0 },
  { id: 't3', name: 'Table 3', shape: 'round',     seats: 8,  x: 60, y: 30, guests: ['Darius & Tina Webb', 'Marcus & Julia Reeves'], rotation: 0 },
  { id: 't4', name: 'Table 4', shape: 'round',     seats: 10, x: 20, y: 55, guests: ['Zoe Andersen', 'Guest 10', 'Guest 11'], rotation: 0 },
  { id: 't5', name: 'Table 5', shape: 'round',     seats: 10, x: 40, y: 55, guests: ['Guest 12', 'Guest 13', 'Guest 14', 'Guest 15'], rotation: 0 },
  { id: 't6', name: 'Head Table', shape: 'rectangle', seats: 6,  x: 40, y: 12, guests: ['Bride', 'Groom', 'Best Man', 'Maid of Honor'], rotation: 0 },
  { id: 't7', name: 'Cocktail 1', shape: 'cocktail', seats: 4,  x: 80, y: 25, guests: [], rotation: 0 },
  { id: 't8', name: 'Cocktail 2', shape: 'cocktail', seats: 4,  x: 80, y: 40, guests: [], rotation: 0 },
];

const INITIAL_ELEMENTS: FloorElement[] = [
  { id: 'el1', type: 'stage',       label: 'Main Stage',    x: 35, y: 2,  width: 30, height: 6 },
  { id: 'el2', type: 'dancefloor',  label: 'Dance Floor',   x: 55, y: 70, width: 25, height: 20 },
  { id: 'el3', type: 'bar',         label: 'Main Bar',      x: 5,  y: 70, width: 12, height: 18 },
  { id: 'el4', type: 'dj-booth',    label: 'DJ Booth',      x: 85, y: 70, width: 10, height: 10 },
  { id: 'el5', type: 'entrance',    label: 'Entrance',      x: 45, y: 92, width: 10, height: 5 },
  { id: 'el6', type: 'photo-booth', label: 'Photo Booth',   x: 85, y: 55, width: 10, height: 10 },
];

// ── Main Page ────────────────────────────────────────────────────────────────

export default function FloorPlanPage() {
  const { addToast } = useAppStore();
  const [tables, setTables]         = useState<TableItem[]>(INITIAL_TABLES);
  const [elements]                  = useState<FloorElement[]>(INITIAL_ELEMENTS);
  const [selected, setSelected]     = useState<string | null>(null);
  const [dragging, setDragging]     = useState<string | null>(null);
  const [zoom, setZoom]             = useState(100);
  const [activePanel, setActivePanel] = useState<'detail' | 'assign'>('detail');
  const floorRef                    = useRef<HTMLDivElement>(null);

  // Drag-vs-click disambiguation
  const dragOrigin   = useRef<{ x: number; y: number } | null>(null);
  const didDrag      = useRef(false);
  const DRAG_THRESHOLD = 5; // px

  const totalSeats   = tables.reduce((s, t) => s + t.seats, 0);
  const seatedGuests = tables.reduce((s, t) => s + t.guests.length, 0);
  const unseated     = 127 - seatedGuests;

  const selectedTable = tables.find(t => t.id === selected);

  // ── Pointer handlers with drag threshold ────────────────────────────────
  const handleMouseDown = (id: string) => (e: React.MouseEvent) => {
    e.stopPropagation();
    dragOrigin.current = { x: e.clientX, y: e.clientY };
    didDrag.current = false;
    setDragging(id);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging || !floorRef.current || !dragOrigin.current) return;
    const dx = Math.abs(e.clientX - dragOrigin.current.x);
    const dy = Math.abs(e.clientY - dragOrigin.current.y);
    if (!didDrag.current && dx < DRAG_THRESHOLD && dy < DRAG_THRESHOLD) return;
    didDrag.current = true;
    const rect = floorRef.current.getBoundingClientRect();
    const x = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
    setTables(prev => prev.map(t => t.id === dragging ? { ...t, x, y } : t));
  };

  const handleMouseUp = (id?: string) => () => {
    if (!didDrag.current && id) {
      // It was a click — select the table and open detail panel
      setSelected(id);
    }
    setDragging(null);
    dragOrigin.current = null;
  };

  const handleCanvasClick = () => {
    if (!didDrag.current) setSelected(null);
    didDrag.current = false;
  };

  const addTable = (shape: TableShape) => {
    const config = SHAPE_CONFIG[shape];
    const newTable: TableItem = {
      id: `t_${crypto.randomUUID().slice(0, 8)}`,
      name: `Table ${tables.length + 1}`,
      shape,
      seats: config.defaultSeats,
      x: 50,
      y: 50,
      guests: [],
      rotation: 0,
    };
    setTables(prev => [...prev, newTable]);
    setSelected(newTable.id);
    addToast(`${config.label} table added.`, 'success');
  };

  const removeTable = (id: string) => {
    setTables(prev => prev.filter(t => t.id !== id));
    if (selected === id) setSelected(null);
    addToast('Table removed.', 'info');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <LayoutGrid className="w-8 h-8 text-purple-400" />
            Floor Plan & Seating
          </h1>
          <p className="text-zinc-400 mt-1">Smith-Johnson Wedding · The Grand Estate</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => addToast('Floor plan saved.', 'success')}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-sm font-bold transition-all">
            <Save className="w-4 h-4" /> Save
          </button>
          <button onClick={() => addToast('PDF export opened.', 'info')}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-sm font-bold transition-all">
            <Download className="w-4 h-4" /> Export
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Tables',   value: tables.length, color: 'text-indigo-400' },
          { label: 'Seats',    value: totalSeats,     color: 'text-purple-400' },
          { label: 'Seated',   value: seatedGuests,   color: 'text-emerald-400' },
          { label: 'Unseated', value: unseated,        color: unseated > 0 ? 'text-amber-400' : 'text-emerald-400' },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="p-4 rounded-2xl border border-white/10 bg-white/5 text-center">
            <p className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">{kpi.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Floor Plan Canvas */}
        <div className="lg:col-span-3 space-y-3">
          {/* Toolbar */}
          <div className="flex items-center justify-between p-3 bg-white/5 border border-white/10 rounded-xl">
            <div className="flex gap-1">
              {(Object.keys(SHAPE_CONFIG) as TableShape[]).map(shape => {
                const sc = SHAPE_CONFIG[shape];
                return (
                  <button key={shape} onClick={() => addTable(shape)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-lg text-[10px] font-bold transition-all">
                    <Plus className="w-3 h-3" /> {sc.label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setZoom(z => Math.max(60, z - 10))} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-zinc-400">
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-[10px] font-bold text-zinc-500 w-10 text-center">{zoom}%</span>
              <button onClick={() => setZoom(z => Math.min(150, z + 10))} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-zinc-400">
                <ZoomIn className="w-4 h-4" />
              </button>
              <button onClick={() => setZoom(100)} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-zinc-400">
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Canvas */}
          <div
            ref={floorRef}
            onMouseMove={handleMouseMove}
            onMouseUp={() => { setDragging(null); dragOrigin.current = null; }}
            onMouseLeave={() => { setDragging(null); dragOrigin.current = null; }}
            onClick={handleCanvasClick}
            className={`relative bg-[#0c0c0c] border border-white/10 rounded-2xl overflow-hidden ${dragging ? 'cursor-grabbing' : 'cursor-crosshair'}`}
            style={{ height: '500px', transform: `scale(${zoom / 100})`, transformOrigin: 'top left' }}
          >
            {/* Grid */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="grid" width="10%" height="10%" patternUnits="objectBoundingBox">
                  <path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>

            {/* Floor Elements (static) */}
            {elements.map(el => {
              const ec = ELEMENT_COLORS[el.type];
              return (
                <div key={el.id}
                  className={`absolute rounded-lg border-2 border-dashed flex items-center justify-center ${ec.bg} ${ec.border}`}
                  style={{ left: `${el.x}%`, top: `${el.y}%`, width: `${el.width}%`, height: `${el.height}%` }}>
                  <span className={`text-[9px] font-black uppercase tracking-widest ${ec.text}`}>{el.label}</span>
                </div>
              );
            })}

            {/* Tables (drag + click) */}
            {tables.map(table => {
              const isSelected = selected === table.id;
              const isFull = table.guests.length >= table.seats;
              const sizeClass = table.shape === 'cocktail' ? 'w-12 h-12' : table.shape === 'rectangle' ? 'w-20 h-10' : 'w-14 h-14';
              const shapeClass = table.shape === 'rectangle' ? 'rounded-lg' : 'rounded-full';

              return (
                <div key={table.id}
                  onMouseDown={handleMouseDown(table.id)}
                  onMouseUp={handleMouseUp(table.id)}
                  className={`absolute flex flex-col items-center select-none transition-shadow ${
                    isSelected ? 'z-20' : 'z-10'
                  } ${dragging === table.id ? 'cursor-grabbing' : 'cursor-grab'}`}
                  style={{ left: `${table.x}%`, top: `${table.y}%`, transform: 'translate(-50%, -50%)' }}>
                  <div className={`${sizeClass} ${shapeClass} border-2 flex items-center justify-center transition-all ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-500/20 shadow-lg shadow-indigo-500/30 scale-110'
                      : isFull
                        ? 'border-emerald-500/30 bg-emerald-500/10 hover:scale-105'
                        : 'border-white/20 bg-white/5 hover:border-white/30 hover:scale-105'
                  }`}>
                    <span className="text-[9px] font-black text-white leading-tight text-center">
                      {table.guests.length}/{table.seats}
                    </span>
                  </div>
                  <span className={`text-[8px] font-bold mt-1 whitespace-nowrap transition-colors ${isSelected ? 'text-indigo-300' : 'text-zinc-600'}`}>
                    {table.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar — Table Detail */}
        <div className="space-y-4">
          {selectedTable ? (
            <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
              className="p-5 border border-indigo-500/20 rounded-2xl bg-indigo-500/5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">{selectedTable.name}</h3>
                <button onClick={() => removeTable(selectedTable.id)}
                  className="p-1.5 text-zinc-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex gap-3 text-[10px]">
                <span className="text-zinc-500">{SHAPE_CONFIG[selectedTable.shape].label}</span>
                <span className="text-zinc-700">·</span>
                <span className={selectedTable.guests.length >= selectedTable.seats ? 'text-emerald-400 font-bold' : 'text-zinc-400'}>
                  {selectedTable.guests.length}/{selectedTable.seats} seats
                </span>
              </div>
              {/* Seated guests */}
              <div className="space-y-1.5">
                <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">Seated Guests</p>
                {selectedTable.guests.length > 0 ? (
                  selectedTable.guests.map((g, i) => (
                    <div key={i} className="flex items-center justify-between p-2 bg-black/30 rounded-lg border border-white/5">
                      <span className="text-xs text-zinc-300">{g}</span>
                      <Users className="w-3 h-3 text-zinc-600" />
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-zinc-600 italic">No guests assigned yet.</p>
                )}
                {selectedTable.guests.length < selectedTable.seats && (
                  <button onClick={() => addToast('Guest assignment opened.', 'info')}
                    className="w-full flex items-center justify-center gap-1.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] font-bold text-zinc-400 transition-all">
                    <Plus className="w-3 h-3" /> Assign Guest
                  </button>
                )}
              </div>
            </motion.div>
          ) : (
            <div className="p-5 border border-white/10 rounded-2xl bg-white/5 text-center space-y-2">
              <Move className="w-6 h-6 text-zinc-700 mx-auto" />
              <p className="text-xs text-zinc-600">Click a table to view details.<br />Drag to reposition.</p>
            </div>
          )}

          {/* iQue */}
          <div className="flex items-start gap-2 p-4 bg-black/20 border border-white/5 rounded-2xl">
            <LogoIcon className="w-3.5 h-3.5 text-purple-400 mt-0.5 shrink-0" />
            <p className="text-[11px] text-zinc-500">
              <span className="text-purple-400 font-bold">iQue:</span>{' '}
              {unseated > 0
                ? `${unseated} guests still need seating assignments. Auto-assign groups to minimize table splits?`
                : 'All guests are seated! The floor plan is ready for export.'}
            </p>
          </div>

          {/* Legend */}
          <div className="p-4 border border-white/10 rounded-2xl bg-white/5 space-y-2">
            <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mb-2">Legend</p>
            {(Object.entries(ELEMENT_COLORS) as [FloorElement['type'], typeof ELEMENT_COLORS[FloorElement['type']]][]).map(([type, ec]) => (
              <div key={type} className="flex items-center gap-2 text-[10px]">
                <div className={`w-3 h-3 rounded ${ec.bg} border ${ec.border}`} />
                <span className="text-zinc-400 capitalize">{type.replace('-', ' ')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
