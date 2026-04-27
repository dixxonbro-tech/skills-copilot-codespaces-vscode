'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Undo2, Redo2, Trash2, Download, Share2, Upload,
  Link as LinkIcon, Image as ImageIcon, Type, Palette,
  StickyNote, X, Check, Sparkles, Eye, EyeOff, Globe,
  Lock, Grid3X3, ZoomIn, ZoomOut, RotateCcw, Heart, Star
} from 'lucide-react';

// ── Types ────────────────────────────────────────────────────────────────────

export type BoardItemType = 'image' | 'note' | 'swatch' | 'tag' | 'heading';

export interface BoardItem {
  id: string;
  type: BoardItemType;
  x: number; y: number;
  w: number; h: number;
  content: string;        // text or image URL
  color?: string;
  emoji?: string;
  rotation?: number;
  pinned?: boolean;
  zIndex: number;
}

type HistoryState = BoardItem[];

interface MoodBoardProps {
  boardId: string;
  boardName: string;
  isShowcase?: boolean;        // showcase = read-only for client share view
  initialItems?: BoardItem[];
  onItemsChange?: (items: BoardItem[]) => void;
}

// ── Palette defaults ──────────────────────────────────────────────────────────

const SWATCHES = ['#f9a8d4','#fcd34d','#6ee7b7','#93c5fd','#c4b5fd','#fb923c','#f87171','#e879f9','#f8fafc','#1e293b'];
const TEMPLATES: BoardItem[] = [
  { id: 't1', type: 'heading', x: 60, y: 40, w: 320, h: 60, content: '✨ Our Vision Board', color: '#e879f9', zIndex: 1 },
  { id: 't2', type: 'swatch', x: 60, y: 130, w: 100, h: 100, content: 'Dusty Rose', color: '#f9a8d4', zIndex: 2 },
  { id: 't3', type: 'swatch', x: 175, y: 130, w: 100, h: 100, content: 'Sage', color: '#6ee7b7', zIndex: 3 },
  { id: 't4', type: 'swatch', x: 290, y: 130, w: 100, h: 100, content: 'Ivory', color: '#fef9c3', zIndex: 4 },
  { id: 't5', type: 'note', x: 420, y: 40, w: 200, h: 140, content: '🌸 Romantic garden aesthetic\n🕯️ Candlelight & lush florals\n💐 Wildflower bouquets', color: '#fcd34d', zIndex: 5 },
  { id: 't6', type: 'tag', x: 60, y: 260, w: 130, h: 40, content: '#GardenRomantic', color: '#c4b5fd', zIndex: 6 },
  { id: 't7', type: 'tag', x: 200, y: 260, w: 110, h: 40, content: '#RusticElegance', color: '#93c5fd', zIndex: 7 },
  { id: 't8', type: 'image', x: 60, y: 320, w: 220, h: 160, content: '', emoji: '🌸', color: 'from-pink-400/30 to-rose-300/20', zIndex: 8 },
  { id: 't9', type: 'image', x: 295, y: 320, w: 220, h: 160, content: '', emoji: '🏡', color: 'from-amber-400/30 to-stone-300/20', zIndex: 9 },
];

// ── Drag hook ────────────────────────────────────────────────────────────────

function useDrag(onMove: (dx: number, dy: number) => void, onEnd: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
    e.stopPropagation();
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!start.current) return;
    onMove(e.clientX - start.current.x, e.clientY - start.current.y);
    start.current = { x: e.clientX, y: e.clientY };
  }, [onMove]);

  const onPointerUp = useCallback(() => {
    start.current = null;
    onEnd();
  }, [onEnd]);

  return { onPointerDown, onPointerMove, onPointerUp };
}

// ── Single Board Item ─────────────────────────────────────────────────────────

