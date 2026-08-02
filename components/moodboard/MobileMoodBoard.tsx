'use client';

/**
 * components/moodboard/MobileMoodBoard.tsx
 *
 * Touch-optimised masonry mood board for the upQue client PWA.
 *
 * Interactions:
 * ─ Tap           → opens "Love It / Pass / Comment" Bottom Sheet
 * ─ Tap-and-hold  → scale animation (simulates haptic bump), enters drag-to-reorder mode
 * ─ Drag (in reorder mode) → reorders masonry grid via index swap
 * ─ FAB           → opens native camera / gallery picker (input[capture])
 *
 * Layout: CSS Masonry via two equal-width columns with alternating heights.
 * Framer Motion handles all drag + spring animations.
 */

import React, {
  useState,
  useCallback,
  useRef,
  useEffect,
} from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  animate,
} from 'framer-motion';
import {
  Heart,
  X,
  MessageCircle,
  Camera,
  Check,
  ThumbsDown,
  Send,
  Sparkles,
  Image as ImageIcon,
  Plus,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

type Reaction = 'love' | 'pass' | null;

export interface MoodImage {
  id: string;
  src: string;
  alt: string;
  reaction: Reaction;
  comment: string;
  /** Controls masonry row-span — alternates for visual rhythm */
  tall: boolean;
  /** Gradient placeholder while src loads / empty */
  gradient: string;
}

// ── Seed data (placeholder gradients) ────────────────────────────────────────

const GRADIENTS = [
  'from-rose-900/60 to-pink-900/40',
  'from-indigo-900/60 to-purple-900/40',
  'from-amber-900/60 to-orange-900/40',
  'from-emerald-900/60 to-teal-900/40',
  'from-sky-900/60 to-blue-900/40',
  'from-violet-900/60 to-fuchsia-900/40',
  'from-zinc-800/80 to-zinc-900/60',
  'from-rose-800/50 to-orange-900/40',
];

// Curated Unsplash images — wedding/event mood board aesthetic
const SEED_IMAGES: MoodImage[] = [
  { id: '1', src: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=600&q=80', alt: 'Ceremony arch',        reaction: null, comment: '', tall: true,  gradient: GRADIENTS[0] },
  { id: '2', src: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=600&q=80', alt: 'Floral arrangement',   reaction: null, comment: '', tall: false, gradient: GRADIENTS[1] },
  { id: '3', src: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=600&q=80', alt: 'Table setting',        reaction: null, comment: '', tall: false, gradient: GRADIENTS[2] },
  { id: '4', src: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=600&q=80', alt: 'Wedding dress detail', reaction: null, comment: '', tall: true,  gradient: GRADIENTS[3] },
  { id: '5', src: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&q=80', alt: 'Couple portrait',      reaction: null, comment: '', tall: false, gradient: GRADIENTS[4] },
  { id: '6', src: 'https://images.unsplash.com/photo-1606800052052-a08af7148866?w=600&q=80', alt: 'Cake design',          reaction: null, comment: '', tall: false, gradient: GRADIENTS[5] },
  { id: '7', src: 'https://images.unsplash.com/photo-1478147427282-58a87a433a32?w=600&q=80', alt: 'Venue exterior',       reaction: null, comment: '', tall: true,  gradient: GRADIENTS[6] },
  { id: '8', src: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=600&q=80', alt: 'Ring detail',          reaction: null, comment: '', tall: false, gradient: GRADIENTS[7] },
  { id: '9', src: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?w=600&q=80', alt: 'Reception lighting',   reaction: null, comment: '', tall: false, gradient: GRADIENTS[0] },
];

// ── Reaction Bottom Sheet ─────────────────────────────────────────────────────

interface ReactionSheetProps {
  image: MoodImage;
  onClose: () => void;
  onReact: (id: string, reaction: Reaction) => void;
  onComment: (id: string, comment: string) => void;
}

function ReactionSheet({ image, onClose, onReact, onComment }: ReactionSheetProps) {
  const [draft, setDraft] = useState(image.comment);
  const [focused, setFocused] = useState(false);

  const handleReact = (r: Reaction) => {
    onReact(image.id, image.reaction === r ? null : r);
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Scrim */}
      <motion.div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />

      <motion.div
        className="relative w-full bg-[#0d0d14] border-t border-white/10 rounded-t-3xl overflow-hidden"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 400, damping: 40 }}
        drag="y"
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0, bottom: 0.4 }}
        onDragEnd={(_, info) => { if (info.offset.y > 80) onClose(); }}
        style={{ paddingBottom: focused ? '0' : 'env(safe-area-inset-bottom)' }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* Image preview strip */}
        <div className="flex items-center gap-3 px-5 pb-4">
          <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.src} alt={image.alt} className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white truncate">{image.alt}</p>
            <p className="text-[10px] text-zinc-500 mt-0.5">Tap to react · hold to reorder</p>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-600 active:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="border-t border-white/5" />

        {/* Reaction toggles */}
        <div className="px-5 py-5">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-4">Your Reaction</p>
          <div className="flex gap-3">
            {/* Love It */}
            <button
              onClick={() => handleReact('love')}
              className={`flex-1 flex flex-col items-center gap-2 py-4 rounded-2xl border transition-all active:scale-95 ${
                image.reaction === 'love'
                  ? 'bg-rose-500/20 border-rose-500/40 shadow-lg shadow-rose-500/20'
                  : 'bg-white/[0.03] border-white/8 hover:border-white/15'
              }`}
            >
              <motion.div
                animate={image.reaction === 'love' ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                transition={{ duration: 0.3 }}
              >
                <Heart className={`w-7 h-7 ${image.reaction === 'love' ? 'fill-rose-500 text-rose-500' : 'text-zinc-500'}`} />
              </motion.div>
              <span className={`text-xs font-bold ${image.reaction === 'love' ? 'text-rose-400' : 'text-zinc-500'}`}>
                Love It
              </span>
            </button>

            {/* Pass */}
            <button
              onClick={() => handleReact('pass')}
              className={`flex-1 flex flex-col items-center gap-2 py-4 rounded-2xl border transition-all active:scale-95 ${
                image.reaction === 'pass'
                  ? 'bg-zinc-500/20 border-zinc-500/40'
                  : 'bg-white/[0.03] border-white/8 hover:border-white/15'
              }`}
            >
              <ThumbsDown className={`w-7 h-7 ${image.reaction === 'pass' ? 'text-zinc-300' : 'text-zinc-600'}`} />
              <span className={`text-xs font-bold ${image.reaction === 'pass' ? 'text-zinc-300' : 'text-zinc-600'}`}>
                Pass
              </span>
            </button>
          </div>
        </div>

        {/* Comment input */}
        <div className="px-5 pb-5 space-y-3">
          <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Add Comment</p>
          <div className="flex gap-2">
            <input
              className="flex-1 bg-white/[0.04] border border-white/10 rounded-2xl px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 transition-all"
              placeholder="What do you think about this?"
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
            />
            <button
              onClick={() => { onComment(image.id, draft); onClose(); }}
              disabled={!draft.trim() && draft === image.comment}
              className="w-12 h-12 flex items-center justify-center rounded-2xl bg-indigo-600 disabled:opacity-30 text-white active:scale-90 transition-transform shadow-lg shadow-indigo-500/20 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Masonry Image Card ────────────────────────────────────────────────────────

interface ImageCardProps {
  image: MoodImage;
  isDragging: boolean;
  isReorderMode: boolean;
  onTap: (img: MoodImage) => void;
  onLongPressStart: (id: string) => void;
  onLongPressEnd: () => void;
  onDragOver: (id: string) => void;
}

function ImageCard({
  image,
  isDragging,
  isReorderMode,
  onTap,
  onLongPressStart,
  onLongPressEnd,
  onDragOver,
}: ImageCardProps) {
  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scale = useMotionValue(1);
  const [loaded, setLoaded] = useState(false);

  const startPress = useCallback(() => {
    pressTimerRef.current = setTimeout(() => {
      // Scale bump — simulates haptic
      animate(scale, [1, 1.08, 1], { duration: 0.25 });
      onLongPressStart(image.id);
    }, 450);
  }, [image.id, onLongPressStart, scale]);

  const endPress = useCallback(() => {
    if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
  }, []);

  const reactionBadge = image.reaction === 'love'
    ? <div className="absolute top-2 left-2 w-7 h-7 rounded-full bg-rose-500/90 backdrop-blur-sm flex items-center justify-center shadow-lg"><Heart className="w-3.5 h-3.5 text-white fill-white" /></div>
    : image.reaction === 'pass'
    ? <div className="absolute top-2 left-2 w-7 h-7 rounded-full bg-zinc-800/90 backdrop-blur-sm flex items-center justify-center shadow-lg"><ThumbsDown className="w-3.5 h-3.5 text-zinc-400" /></div>
    : null;

  const commentBadge = image.comment
    ? <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-indigo-500/90 backdrop-blur-sm flex items-center justify-center shadow-lg"><MessageCircle className="w-3.5 h-3.5 text-white" /></div>
    : null;

  return (
    <motion.div
      layout
      layoutId={image.id}
      style={{ scale }}
      className={`relative rounded-2xl overflow-hidden border transition-all cursor-pointer select-none ${
        isDragging
          ? 'border-indigo-500/60 shadow-xl shadow-indigo-500/20 z-10'
          : isReorderMode
          ? 'border-white/20 shadow-md'
          : 'border-white/8'
      } ${image.tall ? 'row-span-2' : 'row-span-1'}`}
      drag={isReorderMode ? true : false}
      dragMomentum={false}
      dragElastic={0.05}
      whileDrag={{ scale: 1.04, zIndex: 20, boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }}
      onDragOver={() => onDragOver(image.id)}
      onDragEnd={onLongPressEnd}
      onPointerDown={startPress}
      onPointerUp={() => { endPress(); }}
      onPointerLeave={endPress}
      onClick={() => { if (!isReorderMode) onTap(image); }}
      whileTap={isReorderMode ? {} : { scale: 0.97 }}
      transition={{ layout: { type: 'spring', stiffness: 350, damping: 30 } }}
    >
      {/* Gradient placeholder */}
      <div className={`absolute inset-0 bg-gradient-to-br ${image.gradient} transition-opacity duration-500 ${loaded ? 'opacity-0' : 'opacity-100'}`} />

      {/* Image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.src}
        alt={image.alt}
        className={`w-full h-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        onLoad={() => setLoaded(true)}
        loading="lazy"
        draggable={false}
      />

      {/* Reaction overlay */}
      {image.reaction === 'pass' && (
        <div className="absolute inset-0 bg-zinc-900/50" />
      )}

      {/* Badges */}
      {reactionBadge}
      {commentBadge}

      {/* Reorder mode overlay */}
      {isReorderMode && (
        <div className="absolute inset-0 bg-indigo-500/10 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full bg-indigo-500/80 backdrop-blur-sm flex items-center justify-center">
            <Plus className="w-4 h-4 text-white rotate-45" />
          </div>
        </div>
      )}

      {/* Image loading placeholder icon */}
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <ImageIcon className="w-6 h-6 text-white/20" />
        </div>
      )}
    </motion.div>
  );
}

// ── Progress stats bar ────────────────────────────────────────────────────────

function StatsBar({ images }: { images: MoodImage[] }) {
  const loved   = images.filter(i => i.reaction === 'love').length;
  const passed  = images.filter(i => i.reaction === 'pass').length;
  const pending = images.filter(i => i.reaction === null).length;

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 bg-[#0d0d14]/80 border-b border-white/5">
      <div className="flex items-center gap-1.5 text-rose-400">
        <Heart className="w-3.5 h-3.5 fill-rose-400" />
        <span className="text-xs font-bold">{loved}</span>
      </div>
      <div className="flex items-center gap-1.5 text-zinc-500">
        <ThumbsDown className="w-3.5 h-3.5" />
        <span className="text-xs font-bold">{passed}</span>
      </div>
      <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-rose-500 to-pink-500 rounded-full"
          style={{ width: `${images.length ? (loved / images.length) * 100 : 0}%` }}
          layout
          transition={{ type: 'spring', stiffness: 200, damping: 25 }}
        />
      </div>
      <span className="text-[10px] text-zinc-600 font-bold">{pending} pending</span>
    </div>
  );
}

// ── FAB ───────────────────────────────────────────────────────────────────────

interface FABProps {
  onAdd: (src: string) => void;
}

function FAB({ onAdd }: FABProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      if (ev.target?.result) onAdd(ev.target.result as string);
    };
    reader.readAsDataURL(file);
    // Reset input so same file can be re-selected
    e.target.value = '';
  }, [onAdd]);

  return (
    <motion.div
      className="fixed bottom-24 right-5 z-40"
      style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25, delay: 0.3 }}
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFile}
      />
      <motion.button
        onClick={() => fileRef.current?.click()}
        whileTap={{ scale: 0.9 }}
        className="w-16 h-16 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 shadow-2xl shadow-rose-500/40 flex items-center justify-center border-2 border-white/20 relative overflow-hidden"
        aria-label="Add photo from camera or gallery"
      >
        {/* Shimmer ring */}
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-rose-400/40"
          animate={{ scale: [1, 1.4, 1], opacity: [0.8, 0, 0.8] }}
          transition={{ repeat: Infinity, duration: 2.5 }}
        />
        <Camera className="w-7 h-7 text-white relative z-10" />
      </motion.button>
    </motion.div>
  );
}

