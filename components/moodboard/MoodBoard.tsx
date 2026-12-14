'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Undo2, Redo2, Trash2, Share2, Upload, Link as LinkIcon, Image as ImageIcon, Type, Palette, StickyNote, X, Check, Globe, Copy, Lock, Grid3X3, ZoomIn, ZoomOut, RotateCcw, Heart, Star, Group, Ungroup, CheckSquare, Square, ArrowRight } from 'lucide-react';

// ── Types ────────────────────────────────────────────────────────────────────

export type BoardItemType = 'image' | 'note' | 'swatch' | 'tag' | 'heading';

export interface BoardItem {
  id: string;
  type: BoardItemType;
  x: number; y: number;
  w: number; h: number;
  content: string;
  color?: string;
  emoji?: string;
  rotation?: number;
  pinned?: boolean;
  groupId?: string;
  zIndex: number;
}

type HistoryState = BoardItem[];

export interface MoodBoardProps {
  boardId: string;
  boardName: string;
  isShowcase?: boolean;
  isReadonly?: boolean;
  initialItems?: BoardItem[];
  onItemsChange?: (items: BoardItem[]) => void;
  onCopyToShowcase?: (items: BoardItem[]) => void;
  showCopyButton?: boolean;
  publishStatus?: 'draft' | 'published';
  onPublish?: () => void;
  onSetHeroOverride?: (url: string | null) => void;
  heroOverrideUrl?: string | null;
}

// ── Swatches ──────────────────────────────────────────────────────────────────

const SWATCHES = ['#f9a8d4','#fcd34d','#6ee7b7','#93c5fd','#c4b5fd','#fb923c','#f87171','#e879f9','#f8fafc','#1e293b'];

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
  const onPointerUp = useCallback(() => { start.current = null; onEnd(); }, [onEnd]);
  return { onPointerDown, onPointerMove, onPointerUp };
}

// ── Board Item Component ──────────────────────────────────────────────────────

function Item({ item, selected, readonly, multiSelected, onSelect, onMove, onMoveEnd, onDelete, onToggleMulti, onResize }: {
  item: BoardItem; selected: boolean; readonly: boolean; multiSelected: boolean;
  onSelect: (id: string) => void; onMove: (id: string, dx: number, dy: number) => void;
  onMoveEnd: () => void; onDelete: (id: string) => void; onToggleMulti: (id: string) => void;
  onResize: (id: string, dw: number, dh: number) => void;
}) {
  const drag = useDrag((dx, dy) => !readonly && onMove(item.id, dx, dy), onMoveEnd);
  const resizeDrag = useDrag((dx, dy) => !readonly && onResize(item.id, dx, dy), onMoveEnd);
  return (
    <div
      style={{ position: 'absolute', left: item.x, top: item.y, width: item.w, height: item.h,
        zIndex: selected ? 1000 : item.zIndex, transform: item.rotation ? `rotate(${item.rotation}deg)` : undefined,
        cursor: readonly ? 'default' : 'grab', userSelect: 'none', touchAction: 'none' }}
      onClick={(e) => { e.shiftKey ? onToggleMulti(item.id) : onSelect(item.id); }}
      {...(readonly ? {} : drag)}
    >
      {item.type === 'heading' && (
        <div className="w-full h-full flex items-center">
          <span className="text-2xl font-black" style={{ color: item.color ?? '#fff' }}>{item.content}</span>
        </div>
      )}
      {item.type === 'swatch' && (
        <div className="w-full h-full rounded-2xl border-2 border-white/20 flex flex-col items-center justify-end pb-2 shadow-lg" style={{ backgroundColor: item.color }}>
          <span className="text-[10px] font-bold text-black/60 bg-white/50 px-2 py-0.5 rounded-full">{item.content}</span>
        </div>
      )}
      {item.type === 'tag' && (
        <div className="w-full h-full rounded-full flex items-center justify-center px-3 border border-white/20 shadow"
          style={{ backgroundColor: (item.color ?? '#93c5fd') + '33', borderColor: item.color }}>
          <span className="text-xs font-bold" style={{ color: item.color }}>{item.content}</span>
        </div>
      )}
      {item.type === 'note' && (
        <div className="w-full h-full rounded-xl p-3 shadow-lg border border-white/10 whitespace-pre-line text-xs font-medium leading-relaxed overflow-hidden"
          style={{ backgroundColor: item.color ?? '#fcd34d', color: '#1a1a1a' }}>{item.content}</div>
      )}
      {item.type === 'image' && (
        <div className={`w-full h-full rounded-2xl border border-white/15 flex flex-col items-center justify-center gap-2 shadow-lg overflow-hidden bg-gradient-to-br ${item.color ?? 'from-zinc-700 to-zinc-800'}`}>
          {item.content ? <img src={item.content} alt="" className="w-full h-full object-cover" /> : (
            <><span className="text-4xl">{item.emoji ?? '🖼️'}</span><span className="text-[10px] text-white/50 font-bold uppercase tracking-widest">Drop Image</span></>
          )}
        </div>
      )}
      {/* Group indicator */}
      {item.groupId && (
        <div className="absolute -top-2 -left-2 w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center">
          <Group className="w-2.5 h-2.5 text-white" />
        </div>
      )}
      {(selected || multiSelected) && !readonly && (
        <div className={`absolute inset-0 rounded-xl ring-2 ${multiSelected ? 'ring-purple-400' : 'ring-indigo-400'} ring-offset-2 ring-offset-transparent pointer-events-none`} />
      )}
      {selected && !readonly && (
        <>
          <button onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
            className="absolute -top-3 -right-3 w-6 h-6 bg-red-500 hover:bg-red-400 rounded-full flex items-center justify-center shadow-lg z-50">
            <X className="w-3 h-3 text-white" />
          </button>
          {/* Resize handle */}
          <div
            {...resizeDrag}
            className="absolute -bottom-1.5 -right-1.5 w-4 h-4 bg-indigo-500 border-2 border-white rounded-sm cursor-se-resize z-50 hover:bg-indigo-400 transition-colors"
            style={{ touchAction: 'none' }}
          />
        </>
      )}
    </div>
  );
}