function Item({
  item, selected, readonly,
  onSelect, onMove, onMoveEnd, onDelete,
}: {
  item: BoardItem;
  selected: boolean;
  readonly: boolean;
  onSelect: (id: string) => void;
  onMove: (id: string, dx: number, dy: number) => void;
  onMoveEnd: () => void;
  onDelete: (id: string) => void;
}) {
  const drag = useDrag(
    (dx, dy) => !readonly && onMove(item.id, dx, dy),
    onMoveEnd
  );

  return (
    <div
      style={{
        position: 'absolute',
        left: item.x, top: item.y,
        width: item.w, height: item.h,
        zIndex: selected ? 1000 : item.zIndex,
        transform: item.rotation ? `rotate(${item.rotation}deg)` : undefined,
        cursor: readonly ? 'default' : 'grab',
        userSelect: 'none',
        touchAction: 'none',
      }}
      onClick={() => onSelect(item.id)}
      {...(readonly ? {} : drag)}
    >
      {/* Item body */}
      {item.type === 'heading' && (
        <div className="w-full h-full flex items-center">
          <span className="text-2xl font-black" style={{ color: item.color ?? '#fff' }}>{item.content}</span>
        </div>
      )}

      {item.type === 'swatch' && (
        <div className="w-full h-full rounded-2xl border-2 border-white/20 flex flex-col items-center justify-end pb-2 shadow-lg"
          style={{ backgroundColor: item.color }}>
          <span className="text-[10px] font-bold text-black/60 bg-white/50 px-2 py-0.5 rounded-full">{item.content}</span>
        </div>
      )}

      {item.type === 'tag' && (
        <div className="w-full h-full rounded-full flex items-center justify-center px-3 border border-white/20 shadow"
          style={{ backgroundColor: item.color + '33', borderColor: item.color }}>
          <span className="text-xs font-bold" style={{ color: item.color }}>{item.content}</span>
        </div>
      )}

      {item.type === 'note' && (
        <div className="w-full h-full rounded-xl p-3 shadow-lg border border-white/10 whitespace-pre-line text-xs font-medium leading-relaxed overflow-hidden"
          style={{ backgroundColor: item.color ?? '#fcd34d', color: '#1a1a1a' }}>
          {item.content}
        </div>
      )}

      {item.type === 'image' && (
        <div className={`w-full h-full rounded-2xl border border-white/15 flex flex-col items-center justify-center gap-2 shadow-lg overflow-hidden bg-gradient-to-br ${item.color ?? 'from-zinc-700 to-zinc-800'}`}>
          {item.content ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.content} alt="" className="w-full h-full object-cover" />
          ) : (
            <>
              <span className="text-4xl">{item.emoji ?? '🖼️'}</span>
              <span className="text-[10px] text-white/50 font-bold uppercase tracking-widest">Drop Image</span>
            </>
          )}
        </div>
      )}

      {/* Selection ring */}
      {selected && !readonly && (
        <div className="absolute inset-0 rounded-xl ring-2 ring-indigo-400 ring-offset-2 ring-offset-transparent pointer-events-none" />
      )}

      {/* Delete button */}
      {selected && !readonly && (
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
          className="absolute -top-3 -right-3 w-6 h-6 bg-red-500 hover:bg-red-400 rounded-full flex items-center justify-center shadow-lg z-50 transition-colors"
        >
          <X className="w-3 h-3 text-white" />
        </button>
      )}
    </div>
  );
}

// ── Import Modal ──────────────────────────────────────────────────────────────

type ImportTab = 'upload' | 'url' | 'pinterest';

