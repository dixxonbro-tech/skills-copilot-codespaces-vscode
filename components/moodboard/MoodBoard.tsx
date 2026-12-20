'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Undo2,
  Redo2,
  Trash2,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
  Type,
  Palette,
  StickyNote,
  X,
  Check,
  Globe,
  Copy,
  Lock,
  Unlock,
  Grid3X3,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Heart,
  Star,
  Group,
  Ungroup,
  ArrowRight,
  Sparkles,
  Layers,
  ArrowUp,
  ArrowDown,
  Magnet,
  SlidersHorizontal,
  Download,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

export type BoardItemType = 'image' | 'note' | 'swatch' | 'tag' | 'heading';
export type BoardFontFamily = 'sans' | 'serif' | 'mono' | 'script';
export type BoardFrameStyle = 'rounded' | 'polaroid' | 'arch' | 'circle' | 'glass';
export type CanvasThemeId = 'obsidian' | 'ivory' | 'linen' | 'blush' | 'sage' | 'custom';

export interface BoardItem {
  id: string;
  type: BoardItemType;
  x: number;
  y: number;
  w: number;
  h: number;
  content: string;
  color?: string;
  textColor?: string;
  fontFamily?: BoardFontFamily;
  fontSize?: number;
  frameStyle?: BoardFrameStyle;
  opacity?: number;
  emoji?: string;
  rotation?: number;
  pinned?: boolean;
  groupId?: string;
  caption?: string;
  zIndex: number;
}

export interface BoardSettings {
  canvasTheme?: CanvasThemeId;
  canvasBg?: string;
  snapToGrid?: boolean;
  showGrid?: boolean;
  presetName?: string;
}

type HistoryState = BoardItem[];

export interface MoodBoardProps {
  boardId: string;
  boardName: string;
  isShowcase?: boolean;
  isReadonly?: boolean;
  initialItems?: BoardItem[];
  initialSettings?: BoardSettings;
  onItemsChange?: (items: BoardItem[]) => void;
  onSettingsChange?: (settings: BoardSettings) => void;
  onCopyToShowcase?: (items: BoardItem[]) => void;
  showCopyButton?: boolean;
  publishStatus?: 'draft' | 'published';
  onPublish?: () => void;
  onSetHeroOverride?: (url: string | null) => void;
  heroOverrideUrl?: string | null;
}

// ── Designer Palettes & Canvas Themes ─────────────────────────────────────────

const SWATCHES = [
  '#f9a8d4',
  '#fcd34d',
  '#6ee7b7',
  '#93c5fd',
  '#c4b5fd',
  '#fb923c',
  '#f87171',
  '#e879f9',
  '#d4af37',
  '#e2d5c3',
  '#2f4f4f',
  '#7c2d12',
  '#f8fafc',
  '#18181b',
];

const CANVAS_THEMES: Record<
  Exclude<CanvasThemeId, 'custom'>,
  { label: string; bg: string; dotColor: string; textHint: string }
> = {
  obsidian: {
    label: 'Obsidian Dark',
    bg: '#0a0a12',
    dotColor: 'rgba(255,255,255,0.08)',
    textHint: '#a1a1aa',
  },
  ivory: {
    label: 'Warm Ivory',
    bg: '#f7f3eb',
    dotColor: 'rgba(24,24,27,0.09)',
    textHint: '#52525b',
  },
  linen: {
    label: 'Editorial Linen',
    bg: '#eae2d6',
    dotColor: 'rgba(24,24,27,0.1)',
    textHint: '#52525b',
  },
  blush: {
    label: 'Velvet Blush',
    bg: '#23131c',
    dotColor: 'rgba(249,168,212,0.12)',
    textHint: '#f9a8d4',
  },
  sage: {
    label: 'Botanical Sage',
    bg: '#101d19',
    dotColor: 'rgba(110,231,183,0.11)',
    textHint: '#6ee7b7',
  },
};

export interface MoodPreset {
  id: string;
  name: string;
  subtitle: string;
  canvasTheme: CanvasThemeId;
  accent: string;
  items: BoardItem[];
}