// ── Reorder mode banner ───────────────────────────────────────────────────────

function ReorderBanner({ onDone }: { onDone: () => void }) {
  return (
    <motion.div
      initial={{ y: -48, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -48, opacity: 0 }}
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-5 py-3 bg-indigo-600/95 backdrop-blur-xl"
      style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top))' }}
    >
      <p className="text-sm font-bold text-white">Drag to reorder</p>
      <button
        onClick={onDone}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 text-white text-xs font-bold active:scale-90 transition-transform"
      >
        <Check className="w-3.5 h-3.5" /> Done
      </button>
    </motion.div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function MobileMoodBoard() {
  const [images, setImages] = useState<MoodImage[]>(SEED_IMAGES);
  const [selected, setSelected] = useState<MoodImage | null>(null);
  const [reorderMode, setReorderMode] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOverId = useRef<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const setReact = useCallback((id: string, reaction: Reaction) => {
    setImages(prev => prev.map(img => img.id === id ? { ...img, reaction } : img));
    if (reaction === 'love') setToast('❤️ Love It!');
    else if (reaction === 'pass') setToast('👋 Passed');
  }, []);

  const setComment = useCallback((id: string, comment: string) => {
    setImages(prev => prev.map(img => img.id === id ? { ...img, comment } : img));
    if (comment.trim()) setToast('💬 Comment saved');
  }, []);

  const addImage = useCallback((src: string) => {
    const newImg: MoodImage = {
      id: `img_${Date.now()}`,
      src,
      alt: 'New image',
      reaction: null,
      comment: '',
      tall: Math.random() > 0.5,
      gradient: GRADIENTS[Math.floor(Math.random() * GRADIENTS.length)],
    };
    setImages(prev => [newImg, ...prev]);
    setToast('📸 Added to board');
  }, []);

  const handleLongPressStart = useCallback((id: string) => {
    setReorderMode(true);
    setDraggingId(id);
  }, []);

  const handleLongPressEnd = useCallback(() => {
    // Perform swap between draggingId and dragOverId
    if (draggingId && dragOverId.current && draggingId !== dragOverId.current) {
      setImages(prev => {
        const from = prev.findIndex(i => i.id === draggingId);
        const to   = prev.findIndex(i => i.id === dragOverId.current);
        if (from === -1 || to === -1) return prev;
        const next = [...prev];
        [next[from], next[to]] = [next[to], next[from]];
        return next;
      });
    }
    setDraggingId(null);
    dragOverId.current = null;
  }, [draggingId]);

  // Dismiss reorder mode on outside tap
  const handleGridTap = useCallback(() => {
    if (reorderMode) {
      setReorderMode(false);
      setDraggingId(null);
    }
  }, [reorderMode]);

  // Clear toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(t);
  }, [toast]);

  // Split images into two columns for pseudo-masonry
  const col0 = images.filter((_, i) => i % 2 === 0);
  const col1 = images.filter((_, i) => i % 2 === 1);

  return (
    <div className="flex flex-col h-screen bg-[#080810] text-white overflow-hidden">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="shrink-0 px-4 pt-safe pt-4 pb-3 bg-[#080810]/90 backdrop-blur-xl border-b border-white/5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-black text-white tracking-tight">Mood Board</h1>
            <p className="text-[11px] text-zinc-500 mt-0.5">Smith-Johnson Wedding · Oct 15</p>
          </div>
          <div className="flex items-center gap-2">
            {/* iQue suggest button */}
            <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-bold active:scale-95 transition-transform">
              <Sparkles className="w-3.5 h-3.5" />
              Suggest
            </button>
          </div>
        </div>
      </div>

      {/* ── Stats bar ──────────────────────────────────────────────────── */}
      <StatsBar images={images} />

      {/* ── Hold-to-reorder hint ─────────────────────────────────────── */}
      {!reorderMode && (
        <div className="shrink-0 flex items-center justify-center gap-2 py-2 bg-[#080810]">
          <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-700">
            Tap to react · hold to reorder
          </span>
        </div>
      )}

      {/* ── Masonry grid ───────────────────────────────────────────────── */}
      <div
        className="flex-1 overflow-y-auto overscroll-contain px-3 pb-nav-safe pt-2"
        style={{ WebkitOverflowScrolling: 'touch' }}
        onClick={handleGridTap}
      >
        <div className="flex gap-2.5">
          {/* Column 0 */}
          <div className="flex-1 flex flex-col gap-2.5">
            {col0.map(img => (
              <div
                key={img.id}
                className={img.tall ? 'h-64' : 'h-40'}
              >
                <ImageCard
                  image={img}
                  isDragging={draggingId === img.id}
                  isReorderMode={reorderMode}
                  onTap={setSelected}
                  onLongPressStart={handleLongPressStart}
                  onLongPressEnd={handleLongPressEnd}
                  onDragOver={id => { dragOverId.current = id; }}
                />
              </div>
            ))}
          </div>
          {/* Column 1 — offset top for visual rhythm */}
          <div className="flex-1 flex flex-col gap-2.5 mt-8">
            {col1.map(img => (
              <div
                key={img.id}
                className={img.tall ? 'h-64' : 'h-40'}
              >
                <ImageCard
                  image={img}
                  isDragging={draggingId === img.id}
                  isReorderMode={reorderMode}
                  onTap={setSelected}
                  onLongPressStart={handleLongPressStart}
                  onLongPressEnd={handleLongPressEnd}
                  onDragOver={id => { dragOverId.current = id; }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="h-6" />
      </div>

      {/* ── FAB ───────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {!reorderMode && <FAB onAdd={addImage} />}
      </AnimatePresence>

      {/* ── Reorder mode overlay banner ──────────────────────────────── */}
      <AnimatePresence>
        {reorderMode && <ReorderBanner onDone={() => { setReorderMode(false); setDraggingId(null); }} />}
      </AnimatePresence>

      {/* ── Reaction bottom sheet ────────────────────────────────────── */}
      <AnimatePresence>
        {selected && !reorderMode && (
          <ReactionSheet
            image={selected}
            onClose={() => setSelected(null)}
            onReact={(id, r) => {
              setReact(id, r);
              // Keep sheet open to allow comment
              setSelected(prev => prev && { ...prev, reaction: r });
            }}
            onComment={(id, c) => {
              setComment(id, c);
              setSelected(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* ── Toast ─────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-28 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-2xl bg-zinc-800/95 backdrop-blur-xl border border-white/10 text-white text-sm font-bold shadow-xl whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