function ImportModal({ onClose, onImport }: {
  onClose: () => void;
  onImport: (url: string, hint?: string) => void;
}) {
  const [tab, setTab] = useState<ImportTab>('upload');
  const [urlInput, setUrlInput] = useState('');

  const tabs: { id: ImportTab; label: string; icon: React.ElementType }[] = [
    { id: 'upload', label: 'Upload', icon: Upload },
    { id: 'url', label: 'Image URL', icon: LinkIcon },
    { id: 'pinterest', label: 'Pinterest', icon: Heart },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-white">Import Media</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 mb-5">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                tab === id ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'border-white/10 text-zinc-500 hover:text-zinc-300'
              }`}>
              <Icon className="w-3.5 h-3.5" />{label}
            </button>
          ))}
        </div>

        {tab === 'upload' && (
          <label className="flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-white/20 hover:border-indigo-500/50 rounded-2xl cursor-pointer transition-all group">
            <Upload className="w-8 h-8 text-zinc-500 group-hover:text-indigo-400 transition-colors" />
            <div className="text-center">
              <p className="text-sm font-bold text-white">Drop files here or click to browse</p>
              <p className="text-[11px] text-zinc-500 mt-1">JPG, PNG, HEIC, WebP — up to 20MB</p>
            </div>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = (ev) => onImport(ev.target?.result as string);
                reader.readAsDataURL(file);
                onClose();
              }
            }} />
          </label>
        )}

        {(tab === 'url' || tab === 'pinterest') && (
          <div className="space-y-3">
            <div className="p-3 bg-indigo-500/5 border border-indigo-500/20 rounded-xl">
              <p className="text-[11px] text-zinc-400">
                {tab === 'pinterest'
                  ? '📌 Paste a Pinterest pin URL or board URL to import the image.'
                  : '🔗 Paste any direct image URL (ending in .jpg, .png, .webp, etc.)'}
              </p>
            </div>
            <input
              autoFocus
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={tab === 'pinterest' ? 'https://pinterest.com/pin/...' : 'https://example.com/image.jpg'}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
            />
            <button
              onClick={() => { if (urlInput.trim()) { onImport(urlInput.trim(), tab); onClose(); } }}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all"
            >
              Add to Board
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ── Main MoodBoard ────────────────────────────────────────────────────────────

export default function MoodBoard({ boardName, isShowcase = false, initialItems, onItemsChange }: MoodBoardProps) {
  const [items, setItems] = useState<BoardItem[]>(initialItems ?? TEMPLATES);
  const [selected, setSelected] = useState<string | null>(null);
  const [past, setPast] = useState<HistoryState[]>([]);
  const [future, setFuture] = useState<HistoryState[]>([]);
  const [showImport, setShowImport] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLDivElement>(null);
  const maxZ = useRef(10);

  // Sync upward
  useEffect(() => { onItemsChange?.(items); }, [items]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (isShowcase) return;
      if (e.key === 'z' && (e.metaKey || e.ctrlKey) && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.key === 'y' && (e.metaKey || e.ctrlKey)) || (e.key === 'z' && e.shiftKey && (e.metaKey || e.ctrlKey))) { e.preventDefault(); redo(); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) { removeItem(selected); }
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selected, past, future, items]);

  // ── History helpers ────────────────────────────────────────────────────────
  const snapshot = (prev: BoardItem[]) => {
    setPast((p) => [...p.slice(-30), prev]);
    setFuture([]);
  };

  const undo = () => {
    if (!past.length) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [items, ...f]);
    setItems(prev);
  };

  const redo = () => {
    if (!future.length) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, items]);
    setItems(next);
  };

  // ── Item actions ───────────────────────────────────────────────────────────
  const addItem = (partial: Partial<BoardItem>) => {
    snapshot(items);
    const id = Date.now().toString();
    maxZ.current += 1;
    const item: BoardItem = {
      id, type: 'note', x: 100 + Math.random() * 200, y: 100 + Math.random() * 150,
      w: 200, h: 120, content: 'New note', color: '#fcd34d', zIndex: maxZ.current,
      ...partial,
    };
    setItems((prev) => [...prev, item]);
    setSelected(id);
  };

  const moveItem = (id: string, dx: number, dy: number) => {
    setItems((prev) => prev.map((it) => it.id === id ? { ...it, x: it.x + dx, y: it.y + dy } : it));
  };

  const commitMove = () => {
    // Snapshot after pointer-up so undo captures the moved state
    setPast((p) => [...p.slice(-30), items]);
    setFuture([]);
  };

  const removeItem = (id: string) => {
    snapshot(items);
    setItems((prev) => prev.filter((it) => it.id !== id));
    setSelected(null);
  };

  const bringForward = (id: string) => {
    maxZ.current += 1;
    setItems((prev) => prev.map((it) => it.id === id ? { ...it, zIndex: maxZ.current } : it));
  };

  const importMedia = (url: string) => {
    addItem({ type: 'image', content: url, w: 240, h: 180, color: 'from-zinc-700 to-zinc-800' });
  };

  // ── Canvas click deselect ──────────────────────────────────────────────────
  const onCanvasClick = () => setSelected(null);

  // ── Toolbar actions ────────────────────────────────────────────────────────
  const toolbar = [
    { label: 'Image', icon: ImageIcon, action: () => setShowImport(true), color: 'text-indigo-400' },
    { label: 'Note', icon: StickyNote, action: () => addItem({ type: 'note', w: 200, h: 120, content: 'Add your thoughts...', color: '#fcd34d' }), color: 'text-yellow-400' },
    { label: 'Swatch', icon: Palette, action: () => addItem({ type: 'swatch', w: 100, h: 100, content: 'Color', color: SWATCHES[Math.floor(Math.random() * SWATCHES.length)] }), color: 'text-pink-400' },
    { label: 'Text', icon: Type, action: () => addItem({ type: 'heading', w: 280, h: 56, content: 'Your Heading', color: '#f9a8d4' }), color: 'text-purple-400' },
    { label: 'Tag', icon: Star, action: () => addItem({ type: 'tag', w: 140, h: 40, content: '#YourStyle', color: '#93c5fd' }), color: 'text-blue-400' },
  ];

  return (
    <div className="flex flex-col h-full select-none">
      {/* Toolbar */}
      {!isShowcase && (
        <div className="flex items-center gap-2 px-4 py-3 bg-zinc-900/80 border-b border-white/10 backdrop-blur-sm flex-wrap">
          {/* Add items */}
          <div className="flex items-center gap-1.5">
            {toolbar.map(({ label, icon: Icon, action, color }) => (
              <button key={label} onClick={action}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[11px] font-bold text-zinc-300 transition-all group">
                <Icon className={`w-3.5 h-3.5 ${color}`} />{label}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-white/10 mx-1" />

          {/* History */}
          <button onClick={undo} disabled={!past.length}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 disabled:opacity-30 transition-all" title="Undo (⌘Z)">
            <Undo2 className="w-4 h-4" />
          </button>
          <button onClick={redo} disabled={!future.length}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 disabled:opacity-30 transition-all" title="Redo (⌘⇧Z)">
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-white/10 mx-1" />

          {/* View */}
          <button onClick={() => setShowGrid((v) => !v)}
            className={`p-1.5 hover:bg-white/10 rounded-lg transition-all ${showGrid ? 'text-indigo-400' : 'text-zinc-600'}`} title="Toggle grid">
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button onClick={() => setZoom((z) => Math.min(z + 0.1, 2))}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 transition-all">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button onClick={() => setZoom((z) => Math.max(z - 0.1, 0.4))}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 transition-all">
            <ZoomOut className="w-4 h-4" />
          </button>
          <button onClick={() => setZoom(1)}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 transition-all" title="Reset zoom">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div className="flex-1" />

          {/* Board name */}
          <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest">{boardName}</span>

          {/* Share */}
          <button className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[11px] font-bold transition-all shadow-lg shadow-indigo-500/20">
            <Share2 className="w-3.5 h-3.5" /> Share
          </button>
        </div>
      )}

      {/* Canvas */}
      <div className="flex-1 overflow-auto bg-[#0d0d10] relative">
        <div
          ref={canvasRef}
          onClick={onCanvasClick}
          style={{
            position: 'relative',
            width: 1400, height: 900,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            backgroundImage: showGrid
              ? 'radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)'
              : undefined,
            backgroundSize: showGrid ? '32px 32px' : undefined,
          }}
        >
          {/* Subtle board border */}
          <div className="absolute inset-2 rounded-3xl border border-white/5 pointer-events-none" />

          {items.map((item) => (
            <Item
              key={item.id}
              item={item}
              selected={selected === item.id}
              readonly={isShowcase}
              onSelect={(id) => { setSelected(id); bringForward(id); }}
              onMove={moveItem}
              onMoveEnd={commitMove}
              onDelete={removeItem}
            />
          ))}

          {/* Empty state */}
          {items.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 pointer-events-none">
              <div className="text-6xl opacity-20">✨</div>
              <p className="text-zinc-600 text-sm font-bold">Your mood board is empty — add something!</p>
            </div>
          )}
        </div>
      </div>

      {/* Import modal */}
      <AnimatePresence>
        {showImport && (
          <ImportModal onClose={() => setShowImport(false)} onImport={importMedia} />
        )}
      </AnimatePresence>
    </div>
  );
}