export const MOODBOARD_PRESETS: MoodPreset[] = [
  {
    id: 'garden-romantic',
    name: 'Garden Romantic',
    subtitle: 'Dusty rose, sage & warm candlelight',
    canvasTheme: 'obsidian',
    accent: '#f9a8d4',
    items: [
      { id: 'gr-1', type: 'heading', x: 52, y: 38, w: 460, h: 64, content: 'Garden Romantic', color: '#f9a8d4', fontFamily: 'serif', fontSize: 34, zIndex: 1 },
      { id: 'gr-2', type: 'swatch', x: 56, y: 120, w: 96, h: 96, content: 'Dusty Rose', color: '#f9a8d4', zIndex: 2 },
      { id: 'gr-3', type: 'swatch', x: 168, y: 120, w: 96, h: 96, content: 'Sage', color: '#6ee7b7', zIndex: 3 },
      { id: 'gr-4', type: 'swatch', x: 280, y: 120, w: 96, h: 96, content: 'Champagne', color: '#e2d5c3', zIndex: 4 },
      { id: 'gr-5', type: 'image', x: 56, y: 244, w: 260, h: 310, content: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=700&q=80', frameStyle: 'arch', caption: 'Ceremony Floral Arch', rotation: -2, zIndex: 5 },
      { id: 'gr-6', type: 'image', x: 356, y: 224, w: 270, h: 250, content: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=700&q=80', frameStyle: 'polaroid', caption: 'Peonies & Eucalyptus', rotation: 2, zIndex: 6 },
      { id: 'gr-7', type: 'note', x: 676, y: 80, w: 260, h: 150, content: 'Tablescape Direction\n• Long farm tables with sage gauze runners\n• Taper candles in brushed brass holders', color: '#fcd34d', fontFamily: 'sans', fontSize: 13, zIndex: 7 },
      { id: 'gr-8', type: 'tag', x: 676, y: 258, w: 170, h: 42, content: '#GardenRomantic', color: '#f9a8d4', zIndex: 8 },
      { id: 'gr-9', type: 'tag', x: 860, y: 258, w: 150, h: 42, content: '#Candlelight', color: '#fcd34d', zIndex: 9 },
    ],
  },
  {
    id: 'black-tie-gold',
    name: 'Black-Tie Champagne',
    subtitle: 'Architectural monochrome & gold accents',
    canvasTheme: 'obsidian',
    accent: '#d4af37',
    items: [
      { id: 'bt-1', type: 'heading', x: 56, y: 40, w: 500, h: 64, content: 'BLACK-TIE GALA', color: '#d4af37', fontFamily: 'serif', fontSize: 34, zIndex: 1 },
      { id: 'bt-2', type: 'swatch', x: 56, y: 120, w: 96, h: 96, content: 'Obsidian', color: '#18181b', zIndex: 2 },
      { id: 'bt-3', type: 'swatch', x: 168, y: 120, w: 96, h: 96, content: 'Gold Leaf', color: '#d4af37', zIndex: 3 },
      { id: 'bt-4', type: 'swatch', x: 280, y: 120, w: 96, h: 96, content: 'Ivory Silk', color: '#f8fafc', zIndex: 4 },
      { id: 'bt-5', type: 'image', x: 56, y: 244, w: 300, h: 260, content: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?w=700&q=80', frameStyle: 'glass', caption: 'Warm Ballroom Uplighting', zIndex: 5 },
      { id: 'bt-6', type: 'note', x: 400, y: 120, w: 280, h: 160, content: 'Production Vibe\n• String quartet arrival\n• Gold-rimmed charger plates\n• Monochrome espresso martini tower', color: '#e2d5c3', fontFamily: 'serif', fontSize: 13, zIndex: 6 },
      { id: 'bt-7', type: 'tag', x: 400, y: 310, w: 160, h: 42, content: '#BlackTieEvening', color: '#d4af37', zIndex: 7 },
    ],
  },
  {
    id: 'editorial-ivory',
    name: 'Editorial Ivory',
    subtitle: 'Minimalist gallery look on warm parchment',
    canvasTheme: 'ivory',
    accent: '#7c2d12',
    items: [
      { id: 'ei-1', type: 'heading', x: 56, y: 40, w: 460, h: 64, content: 'Modern Editorial', color: '#18181b', fontFamily: 'serif', fontSize: 34, zIndex: 1 },
      { id: 'ei-2', type: 'swatch', x: 56, y: 120, w: 96, h: 96, content: 'Terracotta', color: '#7c2d12', zIndex: 2 },
      { id: 'ei-3', type: 'swatch', x: 168, y: 120, w: 96, h: 96, content: 'Linen', color: '#e2d5c3', zIndex: 3 },
      { id: 'ei-4', type: 'image', x: 56, y: 244, w: 260, h: 270, content: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=700&q=80', frameStyle: 'polaroid', caption: 'Minimal Table Setting', rotation: -1, zIndex: 4 },
      { id: 'ei-5', type: 'note', x: 356, y: 244, w: 260, h: 140, content: 'Typography & Signage\nCrisp serif menus on deckled-edge cotton stock.', color: '#f8fafc', fontFamily: 'serif', fontSize: 13, zIndex: 5 },
    ],
  },
  {
    id: 'coastal-amalfi',
    name: 'Coastal Citrus',
    subtitle: 'Sunlit ocean blues, cream & lemon accents',
    canvasTheme: 'linen',
    accent: '#93c5fd',
    items: [
      { id: 'ca-1', type: 'heading', x: 56, y: 40, w: 460, h: 64, content: 'Coastal Terrace', color: '#1e293b', fontFamily: 'script', fontSize: 34, zIndex: 1 },
      { id: 'ca-2', type: 'swatch', x: 56, y: 120, w: 96, h: 96, content: 'Riviera', color: '#93c5fd', zIndex: 2 },
      { id: 'ca-3', type: 'swatch', x: 168, y: 120, w: 96, h: 96, content: 'Citron', color: '#fcd34d', zIndex: 3 },
      { id: 'ca-4', type: 'image', x: 56, y: 244, w: 260, h: 260, content: 'https://images.unsplash.com/photo-1478147427282-58a87a433a32?w=700&q=80', frameStyle: 'circle', caption: 'Outdoor Courtyard', zIndex: 4 },
      { id: 'ca-5', type: 'tag', x: 356, y: 140, w: 165, h: 42, content: '#AlFrescoDinner', color: '#1e293b', zIndex: 5 },
    ],
  },
];

// ── Font & Frame Helpers ──────────────────────────────────────────────────────

function fontClassFor(f?: BoardFontFamily): string {
  switch (f) {
    case 'serif':
      return 'font-serif tracking-tight';
    case 'mono':
      return 'font-mono tracking-tight';
    case 'script':
      return 'italic font-serif tracking-wide';
    default:
      return 'font-sans';
  }
}

// ── Drag hook ─────────────────────────────────────────────────────────────────

function useDrag(onMove: (dx: number, dy: number) => void, onEnd: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = useCallback((e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
    e.stopPropagation();
  }, []);
  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!start.current) return;
      onMove(e.clientX - start.current.x, e.clientY - start.current.y);
      start.current = { x: e.clientX, y: e.clientY };
    },
    [onMove]
  );
  const onPointerUp = useCallback(() => {
    if (!start.current) return;
    start.current = null;
    onEnd();
  }, [onEnd]);
  return { onPointerDown, onPointerMove, onPointerUp };
}

// ── Board Item Component ──────────────────────────────────────────────────────

function Item({
  item,
  selected,
  readonly,
  multiSelected,
  editing,
  onSelect,
  onDoubleClick,
  onCommitEdit,
  onMove,
  onMoveEnd,
  onDelete,
  onToggleMulti,
  onResize,
}: {
  item: BoardItem;
  selected: boolean;
  readonly: boolean;
  multiSelected: boolean;
  editing: boolean;
  onSelect: (id: string) => void;
  onDoubleClick: (id: string) => void;
  onCommitEdit: (id: string, val: string) => void;
  onMove: (id: string, dx: number, dy: number) => void;
  onMoveEnd: () => void;
  onDelete: (id: string) => void;
  onToggleMulti: (id: string) => void;
  onResize: (id: string, dw: number, dh: number) => void;
}) {
  const locked = Boolean(item.pinned);
  const drag = useDrag(
    (dx, dy) => !readonly && !locked && !editing && onMove(item.id, dx, dy),
    onMoveEnd
  );
  const resizeDrag = useDrag(
    (dx, dy) => !readonly && !locked && onResize(item.id, dx, dy),
    onMoveEnd
  );

  const fontCls = fontClassFor(item.fontFamily);
  const opacity = item.opacity ?? 1;

  return (
    <div
      style={{
        position: 'absolute',
        left: item.x,
        top: item.y,
        width: item.w,
        height: item.h,
        opacity,
        zIndex: selected ? 1000 : item.zIndex,
        transform: item.rotation ? `rotate(${item.rotation}deg)` : undefined,
        cursor: readonly ? 'default' : locked ? 'not-allowed' : editing ? 'text' : 'grab',
        userSelect: editing ? 'text' : 'none',
        touchAction: 'none',
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.shiftKey) onToggleMulti(item.id);
        else onSelect(item.id);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (!readonly && item.type !== 'image') onDoubleClick(item.id);
      }}
      {...(readonly || locked || editing ? {} : drag)}
    >
      {item.type === 'heading' && (
        <div className="w-full h-full flex items-center px-1">
          {editing ? (
            <input
              autoFocus
              defaultValue={item.content}
              onBlur={(e) => onCommitEdit(item.id, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onCommitEdit(item.id, e.currentTarget.value);
              }}
              className={`w-full bg-black/50 border border-indigo-400 rounded-lg px-2 py-1 font-black focus:outline-none ${fontCls}`}
              style={{ color: item.color ?? '#ffffff', fontSize: item.fontSize ?? 28 }}
            />
          ) : (
            <span
              className={`font-black leading-tight truncate ${fontCls}`}
              style={{ color: item.color ?? '#ffffff', fontSize: item.fontSize ?? 28 }}
            >
              {item.content}
            </span>
          )}
        </div>
      )}

      {item.type === 'swatch' && (
        <div
          className="w-full h-full rounded-2xl border-2 border-white/25 flex flex-col items-center justify-end pb-2 shadow-xl"
          style={{ backgroundColor: item.color }}
        >
          {editing ? (
            <input
              autoFocus
              defaultValue={item.content}
              onBlur={(e) => onCommitEdit(item.id, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onCommitEdit(item.id, e.currentTarget.value);
              }}
              className="w-[86%] text-center text-[10px] font-bold text-black bg-white/85 px-1.5 py-0.5 rounded-full focus:outline-none"
            />
          ) : (
            <span className="text-[10px] font-bold text-black/80 bg-white/75 backdrop-blur-sm px-2 py-0.5 rounded-full">
              {item.content}
            </span>
          )}
        </div>
      )}

      {item.type === 'tag' && (
        <div
          className="w-full h-full rounded-full flex items-center justify-center px-3 border shadow-md backdrop-blur-sm"
          style={{
            backgroundColor: (item.color ?? '#93c5fd') + '26',
            borderColor: item.color ?? '#93c5fd',
          }}
        >
          {editing ? (
            <input
              autoFocus
              defaultValue={item.content}
              onBlur={(e) => onCommitEdit(item.id, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onCommitEdit(item.id, e.currentTarget.value);
              }}
              className={`w-full text-center bg-transparent text-xs font-bold focus:outline-none ${fontCls}`}
              style={{ color: item.color ?? '#93c5fd' }}
            />
          ) : (
            <span
              className={`font-bold truncate ${fontCls}`}
              style={{ color: item.color ?? '#93c5fd', fontSize: item.fontSize ?? 13 }}
            >
              {item.content}
            </span>
          )}
        </div>
      )}

      {item.type === 'note' && (
        <div
          className={`w-full h-full rounded-xl p-3.5 shadow-xl border border-black/10 whitespace-pre-line leading-relaxed overflow-hidden ${fontCls}`}
          style={{
            backgroundColor: item.color ?? '#fcd34d',
            color: item.textColor ?? '#18181b',
            fontSize: item.fontSize ?? 13,
          }}
        >
          {editing ? (
            <textarea
              autoFocus
              defaultValue={item.content}
              onBlur={(e) => onCommitEdit(item.id, e.target.value)}
              className="w-full h-full bg-transparent resize-none focus:outline-none"
              style={{ color: item.textColor ?? '#18181b', fontSize: item.fontSize ?? 13 }}
            />
          ) : (
            item.content
          )}
        </div>
      )}

      {item.type === 'image' && (
        <div
          className={`w-full h-full shadow-xl overflow-hidden flex flex-col ${
            item.frameStyle === 'polaroid'
              ? 'bg-[#faf7f2] p-2.5 pb-7 rounded-lg border border-black/10'
              : item.frameStyle === 'arch'
              ? 'rounded-t-full rounded-b-2xl border-2 border-white/20 bg-zinc-900'
              : item.frameStyle === 'circle'
              ? 'rounded-full border-2 border-white/25 bg-zinc-900'
              : item.frameStyle === 'glass'
              ? 'rounded-2xl p-1.5 bg-white/10 backdrop-blur-md border border-white/25'
              : 'rounded-2xl border border-white/15 bg-zinc-900'
          }`}
        >
          {item.content ? (
            <img
              src={item.content}
              alt={item.caption || ''}
              className={`w-full flex-1 min-h-0 object-cover ${
                item.frameStyle === 'circle'
                  ? 'rounded-full'
                  : item.frameStyle === 'arch'
                  ? 'rounded-t-full rounded-b-xl'
                  : item.frameStyle === 'polaroid'
                  ? 'rounded-sm'
                  : 'rounded-xl'
              }`}
            />
          ) : (
            <div className="w-full flex-1 flex flex-col items-center justify-center gap-2 text-zinc-500">
              <span className="text-3xl">{item.emoji ?? '🖼️'}</span>
              <span className="text-[10px] font-bold uppercase tracking-widest">Drop Image</span>
            </div>
          )}
          {item.frameStyle === 'polaroid' && item.caption && (
            <p className="text-[11px] font-serif italic text-zinc-700 text-center pt-1.5 truncate">
              {item.caption}
            </p>
          )}
        </div>
      )}

      {/* Group or Lock badge */}
      {item.groupId && (
        <div className="absolute -top-2 -left-2 w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center shadow">
          <Group className="w-2.5 h-2.5 text-white" />
        </div>
      )}
      {locked && !readonly && (
        <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-black/70 border border-white/20 rounded text-[9px] text-amber-300 flex items-center gap-1">
          <Lock className="w-2.5 h-2.5" /> Locked
        </div>
      )}

      {(selected || multiSelected) && !readonly && (
        <div
          className={`absolute inset-0 rounded-xl ring-2 ${
            multiSelected ? 'ring-purple-400' : 'ring-indigo-400'
          } ring-offset-2 ring-offset-transparent pointer-events-none`}
        />
      )}

      {selected && !readonly && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item.id);
            }}
            className="absolute -top-3 -right-3 w-6 h-6 bg-red-500 hover:bg-red-400 rounded-full flex items-center justify-center shadow-lg z-50"
            title="Remove item"
          >
            <X className="w-3 h-3 text-white" />
          </button>
          {!locked && (
            <div
              {...resizeDrag}
              className="absolute -bottom-1.5 -right-1.5 w-4 h-4 bg-indigo-500 border-2 border-white rounded-sm cursor-se-resize z-50 hover:bg-indigo-400 transition-colors"
              style={{ touchAction: 'none' }}
              title="Drag to resize"
            />
          )}
        </>
      )}
    </div>
  );
}