// ── Import Modal ──────────────────────────────────────────────────────────────

function ImportModal({ onClose, onImport }: { onClose: () => void; onImport: (url: string) => void }) {
  const [tab, setTab] = useState<'upload'|'url'|'pinterest'>('upload');
  const [urlInput, setUrlInput] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <motion.div initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0, scale:0.95 }}
        className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-white">Import Media</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex gap-1.5 mb-5">
          {([['upload','Upload',Upload],['url','Image URL',LinkIcon],['pinterest','Pinterest',Heart]] as const).map(([id,label,Icon]) => (
            <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${tab===id?'bg-indigo-500/20 border-indigo-500/30 text-indigo-300':'border-white/10 text-zinc-500'}`}>
              <Icon className="w-3.5 h-3.5" />{label}
            </button>
          ))}
        </div>
        {tab === 'upload' && (
          <label className="flex flex-col items-center gap-3 p-8 border-2 border-dashed border-white/20 hover:border-indigo-500/50 rounded-2xl cursor-pointer transition-all group">
            <Upload className="w-8 h-8 text-zinc-500 group-hover:text-indigo-400" />
            <p className="text-sm font-bold text-white">Drop files or click to browse</p>
            <p className="text-[11px] text-zinc-500">JPG, PNG, HEIC, WebP</p>
            <input type="file" accept="image/*" className="hidden" onChange={e => {
              const file = e.target.files?.[0]; if (!file) return;
              const reader = new FileReader();
              reader.onload = ev => { onImport(ev.target?.result as string); onClose(); };
              reader.readAsDataURL(file);
            }} />
          </label>
        )}
        {(tab === 'url' || tab === 'pinterest') && (
          <div className="space-y-3">
            <div className="p-3 bg-indigo-500/5 border border-indigo-500/20 rounded-xl">
              <p className="text-[11px] text-zinc-400">{tab === 'pinterest' ? '📌 Paste a Pinterest pin or board URL' : '🔗 Paste any direct image URL'}</p>
            </div>
            <input autoFocus type="url" value={urlInput} onChange={e => setUrlInput(e.target.value)}
              placeholder={tab === 'pinterest' ? 'https://pinterest.com/pin/...' : 'https://example.com/image.jpg'}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
            <button onClick={() => { if (urlInput.trim()) { onImport(urlInput.trim()); onClose(); } }}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all">Add to Board</button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ── Auto-save indicator ───────────────────────────────────────────────────────

function AutoSaveIndicator({ saving }: { saving: boolean }) {
  return (
    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/5">
      <div className={`w-1.5 h-1.5 rounded-full ${saving ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest">{saving ? 'Saving…' : 'Auto-saved'}</span>
    </div>
  );
}

// ── Main MoodBoard ────────────────────────────────────────────────────────────

// Canvas constraints — fixed landscape board
const CANVAS_W = 1200;
const CANVAS_H = 675;

function createBoardItem(partial: Partial<BoardItem>, zIndex: number): BoardItem {
  return {
    id: Date.now().toString(),
    type: 'note',
    x: 80 + Math.random() * 300,
    y: 80 + Math.random() * 200,
    w: 200,
    h: 120,
    content: 'New note',
    color: '#fcd34d',
    zIndex,
    ...partial,
  };
}

function pickRandomSwatch(): string {
  return SWATCHES[Math.floor(Math.random() * SWATCHES.length)];
}

export default function MoodBoard({ boardId, boardName, isShowcase, isReadonly, initialItems, onItemsChange, onCopyToShowcase, showCopyButton, publishStatus, onPublish, onSetHeroOverride, heroOverrideUrl }: MoodBoardProps) {
  const [items, setItems] = useState<BoardItem[]>(initialItems ?? []);
  const [selected, setSelected] = useState<string | null>(null);
  const [multiSelect, setMultiSelect] = useState<Set<string>>(new Set());
  const [past, setPast] = useState<HistoryState[]>([]);
  const [future, setFuture] = useState<HistoryState[]>([]);
  const [showImport, setShowImport] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [saving, setSaving] = useState(false);
  const maxZ = useRef(10);
  const saveTimer = useRef<NodeJS.Timeout | null>(null);

  // Auto-save on every change
  useEffect(() => {
    onItemsChange?.(items);
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setSaving(true);
    });
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => setSaving(false), 800);
    return () => {
      cancelled = true;
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [items, onItemsChange]);

  const snapshot = (prev: BoardItem[]) => { setPast(p => [...p.slice(-40), prev]); setFuture([]); };
  const undo = () => { if (!past.length) return; setFuture(f => [items, ...f]); setItems(past[past.length - 1]); setPast(p => p.slice(0, -1)); };
  const redo = () => { if (!future.length) return; setPast(p => [...p, items]); setItems(future[0]); setFuture(f => f.slice(1)); };
  const removeItem = (id: string) => { snapshot(items); setItems(prev => prev.filter(it => it.id !== id)); setSelected(null); };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (isReadonly) return;
      if (e.key === 'z' && (e.metaKey || e.ctrlKey) && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.key === 'y' && (e.metaKey || e.ctrlKey)) || (e.key === 'z' && e.shiftKey && (e.metaKey || e.ctrlKey))) { e.preventDefault(); redo(); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) removeItem(selected);
      if (e.key === 'Escape') { setSelected(null); setMultiSelect(new Set()); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const addItem = (partial: Partial<BoardItem>) => {
    snapshot(items);
    maxZ.current += 1;
    const item = createBoardItem(partial, maxZ.current);
    setItems(prev => [...prev, item]);
    setSelected(item.id);
  };

  // Clamp position within canvas bounds
  const clampPos = (x: number, y: number, w: number, h: number) => ({
    x: Math.max(0, Math.min(x, CANVAS_W - w)),
    y: Math.max(0, Math.min(y, CANVAS_H - h)),
  });

  const moveItem = (id: string, dx: number, dy: number) => {
    const target = items.find(i => i.id === id);
    if (target?.groupId) {
      setItems(prev => prev.map(it => {
        if (it.groupId !== target.groupId) return it;
        const c = clampPos(it.x + dx, it.y + dy, it.w, it.h);
        return { ...it, ...c };
      }));
    } else if (multiSelect.has(id)) {
      setItems(prev => prev.map(it => {
        if (!multiSelect.has(it.id)) return it;
        const c = clampPos(it.x + dx, it.y + dy, it.w, it.h);
        return { ...it, ...c };
      }));
    } else {
      setItems(prev => prev.map(it => {
        if (it.id !== id) return it;
        const c = clampPos(it.x + dx, it.y + dy, it.w, it.h);
        return { ...it, ...c };
      }));
    }
  };

  const resizeItem = (id: string, dw: number, dh: number) => {
    setItems(prev => prev.map(it => {
      if (it.id !== id) return it;
      const newW = Math.max(40, Math.min(it.w + dw, CANVAS_W - it.x));
      const newH = Math.max(30, Math.min(it.h + dh, CANVAS_H - it.y));
      return { ...it, w: newW, h: newH };
    }));
  };

  const commitMove = () => { setPast(p => [...p.slice(-40), items]); setFuture([]); };

  const toggleMulti = (id: string) => {
    setMultiSelect(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  };

  // Group selected items
  const groupSelected = () => {
    if (multiSelect.size < 2) return;
    const gid = 'g_' + Date.now();
    snapshot(items);
    setItems(prev => prev.map(it => multiSelect.has(it.id) ? { ...it, groupId: gid } : it));
    setMultiSelect(new Set());
  };

  const ungroupSelected = () => {
    if (!selected) return;
    const target = items.find(i => i.id === selected);
    if (!target?.groupId) return;
    snapshot(items);
    setItems(prev => prev.map(it => it.groupId === target.groupId ? { ...it, groupId: undefined } : it));
  };

  // Copy all/selected to showcase
  const copyToShowcase = (mode: 'all' | 'selected') => {
    const toCopy = mode === 'all' ? items : items.filter(i => multiSelect.has(i.id));
    if (toCopy.length === 0) return;
    const copied = toCopy.map(i => ({ ...i, id: 'sc_' + i.id }));
    onCopyToShowcase?.(copied);
  };

  const importMedia = (url: string) => addItem({ type: 'image', content: url, w: 240, h: 180, color: 'from-zinc-700 to-zinc-800' });

  const toolbarButtons = [
    { label: 'Image', icon: ImageIcon, color: 'text-indigo-400' },
    { label: 'Note', icon: StickyNote, color: 'text-yellow-400' },
    { label: 'Swatch', icon: Palette, color: 'text-pink-400' },
    { label: 'Text', icon: Type, color: 'text-purple-400' },
    { label: 'Tag', icon: Star, color: 'text-blue-400' },
  ];

  const handleToolbarClick = (label: string) => {
    switch (label) {
      case 'Image': setShowImport(true); break;
      case 'Note': addItem({ type: 'note', w: 200, h: 120, content: 'Add your thoughts...', color: '#fcd34d' }); break;
      case 'Swatch': addItem({ type: 'swatch', w: 100, h: 100, content: 'Color', color: pickRandomSwatch() }); break;
      case 'Text': addItem({ type: 'heading', w: 280, h: 56, content: 'Your Heading', color: '#f9a8d4' }); break;
      case 'Tag': addItem({ type: 'tag', w: 140, h: 40, content: '#YourStyle', color: '#93c5fd' }); break;
    }
  };

  return (
    <div className="flex flex-col h-full select-none">
      {/* Toolbar */}
      {!isReadonly && (
        <div className="flex items-center gap-2 px-4 py-3 bg-zinc-900/80 border-b border-white/10 backdrop-blur-sm flex-wrap">
          {toolbarButtons.map(({ label, icon: Icon, color }) => (
            <button key={label} onClick={() => handleToolbarClick(label)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[11px] font-bold text-zinc-300 transition-all">
              <Icon className={`w-3.5 h-3.5 ${color}`} />{label}
            </button>
          ))}
          <div className="h-5 w-px bg-white/10 mx-1" />
          <button onClick={undo} disabled={!past.length} className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 disabled:opacity-30" title="Undo"><Undo2 className="w-4 h-4" /></button>
          <button onClick={redo} disabled={!future.length} className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 disabled:opacity-30" title="Redo"><Redo2 className="w-4 h-4" /></button>
          <div className="h-5 w-px bg-white/10 mx-1" />

          {/* Multi-select actions */}
          {multiSelect.size >= 2 && (
            <button onClick={groupSelected} className="flex items-center gap-1.5 px-2.5 py-1.5 bg-purple-500/20 border border-purple-500/30 rounded-xl text-[11px] font-bold text-purple-300">
              <Group className="w-3.5 h-3.5" /> Group ({multiSelect.size})
            </button>
          )}
          {selected && items.find(i => i.id === selected)?.groupId && (
            <button onClick={ungroupSelected} className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 border border-white/10 rounded-xl text-[11px] font-bold text-zinc-300">
              <Ungroup className="w-3.5 h-3.5" /> Ungroup
            </button>
          )}

          <div className="h-5 w-px bg-white/10 mx-1" />
          <button onClick={() => setShowGrid(v => !v)} className={`p-1.5 hover:bg-white/10 rounded-lg ${showGrid ? 'text-indigo-400' : 'text-zinc-600'}`}><Grid3X3 className="w-4 h-4" /></button>
          <button onClick={() => setZoom(z => Math.min(z + 0.1, 2))} className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400"><ZoomIn className="w-4 h-4" /></button>
          <button onClick={() => setZoom(z => Math.max(z - 0.1, 0.4))} className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400"><ZoomOut className="w-4 h-4" /></button>
          <button onClick={() => setZoom(1)} className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400"><RotateCcw className="w-3.5 h-3.5" /></button>

          <div className="flex-1" />
          <AutoSaveIndicator saving={saving} />

          {/* Copy to showcase */}
          {showCopyButton && items.length > 0 && (
            <div className="flex gap-1.5">
              {multiSelect.size > 0 && (
                <button onClick={() => copyToShowcase('selected')} className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-[11px] font-bold transition-all">
                  <Copy className="w-3.5 h-3.5" /> Copy Selected → Showcase
                </button>
              )}
              <button onClick={() => copyToShowcase('all')} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[11px] font-bold transition-all shadow-lg shadow-indigo-500/20">
                <ArrowRight className="w-3.5 h-3.5" /> Copy All → Showcase
              </button>
            </div>
          )}
        </div>
      )}

      {/* Draft/Publish Status Bar */}
      {publishStatus && !isReadonly && (
        <div className="flex items-center justify-between px-4 py-2 bg-zinc-900/60 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${publishStatus === 'draft' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'}`}>
              {publishStatus === 'draft' ? <Lock className="w-3 h-3" /> : <Check className="w-3 h-3" />}
              {publishStatus}
            </div>
            <span className="text-[10px] text-zinc-500">
              {publishStatus === 'draft' ? 'Only you can see this. Publish to set as your event portal hero.' : 'Live on your event portal as the hero section.'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {heroOverrideUrl ? (
              <button onClick={() => onSetHeroOverride?.(null)} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 text-zinc-400 hover:text-white rounded-lg text-[10px] font-bold transition-all">
                <X className="w-3 h-3" /> Remove Custom Hero
              </button>
            ) : (
              <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 text-zinc-400 hover:text-white rounded-lg text-[10px] font-bold transition-all cursor-pointer">
                <Upload className="w-3 h-3" /> Custom Hero Photo
                <input type="file" accept="image/*" className="hidden" onChange={e => {
                  const file = e.target.files?.[0]; if (!file) return;
                  const reader = new FileReader();
                  reader.onload = ev => onSetHeroOverride?.(ev.target?.result as string);
                  reader.readAsDataURL(file);
                }} />
              </label>
            )}
            {publishStatus === 'draft' && onPublish && (
              <button onClick={onPublish} className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold transition-all shadow-lg shadow-emerald-500/20">
                <Globe className="w-3 h-3" /> Publish to Portal
              </button>
            )}
          </div>
        </div>
      )}

      {/* Canvas — constrained landscape */}
      <div className="flex-1 overflow-auto bg-[#0d0d10] relative flex items-start justify-center p-6">
        <div
          onClick={() => { setSelected(null); setMultiSelect(new Set()); }}
          style={{
            position: 'relative',
            width: CANVAS_W,
            height: CANVAS_H,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            backgroundImage: showGrid ? 'radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)' : undefined,
            backgroundSize: showGrid ? '32px 32px' : undefined,
            flexShrink: 0,
          }}
          className="rounded-2xl border-2 border-dashed border-white/10 bg-[#0a0a12] shadow-2xl shadow-black/50"
        >
          {/* Canvas size label */}
          <div className="absolute -top-6 left-0 text-[9px] font-bold text-zinc-600 uppercase tracking-widest">
            {CANVAS_W} × {CANVAS_H} · Landscape Board
          </div>
          {items.map(item => (
            <Item key={item.id} item={item} selected={selected === item.id} multiSelected={multiSelect.has(item.id)}
              readonly={!!isReadonly} onSelect={id => { setSelected(id); maxZ.current++; setItems(p => p.map(i => i.id === id ? { ...i, zIndex: maxZ.current } : i)); }}
              onMove={moveItem} onMoveEnd={commitMove} onDelete={removeItem} onToggleMulti={toggleMulti} onResize={resizeItem} />
          ))}
          {items.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 pointer-events-none">
              <div className="text-6xl opacity-20">✨</div>
              <p className="text-zinc-600 text-sm font-bold">Your board is blank — start creating!</p>
              <p className="text-zinc-700 text-xs">Use the toolbar above to add images, notes, swatches & more</p>
            </div>
          )}
        </div>
      </div>
      <AnimatePresence>{showImport && <ImportModal onClose={() => setShowImport(false)} onImport={importMedia} />}</AnimatePresence>
    </div>
  );
}