// ── Import Modal ──────────────────────────────────────────────────────────────

function ImportModal({
  onClose,
  onImport,
}: {
  onClose: () => void;
  onImport: (url: string, frameStyle: BoardFrameStyle, caption: string) => void;
}) {
  const [tab, setTab] = useState<'upload' | 'url' | 'curated'>('upload');
  const [urlInput, setUrlInput] = useState('');
  const [caption, setCaption] = useState('');
  const [frameStyle, setFrameStyle] = useState<BoardFrameStyle>('rounded');

  const CURATED = [
    { label: 'Ceremony Arch', url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=700&q=80' },
    { label: 'Floral Centerpiece', url: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=700&q=80' },
    { label: 'Candlelit Tablescape', url: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=700&q=80' },
    { label: 'Evening Uplighting', url: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?w=700&q=80' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white">Add Inspiration Media</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-1.5">
          {(
            [
              ['upload', 'Upload', Upload],
              ['url', 'Image URL', LinkIcon],
              ['curated', 'Gallery', Heart],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                tab === id
                  ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                  : 'border-white/10 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Frame style + caption */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
              Frame Style
            </label>
            <select
              value={frameStyle}
              onChange={(e) => setFrameStyle(e.target.value as BoardFrameStyle)}
              className="w-full rounded-xl bg-black/50 border border-white/10 px-2.5 py-2 text-xs text-white focus:outline-none"
            >
              <option value="rounded">Clean Rounded</option>
              <option value="polaroid">Polaroid + Caption</option>
              <option value="arch">Editorial Arch</option>
              <option value="circle">Circle Frame</option>
              <option value="glass">Frosted Glass</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
              Caption (Optional)
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="e.g., Floral Arch"
              className="w-full rounded-xl bg-black/50 border border-white/10 px-2.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:outline-none"
            />
          </div>
        </div>

        {tab === 'upload' && (
          <label className="flex flex-col items-center gap-3 p-7 border-2 border-dashed border-white/20 hover:border-indigo-500/50 rounded-2xl cursor-pointer transition-all group">
            <Upload className="w-8 h-8 text-zinc-500 group-hover:text-indigo-400" />
            <p className="text-sm font-bold text-white">Drop files or click to browse</p>
            <p className="text-[11px] text-zinc-500">JPG, PNG, HEIC, WebP</p>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                  onImport(String(ev.target?.result ?? ''), frameStyle, caption);
                  onClose();
                };
                reader.readAsDataURL(file);
              }}
            />
          </label>
        )}

        {tab === 'url' && (
          <div className="space-y-3">
            <input
              autoFocus
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/photo.jpg"
              className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
            />
            <button
              type="button"
              onClick={() => {
                if (urlInput.trim()) {
                  onImport(urlInput.trim(), frameStyle, caption);
                  onClose();
                }
              }}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all"
            >
              Add Image to Board
            </button>
          </div>
        )}

        {tab === 'curated' && (
          <div className="grid grid-cols-2 gap-2.5">
            {CURATED.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => {
                  onImport(c.url, frameStyle, caption || c.label);
                  onClose();
                }}
                className="group relative rounded-xl overflow-hidden border border-white/10 hover:border-indigo-400 transition-all text-left"
              >
                <img src={c.url} alt={c.label} className="w-full h-24 object-cover group-hover:scale-105 transition-transform" />
                <div className="px-2 py-1.5 bg-black/75 text-[11px] font-semibold text-white truncate">
                  {c.label}
                </div>
              </button>
            ))}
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
      <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">
        {saving ? 'Saving…' : 'Saved'}
      </span>
    </div>
  );
}

// ── Main MoodBoard Studio ─────────────────────────────────────────────────────

const CANVAS_W = 1200;
const CANVAS_H = 675;

export default function MoodBoard({
  boardId,
  boardName,
  isReadonly,
  initialItems,
  initialSettings,
  onItemsChange,
  onSettingsChange,
  onCopyToShowcase,
  showCopyButton,
  publishStatus,
  onPublish,
  onSetHeroOverride,
  heroOverrideUrl,
}: MoodBoardProps) {
  const [items, setItems] = useState<BoardItem[]>(initialItems ?? []);
  const [settings, setSettings] = useState<BoardSettings>({
    canvasTheme: initialSettings?.canvasTheme ?? 'obsidian',
    canvasBg: initialSettings?.canvasBg,
    snapToGrid: initialSettings?.snapToGrid ?? true,
    showGrid: initialSettings?.showGrid ?? true,
    presetName: initialSettings?.presetName,
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [multiSelect, setMultiSelect] = useState<Set<string>>(new Set());
  const [past, setPast] = useState<HistoryState[]>([]);
  const [future, setFuture] = useState<HistoryState[]>([]);
  const [showImport, setShowImport] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [showInspector, setShowInspector] = useState(true);
  const [zoom, setZoom] = useState(0.85);
  const [saving, setSaving] = useState(false);
  const seqRef = useRef(100);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedItem = items.find((i) => i.id === selected) ?? null;
  const activeTheme =
    settings.canvasTheme && settings.canvasTheme !== 'custom'
      ? CANVAS_THEMES[settings.canvasTheme]
      : CANVAS_THEMES.obsidian;
  const resolvedCanvasBg =
    settings.canvasTheme === 'custom' && settings.canvasBg ? settings.canvasBg : activeTheme.bg;

  useEffect(() => {
    onItemsChange?.(items);
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setSaving(true);
    });
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => setSaving(false), 600);
    return () => {
      cancelled = true;
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [items, onItemsChange]);

  const updateSettings = useCallback(
    (patch: Partial<BoardSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        onSettingsChange?.(next);
        return next;
      });
    },
    [onSettingsChange]
  );

  const snapshot = useCallback((prev: BoardItem[]) => {
    setPast((p) => [...p.slice(-40), prev]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    if (!past.length) return;
    setFuture((f) => [items, ...f]);
    setItems(past[past.length - 1]);
    setPast((p) => p.slice(0, -1));
  }, [past, items]);

  const redo = useCallback(() => {
    if (!future.length) return;
    setPast((p) => [...p, items]);
    setItems(future[0]);
    setFuture((f) => f.slice(1));
  }, [future, items]);

  const removeItem = useCallback(
    (id: string) => {
      snapshot(items);
      setItems((prev) => prev.filter((it) => it.id !== id));
      setSelected(null);
      setEditingId(null);
    },
    [items, snapshot]
  );

  const duplicateSelected = useCallback(() => {
    if (!selectedItem) return;
    snapshot(items);
    seqRef.current += 1;
    const copy: BoardItem = {
      ...selectedItem,
      id: `item_${Date.now()}_${seqRef.current}`,
      x: Math.min(selectedItem.x + 24, CANVAS_W - selectedItem.w),
      y: Math.min(selectedItem.y + 24, CANVAS_H - selectedItem.h),
      zIndex: seqRef.current,
    };
    setItems((prev) => [...prev, copy]);
    setSelected(copy.id);
  }, [items, selectedItem, snapshot]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (isReadonly || editingId) return;
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') return;
      if (e.key === 'z' && (e.metaKey || e.ctrlKey) && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if ((e.key === 'y' && (e.metaKey || e.ctrlKey)) || (e.key === 'z' && e.shiftKey && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        redo();
      }
      if (e.key.toLowerCase() === 'd' && (e.metaKey || e.ctrlKey) && selected) {
        e.preventDefault();
        duplicateSelected();
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) removeItem(selected);
      if (e.key === 'Escape') {
        setSelected(null);
        setEditingId(null);
        setMultiSelect(new Set());
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isReadonly, editingId, selected, undo, redo, duplicateSelected, removeItem]);

  const addItem = useCallback((partial: Partial<BoardItem>) => {
    snapshot(items);
    seqRef.current += 1;
    const offset = (seqRef.current % 8) * 28;
    const item: BoardItem = {
      id: `item_${seqRef.current}`,
      type: 'note',
      x: 72 + offset,
      y: 72 + offset,
      w: 210,
      h: 120,
      content: 'Double-click to edit',
      color: '#fcd34d',
      zIndex: seqRef.current,
      ...partial,
    };
    setItems((prev) => [...prev, item]);
    setSelected(item.id);
  }, [items, snapshot]);

  const snapCoord = (v: number) => (settings.snapToGrid ? Math.round(v / 8) * 8 : v);

  const clampPos = (x: number, y: number, w: number, h: number) => ({
    x: Math.max(0, Math.min(x, CANVAS_W - w)),
    y: Math.max(0, Math.min(y, CANVAS_H - h)),
  });

  const moveItem = (id: string, dx: number, dy: number) => {
    const target = items.find((i) => i.id === id);
    if (target?.groupId) {
      setItems((prev) =>
        prev.map((it) => {
          if (it.groupId !== target.groupId) return it;
          const c = clampPos(it.x + dx, it.y + dy, it.w, it.h);
          return { ...it, ...c };
        })
      );
    } else if (multiSelect.has(id)) {
      setItems((prev) =>
        prev.map((it) => {
          if (!multiSelect.has(it.id)) return it;
          const c = clampPos(it.x + dx, it.y + dy, it.w, it.h);
          return { ...it, ...c };
        })
      );
    } else {
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== id) return it;
          const c = clampPos(it.x + dx, it.y + dy, it.w, it.h);
          return { ...it, ...c };
        })
      );
    }
  };

  const commitMove = () => {
    if (settings.snapToGrid) {
      setItems((prev) =>
        prev.map((it) => ({
          ...it,
          x: Math.max(0, Math.min(snapCoord(it.x), CANVAS_W - it.w)),
          y: Math.max(0, Math.min(snapCoord(it.y), CANVAS_H - it.h)),
        }))
      );
    }
    snapshot(items);
  };

  const resizeItem = (id: string, dw: number, dh: number) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const newW = Math.max(48, Math.min(it.w + dw, CANVAS_W - it.x));
        const newH = Math.max(32, Math.min(it.h + dh, CANVAS_H - it.y));
        return { ...it, w: newW, h: newH };
      })
    );
  };

  const patchSelectedItem = (patch: Partial<BoardItem>) => {
    if (!selected) return;
    setItems((prev) => prev.map((it) => (it.id === selected ? { ...it, ...patch } : it)));
  };

  const toggleMulti = (id: string) => {
    setMultiSelect((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const groupSelected = () => {
    if (multiSelect.size < 2) return;
    const gid = 'g_' + Date.now();
    snapshot(items);
    setItems((prev) => prev.map((it) => (multiSelect.has(it.id) ? { ...it, groupId: gid } : it)));
    setMultiSelect(new Set());
  };

  const ungroupSelected = () => {
    if (!selectedItem?.groupId) return;
    snapshot(items);
    setItems((prev) =>
      prev.map((it) => (it.groupId === selectedItem.groupId ? { ...it, groupId: undefined } : it))
    );
  };

  const applyPreset = (preset: MoodPreset) => {
    snapshot(items);
    setItems(preset.items.map((it, idx) => ({ ...it, id: `${preset.id}_${Date.now()}_${idx}` })));
    updateSettings({ canvasTheme: preset.canvasTheme, presetName: preset.name });
    setSelected(null);
    setShowPresets(false);
  };

  const exportBoardJson = () => {
    const payload = JSON.stringify({ boardId, boardName, settings, items }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${boardName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'moodboard'}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copyToShowcase = (mode: 'all' | 'selected') => {
    const toCopy = mode === 'all' ? items : items.filter((i) => multiSelect.has(i.id));
    if (toCopy.length === 0) return;
    const copied = toCopy.map((i) => ({ ...i, id: 'sc_' + i.id }));
    onCopyToShowcase?.(copied);
  };

  const importMedia = (url: string, frameStyle: BoardFrameStyle, caption: string) =>
    addItem({
      type: 'image',
      content: url,
      frameStyle,
      caption: caption || undefined,
      w: 250,
      h: frameStyle === 'polaroid' ? 270 : 210,
    });

  const handleToolbarClick = (label: string) => {
    seqRef.current += 1;
    switch (label) {
      case 'Image':
        setShowImport(true);
        break;
      case 'Note':
        addItem({
          type: 'note',
          w: 220,
          h: 130,
          content: 'Floral / Linen Idea\nDouble-click to customize',
          color: '#fcd34d',
          textColor: '#18181b',
          fontFamily: 'sans',
          fontSize: 13,
        });
        break;
      case 'Swatch':
        addItem({
          type: 'swatch',
          w: 100,
          h: 100,
          content: 'Accent',
          color: SWATCHES[seqRef.current % SWATCHES.length],
        });
        break;
      case 'Text':
        addItem({
          type: 'heading',
          w: 320,
          h: 60,
          content: 'Vision Headline',
          color: '#f9a8d4',
          fontFamily: 'serif',
          fontSize: 30,
        });
        break;
      case 'Tag':
        addItem({
          type: 'tag',
          w: 155,
          h: 42,
          content: '#CustomStyle',
          color: '#93c5fd',
        });
        break;
    }
  };

  return (
    <div className="flex flex-col h-full select-none bg-[#09090e]">
      {/* Studio Toolbar */}
      {!isReadonly && (
        <div className="flex items-center gap-1.5 px-4 py-2.5 bg-zinc-900/90 border-b border-white/10 backdrop-blur-sm flex-wrap">
          {(
            [
              ['Image', ImageIcon, 'text-indigo-400'],
              ['Note', StickyNote, 'text-amber-300'],
              ['Swatch', Palette, 'text-pink-400'],
              ['Text', Type, 'text-purple-400'],
              ['Tag', Star, 'text-sky-400'],
            ] as const
          ).map(([label, Icon, color]) => (
            <button
              key={label}
              type="button"
              onClick={() => handleToolbarClick(label)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[11px] font-bold text-zinc-200 transition-all"
            >
              <Icon className={`w-3.5 h-3.5 ${color}`} />
              {label}
            </button>
          ))}

          {/* Style Presets Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowPresets((v) => !v)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 rounded-xl text-[11px] font-bold text-indigo-300 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" /> Style Presets
            </button>
            <AnimatePresence>
              {showPresets && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="absolute left-0 mt-2 w-72 rounded-2xl bg-[#12121b] border border-white/15 shadow-2xl p-2 z-50 space-y-1"
                >
                  <p className="px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-zinc-500">
                    Load Curated Board Theme
                  </p>
                  {MOODBOARD_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-white/10 text-left transition-colors"
                    >
                      <span
                        className="w-7 h-7 rounded-lg border border-white/20 shrink-0"
                        style={{ backgroundColor: preset.accent }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{preset.name}</p>
                        <p className="text-[10px] text-zinc-400 truncate">{preset.subtitle}</p>
                      </div>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="h-5 w-px bg-white/10 mx-1" />

          {/* Canvas Theme */}
          <div className="flex items-center gap-1 bg-black/40 border border-white/10 rounded-xl px-2 py-1">
            <span className="text-[10px] font-bold text-zinc-500 uppercase mr-1 hidden sm:inline">
              Canvas
            </span>
            {(Object.keys(CANVAS_THEMES) as Array<Exclude<CanvasThemeId, 'custom'>>).map((tid) => (
              <button
                key={tid}
                type="button"
                title={CANVAS_THEMES[tid].label}
                onClick={() => updateSettings({ canvasTheme: tid })}
                className={`w-4 h-4 rounded-full border transition-transform ${
                  settings.canvasTheme === tid
                    ? 'border-indigo-400 scale-115 ring-2 ring-indigo-500/40'
                    : 'border-white/25 hover:scale-110'
                }`}
                style={{ backgroundColor: CANVAS_THEMES[tid].bg }}
              />
            ))}
            <label
              title="Custom Canvas Background Color"
              className="w-4 h-4 rounded-full border border-white/30 cursor-pointer overflow-hidden flex items-center justify-center bg-gradient-to-tr from-rose-500 via-amber-400 to-indigo-500"
            >
              <input
                type="color"
                value={resolvedCanvasBg}
                onChange={(e) =>
                  updateSettings({ canvasTheme: 'custom', canvasBg: e.target.value })
                }
                className="opacity-0 w-0 h-0"
              />
            </label>
          </div>

          <div className="h-5 w-px bg-white/10 mx-1" />

          <button
            type="button"
            onClick={undo}
            disabled={!past.length}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 disabled:opacity-30"
            title="Undo (Ctrl/Cmd+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!future.length}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 disabled:opacity-30"
            title="Redo (Ctrl/Cmd+Shift+Z)"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          {multiSelect.size >= 2 && (
            <button
              type="button"
              onClick={groupSelected}
              className="flex items-center gap-1 px-2.5 py-1 bg-purple-500/20 border border-purple-500/30 rounded-xl text-[11px] font-bold text-purple-300"
            >
              <Group className="w-3.5 h-3.5" /> Group ({multiSelect.size})
            </button>
          )}
          {selectedItem?.groupId && (
            <button
              type="button"
              onClick={ungroupSelected}
              className="flex items-center gap-1 px-2.5 py-1 bg-white/5 border border-white/10 rounded-xl text-[11px] font-bold text-zinc-300"
            >
              <Ungroup className="w-3.5 h-3.5" /> Ungroup
            </button>
          )}

          <button
            type="button"
            onClick={() => updateSettings({ showGrid: !settings.showGrid })}
            className={`p-1.5 hover:bg-white/10 rounded-lg ${
              settings.showGrid ? 'text-indigo-400' : 'text-zinc-600'
            }`}
            title="Toggle dot grid"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ snapToGrid: !settings.snapToGrid })}
            className={`p-1.5 hover:bg-white/10 rounded-lg ${
              settings.snapToGrid ? 'text-emerald-400' : 'text-zinc-600'
            }`}
            title="Toggle snap to grid"
          >
            <Magnet className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(z + 0.1, 1.5))}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(z - 0.1, 0.45))}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(0.85)}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400"
            title="Reset zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowInspector((v) => !v)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all ${
              showInspector
                ? 'bg-white/10 border-white/20 text-white'
                : 'bg-white/5 border-white/10 text-zinc-400'
            }`}
            title="Toggle Properties Inspector"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Inspector</span>
          </button>

          <button
            type="button"
            onClick={exportBoardJson}
            className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white"
            title="Export board layout"
          >
            <Download className="w-4 h-4" />
          </button>

          <div className="flex-1" />
          <AutoSaveIndicator saving={saving} />

          {showCopyButton && items.length > 0 && (
            <div className="flex gap-1.5">
              {multiSelect.size > 0 && (
                <button
                  type="button"
                  onClick={() => copyToShowcase('selected')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-[11px] font-bold transition-all"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Selected
                </button>
              )}
              <button
                type="button"
                onClick={() => copyToShowcase('all')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[11px] font-bold transition-all shadow-lg shadow-indigo-500/20"
              >
                <ArrowRight className="w-3.5 h-3.5" /> Share to Showcase
              </button>
            </div>
          )}
        </div>
      )}

      {/* Draft/Publish Status Bar */}
      {publishStatus && !isReadonly && (
        <div className="flex items-center justify-between px-4 py-2 bg-zinc-900/60 border-b border-white/5 flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                publishStatus === 'draft'
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              }`}
            >
              {publishStatus === 'draft' ? <Lock className="w-3 h-3" /> : <Check className="w-3 h-3" />}
              {publishStatus}
            </div>
            <span className="text-[11px] text-zinc-400">
              {publishStatus === 'draft'
                ? 'Private workspace — double-click any card or use the Inspector to customize.'
                : 'Published & synced with your event coordinator and portal hero.'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {heroOverrideUrl ? (
              <button
                type="button"
                onClick={() => onSetHeroOverride?.(null)}
                className="flex items-center gap-1.5 px-3 py-1 bg-white/5 border border-white/10 text-zinc-300 hover:text-white rounded-lg text-[10px] font-bold transition-all"
              >
                <X className="w-3 h-3" /> Reset Hero Cover
              </button>
            ) : (
              <label className="flex items-center gap-1.5 px-3 py-1 bg-white/5 border border-white/10 text-zinc-300 hover:text-white rounded-lg text-[10px] font-bold transition-all cursor-pointer">
                <Upload className="w-3 h-3" /> Set Portal Cover
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (ev) => onSetHeroOverride?.(String(ev.target?.result ?? ''));
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
            )}
            {publishStatus === 'draft' && onPublish && (
              <button
                type="button"
                onClick={onPublish}
                className="flex items-center gap-1.5 px-3.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold transition-all shadow-lg shadow-emerald-500/20"
              >
                <Globe className="w-3 h-3" /> Publish Live
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Split: Canvas + Inspector */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Canvas Viewport */}
        <div
          className="flex-1 overflow-auto bg-[#0d0d12] relative flex items-start justify-start p-6"
          onClick={() => {
            setSelected(null);
            setEditingId(null);
            setMultiSelect(new Set());
          }}
        >
          <div
            style={{
              position: 'relative',
              width: CANVAS_W,
              height: CANVAS_H,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              backgroundColor: resolvedCanvasBg,
              backgroundImage: settings.showGrid
                ? `radial-gradient(circle, ${activeTheme.dotColor} 1.2px, transparent 1.2px)`
                : undefined,
              backgroundSize: settings.showGrid ? '24px 24px' : undefined,
              flexShrink: 0,
            }}
            className="rounded-2xl border border-white/15 shadow-2xl shadow-black/60 transition-colors duration-200"
          >
            <div
              className="absolute -top-6 left-0 text-[9px] font-bold uppercase tracking-widest"
              style={{ color: activeTheme.textHint }}
            >
              {boardName} · {CANVAS_W}×{CANVAS_H} · {Math.round(zoom * 100)}%
            </div>

            {items.map((item) => (
              <Item
                key={item.id}
                item={item}
                selected={selected === item.id}
                multiSelected={multiSelect.has(item.id)}
                editing={editingId === item.id}
                readonly={Boolean(isReadonly)}
                onSelect={(id) => {
                  setSelected(id);
                  if (editingId && editingId !== id) setEditingId(null);
                  seqRef.current += 1;
                  setItems((p) => p.map((i) => (i.id === id ? { ...i, zIndex: seqRef.current } : i)));
                }}
                onDoubleClick={(id) => {
                  setSelected(id);
                  setEditingId(id);
                }}
                onCommitEdit={(id, val) => {
                  snapshot(items);
                  setItems((prev) =>
                    prev.map((it) => (it.id === id ? { ...it, content: val.trim() || it.content } : it))
                  );
                  setEditingId(null);
                }}
                onMove={moveItem}
                onMoveEnd={commitMove}
                onDelete={removeItem}
                onToggleMulti={toggleMulti}
                onResize={resizeItem}
              />
            ))}

            {items.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none">
                <Sparkles className="w-10 h-10 text-indigo-400/40" />
                <p className="text-zinc-400 text-sm font-bold">Start designing your aesthetic</p>
                <p className="text-zinc-500 text-xs">
                  Pick a Style Preset above or add images, swatches, notes &amp; typography
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Live Inspector Sidebar */}
        {!isReadonly && showInspector && (
          <aside className="w-72 shrink-0 border-l border-white/10 bg-[#0d0d14] p-4 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  {selectedItem ? `Customize ${selectedItem.type}` : 'Board Inspector'}
                </h4>
              </div>
              {selectedItem && (
                <span className="text-[10px] font-mono text-zinc-500">z:{selectedItem.zIndex}</span>
              )}
            </div>

            {!selectedItem ? (
              <div className="space-y-3 text-xs text-zinc-400">
                <p className="leading-relaxed">
                  Click any card on the canvas to edit its text, colors, font, frame style, rotation,
                  or opacity.
                </p>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5 text-[11px]">
                  <p className="font-bold text-zinc-200">Pro Tips</p>
                  <p>• Double-click notes, headings, tags, or swatches to edit inline</p>
                  <p>• Hold Shift + Click to multi-select &amp; group cards</p>
                  <p>• Press Ctrl/Cmd+D to duplicate selected card</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Text / Caption Editor */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
                    {selectedItem.type === 'image' ? 'Image Caption' : 'Content / Label'}
                  </label>
                  {selectedItem.type === 'note' ? (
                    <textarea
                      rows={3}
                      value={selectedItem.content}
                      onChange={(e) => patchSelectedItem({ content: e.target.value })}
                      className="w-full rounded-xl bg-black/50 border border-white/10 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/60 resize-none"
                    />
                  ) : selectedItem.type === 'image' ? (
                    <input
                      type="text"
                      value={selectedItem.caption ?? ''}
                      placeholder="Add Polaroid caption..."
                      onChange={(e) => patchSelectedItem({ caption: e.target.value })}
                      className="w-full rounded-xl bg-black/50 border border-white/10 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/60"
                    />
                  ) : (
                    <input
                      type="text"
                      value={selectedItem.content}
                      onChange={(e) => patchSelectedItem({ content: e.target.value })}
                      className="w-full rounded-xl bg-black/50 border border-white/10 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/60"
                    />
                  )}
                </div>

                {/* Color Palette */}
                {selectedItem.type !== 'image' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Color
                      </label>
                      <input
                        type="color"
                        value={selectedItem.color ?? '#fcd34d'}
                        onChange={(e) => patchSelectedItem({ color: e.target.value })}
                        className="w-6 h-5 rounded border border-white/20 bg-transparent cursor-pointer"
                      />
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => patchSelectedItem({ color: hex })}
                          className={`w-6 h-6 rounded-lg border transition-transform ${
                            selectedItem.color === hex
                              ? 'border-white scale-110 ring-2 ring-indigo-500/50'
                              : 'border-white/20 hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Frame Style for Images */}
                {selectedItem.type === 'image' && (
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                      Frame Shape
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['rounded', 'polaroid', 'arch', 'circle', 'glass'] as const).map((fs) => (
                        <button
                          key={fs}
                          type="button"
                          onClick={() => patchSelectedItem({ frameStyle: fs })}
                          className={`py-1.5 px-2 rounded-lg text-[10px] font-bold capitalize border transition-all ${
                            (selectedItem.frameStyle ?? 'rounded') === fs
                              ? 'bg-indigo-600 border-indigo-400 text-white'
                              : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                          }`}
                        >
                          {fs}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Font Style & Size */}
                {(selectedItem.type === 'heading' || selectedItem.type === 'note' || selectedItem.type === 'tag') && (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                        Typography
                      </label>
                      <div className="grid grid-cols-4 gap-1">
                        {(['sans', 'serif', 'script', 'mono'] as const).map((ff) => (
                          <button
                            key={ff}
                            type="button"
                            onClick={() => patchSelectedItem({ fontFamily: ff })}
                            className={`py-1.5 rounded-lg text-[10px] font-bold capitalize border transition-all ${
                              (selectedItem.fontFamily ?? 'sans') === ff
                                ? 'bg-indigo-600 border-indigo-400 text-white'
                                : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {ff}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] font-bold text-zinc-400 mb-1">
                        <span>FONT SIZE</span>
                        <span>{selectedItem.fontSize ?? (selectedItem.type === 'heading' ? 28 : 13)}px</span>
                      </div>
                      <input
                        type="range"
                        min={11}
                        max={48}
                        value={selectedItem.fontSize ?? (selectedItem.type === 'heading' ? 28 : 13)}
                        onChange={(e) => patchSelectedItem({ fontSize: Number(e.target.value) })}
                        className="w-full accent-indigo-500"
                      />
                    </div>
                  </div>
                )}

                {/* Rotation & Opacity */}
                <div className="space-y-2.5 pt-1 border-t border-white/10">
                  <div>
                    <div className="flex justify-between text-[10px] font-bold text-zinc-400 mb-1">
                      <span>TILT / ROTATION</span>
                      <span>{selectedItem.rotation ?? 0}°</span>
                    </div>
                    <input
                      type="range"
                      min={-25}
                      max={25}
                      value={selectedItem.rotation ?? 0}
                      onChange={(e) => patchSelectedItem({ rotation: Number(e.target.value) })}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-bold text-zinc-400 mb-1">
                      <span>OPACITY</span>
                      <span>{Math.round((selectedItem.opacity ?? 1) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={Math.round((selectedItem.opacity ?? 1) * 100)}
                      onChange={(e) => patchSelectedItem({ opacity: Number(e.target.value) / 100 })}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                </div>

                {/* Arrange / Layer / Lock Actions */}
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      seqRef.current += 1;
                      patchSelectedItem({ zIndex: seqRef.current });
                    }}
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-zinc-200"
                  >
                    <ArrowUp className="w-3 h-3" /> Front
                  </button>
                  <button
                    type="button"
                    onClick={() => patchSelectedItem({ zIndex: Math.max(1, selectedItem.zIndex - 2) })}
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-zinc-200"
                  >
                    <ArrowDown className="w-3 h-3" /> Back
                  </button>
                  <button
                    type="button"
                    onClick={duplicateSelected}
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-zinc-200"
                  >
                    <Copy className="w-3 h-3" /> Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => patchSelectedItem({ pinned: !selectedItem.pinned })}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[10px] font-bold ${
                      selectedItem.pinned
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-zinc-200'
                    }`}
                  >
                    {selectedItem.pinned ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    {selectedItem.pinned ? 'Unlock' : 'Lock'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeItem(selectedItem.id)}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-bold text-red-300 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Selected
                </button>
              </div>
            )}
          </aside>
        )}
      </div>

      <AnimatePresence>
        {showImport && <ImportModal onClose={() => setShowImport(false)} onImport={importMedia} />}
      </AnimatePresence>
    </div>
  );
}
