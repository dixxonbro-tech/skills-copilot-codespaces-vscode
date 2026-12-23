'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutGrid,
  Plus,
  Trash2,
  Download,
  Users,
  Sparkles,
  Grid,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Save,
  RotateCw,
  Copy,
  Wand2,
  Palette,
  Layers,
  Search,
  UserPlus,
  UserMinus,
  ExternalLink,
  Settings2,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useEvents } from '@/hooks/useEvents';
import { supabase } from '@/lib/supabase';
import { isDemoModeClient } from '@/lib/demo-data';
import DashboardSectionHeader from '@/components/ui/DashboardSectionHeader';

export type TableShape = 'round' | 'rectangle' | 'cocktail' | 'sweetheart' | 'lounge';
export type ElementType =
  | 'stage'
  | 'dancefloor'
  | 'bar'
  | 'entrance'
  | 'dj-booth'
  | 'photo-booth'
  | 'buffet'
  | 'lounge'
  | 'av';
export type RoomTheme = 'obsidian' | 'blueprint' | 'ivory';

export interface FloorTable {
  id: string;
  name: string;
  shape: TableShape;
  seats: number;
  x: number; // % 0-100
  y: number; // % 0-100
  width?: number;
  height?: number;
  guests: string[];
  rotation: number;
  color?: string;
  notes?: string;
}

export interface FloorElement {
  id: string;
  type: ElementType;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  color?: string;
}

interface FloorGuest {
  id: string;
  name: string;
  status: string;
  meal: string;
  plusOne: boolean;
  plusOneName?: string;
  tableNumber?: number | null;
  group?: string;
}

interface RoomPreset {
  id: string;
  label: string;
  roomName: string;
  roomWidthFt: number;
  roomLengthFt: number;
  tables: FloorTable[];
  elements: FloorElement[];
}

const COLOR_SWATCHES = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9', '#8b5cf6', '#a1a1aa'];

const ELEMENT_PALETTE: { type: ElementType; label: string; w: number; h: number; color: string }[] = [
  { type: 'stage', label: 'Main Stage', w: 30, h: 12, color: '#6366f1' },
  { type: 'dancefloor', label: 'Dance Floor', w: 26, h: 24, color: '#a855f7' },
  { type: 'dj-booth', label: 'DJ / AV Booth', w: 12, h: 8, color: '#3b82f6' },
  { type: 'bar', label: 'Open Bar', w: 16, h: 7, color: '#10b981' },
  { type: 'buffet', label: 'Catering Buffet', w: 22, h: 7, color: '#f59e0b' },
  { type: 'photo-booth', label: 'Photo Booth', w: 10, h: 9, color: '#ec4899' },
  { type: 'lounge', label: 'VIP Lounge', w: 16, h: 12, color: '#8b5cf6' },
  { type: 'entrance', label: 'Grand Entrance', w: 14, h: 5, color: '#71717a' },
  { type: 'av', label: 'Tech / FOH', w: 11, h: 7, color: '#0ea5e9' },
];

const ROOM_PRESETS: RoomPreset[] = [
  {
    id: 'ballroom',
    label: 'Grand Ballroom Reception',
    roomName: 'Grand Ballroom',
    roomWidthFt: 85,
    roomLengthFt: 65,
    elements: [
      { id: 'el-stage', type: 'stage', label: 'Head Stage & Band', x: 50, y: 10, width: 32, height: 11, color: '#6366f1' },
      { id: 'el-df', type: 'dancefloor', label: 'Dance Floor', x: 50, y: 50, width: 26, height: 24, color: '#a855f7' },
      { id: 'el-dj', type: 'dj-booth', label: 'DJ Booth', x: 74, y: 13, width: 10, height: 7, color: '#3b82f6' },
      { id: 'el-bar', type: 'bar', label: 'Main Bar', x: 14, y: 84, width: 18, height: 7, color: '#10b981' },
      { id: 'el-ent', type: 'entrance', label: 'Guest Arrival', x: 50, y: 95, width: 16, height: 4, color: '#71717a' },
    ],
    tables: [
      { id: 't-sweet', name: 'Sweetheart Table', shape: 'sweetheart', seats: 2, x: 50, y: 24, guests: ['Evelyn & Marcus Vance'], rotation: 0, color: '#ec4899' },
      { id: 't-1', name: 'Table 1 (VIP)', shape: 'round', seats: 8, x: 20, y: 36, guests: ['Elena Rostova'], rotation: 0, color: '#6366f1' },
      { id: 't-2', name: 'Table 2', shape: 'round', seats: 8, x: 20, y: 62, guests: ['Devon Brooks', 'Priya Patel'], rotation: 0, color: '#6366f1' },
      { id: 't-3', name: 'Table 3', shape: 'round', seats: 8, x: 80, y: 36, guests: [], rotation: 0, color: '#6366f1' },
      { id: 't-4', name: 'Table 4', shape: 'round', seats: 8, x: 80, y: 62, guests: [], rotation: 0, color: '#6366f1' },
      { id: 't-5', name: 'Banquet 5', shape: 'rectangle', seats: 12, x: 82, y: 84, guests: [], rotation: 0, color: '#10b981' },
    ],
  },
  {
    id: 'keynote',
    label: 'Conference / Keynote Theater',
    roomName: 'Main Auditorium',
    roomWidthFt: 110,
    roomLengthFt: 80,
    elements: [
      { id: 'el-stage', type: 'stage', label: 'Keynote Stage + LED Wall', x: 50, y: 12, width: 46, height: 14, color: '#6366f1' },
      { id: 'el-av', type: 'av', label: 'FOH / Show Caller', x: 50, y: 86, width: 16, height: 8, color: '#0ea5e9' },
      { id: 'el-ent', type: 'entrance', label: 'Check-In Doors', x: 18, y: 94, width: 16, height: 4, color: '#71717a' },
    ],
    tables: [
      { id: 'k-1', name: 'VIP Row A', shape: 'rectangle', seats: 10, x: 30, y: 38, guests: [], rotation: 0, color: '#6366f1' },
      { id: 'k-2', name: 'VIP Row B', shape: 'rectangle', seats: 10, x: 70, y: 38, guests: [], rotation: 0, color: '#6366f1' },
      { id: 'k-3', name: 'Press Pod 1', shape: 'round', seats: 8, x: 26, y: 62, guests: [], rotation: 0, color: '#10b981' },
      { id: 'k-4', name: 'Press Pod 2', shape: 'round', seats: 8, x: 50, y: 62, guests: [], rotation: 0, color: '#10b981' },
      { id: 'k-5', name: 'Sponsor Pod', shape: 'round', seats: 8, x: 74, y: 62, guests: [], rotation: 0, color: '#f59e0b' },
    ],
  },
  {
    id: 'cocktail',
    label: 'Cocktail & Lounge Mixer',
    roomName: 'Rooftop Terrace',
    roomWidthFt: 65,
    roomLengthFt: 50,
    elements: [
      { id: 'el-bar', type: 'bar', label: 'Signature Cocktail Bar', x: 22, y: 16, width: 26, height: 8, color: '#10b981' },
      { id: 'el-dj', type: 'dj-booth', label: 'Sunset DJ', x: 78, y: 16, width: 14, height: 8, color: '#3b82f6' },
      { id: 'el-lounge', type: 'lounge', label: 'Velvet Cabana Lounge', x: 24, y: 72, width: 24, height: 18, color: '#8b5cf6' },
      { id: 'el-pb', type: 'photo-booth', label: '360 Photo Moment', x: 82, y: 74, width: 12, height: 12, color: '#ec4899' },
    ],
    tables: [
      { id: 'c-1', name: 'Highboy 1', shape: 'cocktail', seats: 4, x: 36, y: 42, guests: [], rotation: 0, color: '#f59e0b' },
      { id: 'c-2', name: 'Highboy 2', shape: 'cocktail', seats: 4, x: 52, y: 42, guests: [], rotation: 0, color: '#f59e0b' },
      { id: 'c-3', name: 'Highboy 3', shape: 'cocktail', seats: 4, x: 68, y: 42, guests: [], rotation: 0, color: '#f59e0b' },
      { id: 'c-4', name: 'VIP Sofa Section', shape: 'lounge', seats: 8, x: 54, y: 72, guests: [], rotation: 0, color: '#8b5cf6' },
    ],
  },
];

const DEMO_FLOOR_GUESTS: FloorGuest[] = [
  { id: 'dg-1', name: 'Evelyn & Marcus Vance', status: 'confirmed', meal: 'standard', plusOne: true, group: 'VIP' },
  { id: 'dg-2', name: 'Elena Rostova', status: 'confirmed', meal: 'vegan', plusOne: false, group: 'Bride Family' },
  { id: 'dg-3', name: 'Devon Brooks', status: 'confirmed', meal: 'gluten-free', plusOne: true, group: 'Executive' },
  { id: 'dg-4', name: 'Priya Patel', status: 'confirmed', meal: 'vegetarian', plusOne: false, group: 'Friends' },
  { id: 'dg-5', name: 'Noah Sterling', status: 'confirmed', meal: 'standard', plusOne: true, group: 'Groom Family' },
  { id: 'dg-6', name: 'Hannah Lin', status: 'confirmed', meal: 'halal', plusOne: false, group: 'Work' },
  { id: 'dg-7', name: 'Julian Mercer', status: 'confirmed', meal: 'standard', plusOne: false, group: 'Work' },
  { id: 'dg-8', name: 'Camille Laurent', status: 'confirmed', meal: 'vegetarian', plusOne: true, group: 'VIP' },
];

const THEME_STYLES: Record<RoomTheme, { canvas: string; grid: string; text: string }> = {
  obsidian: {
    canvas: 'bg-[#09090d] border-white/10',
    grid: 'radial-gradient(circle, rgba(255,255,255,0.12) 1px, transparent 1px)',
    text: 'text-white',
  },
  blueprint: {
    canvas: 'bg-[#08172e] border-sky-400/25',
    grid: 'radial-gradient(circle, rgba(56,189,248,0.22) 1px, transparent 1px)',
    text: 'text-sky-100',
  },
  ivory: {
    canvas: 'bg-[#f4f1ea] border-stone-300',
    grid: 'radial-gradient(circle, rgba(28,25,23,0.15) 1px, transparent 1px)',
    text: 'text-stone-900',
  },
};

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
  } catch { /* ignore */ }
  return headers;
}

type StudioTab = 'canvas' | 'matrix' | 'room';
type InspectorTab = 'properties' | 'guests';

export default function FloorPlanPage() {
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const { activeEventId, setActiveEventId, addToast } = useAppStore();
  const { events } = useEvents();

  const routeEventId = typeof params?.id === 'string' ? params.id : '';
  const eventId = routeEventId || activeEventId || events[0]?.id || 'demo-event-1';
  const activeEvent = useMemo(
    () => events.find((e) => e.id === eventId) ?? events[0] ?? null,
    [events, eventId]
  );

  const canvasRef = useRef<HTMLDivElement>(null);

  const [studioTab, setStudioTab] = useState<StudioTab>('canvas');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('properties');
  const [demoMode, setDemoMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Room config
  const [roomName, setRoomName] = useState('Grand Ballroom');
  const [roomTheme, setRoomTheme] = useState<RoomTheme>('obsidian');
  const [roomWidthFt, setRoomWidthFt] = useState(85);
  const [roomLengthFt, setRoomLengthFt] = useState(65);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [zoom, setZoom] = useState(1);

  // Floor objects
  const [tables, setTables] = useState<FloorTable[]>(ROOM_PRESETS[0].tables);
  const [elements, setElements] = useState<FloorElement[]>(ROOM_PRESETS[0].elements);
  const [eventGuests, setEventGuests] = useState<FloorGuest[]>(DEMO_FLOOR_GUESTS);

  // Selection & drag
  const [selectedKind, setSelectedKind] = useState<'table' | 'element' | null>('table');
  const [selectedId, setSelectedId] = useState<string | null>(ROOM_PRESETS[0].tables[0].id);
  const [dragging, setDragging] = useState<{ kind: 'table' | 'element'; id: string } | null>(null);

  // Guest assignment search & manual input
  const [guestSearch, setGuestSearch] = useState('');
  const [manualGuestName, setManualGuestName] = useState('');

  const localKey = `upque_floor_plan_${eventId}`;

  // Load persisted floor plan + event guests
  useEffect(() => {
    let active = true;
    const load = async () => {
      const isDemo = isDemoModeClient();
      const headers = await getAuthHeaders();
      const hasToken = Boolean(headers.Authorization);

      const loadLocalFallback = () => {
        if (typeof window === 'undefined') return;
        try {
          const raw = localStorage.getItem(localKey);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed.tables)) setTables(parsed.tables);
            if (Array.isArray(parsed.elements)) setElements(parsed.elements);
            if (parsed.roomName) setRoomName(parsed.roomName);
            if (parsed.roomTheme) setRoomTheme(parsed.roomTheme);
            if (parsed.roomWidthFt) setRoomWidthFt(parsed.roomWidthFt);
            if (parsed.roomLengthFt) setRoomLengthFt(parsed.roomLengthFt);
          }
          const rawGuests = localStorage.getItem(`upque_demo_guests_${eventId}`);
          if (rawGuests) {
            const parsedG = JSON.parse(rawGuests) as FloorGuest[];
            if (Array.isArray(parsedG) && parsedG.length > 0) setEventGuests(parsedG);
          }
        } catch { /* ignore */ }
      };

      if (isDemo || !hasToken) {
        if (!active) return;
        setDemoMode(true);
        loadLocalFallback();
        setLoading(false);
        return;
      }

      setDemoMode(false);
      try {
        const res = await fetch(`/api/floor-plan?eventId=${encodeURIComponent(eventId)}`, { headers });
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          if (data.floorPlan) {
            const fp = data.floorPlan;
            if (fp.room_name) setRoomName(fp.room_name);
            if (fp.room_theme) setRoomTheme(fp.room_theme);
            if (fp.room_width_ft) setRoomWidthFt(Number(fp.room_width_ft));
            if (fp.room_length_ft) setRoomLengthFt(Number(fp.room_length_ft));
            if (typeof fp.snap_to_grid === 'boolean') setSnapToGrid(fp.snap_to_grid);
            if (Array.isArray(fp.tables)) {
              setTables(fp.tables);
              if (fp.tables[0]) {
                setSelectedKind('table');
                setSelectedId(fp.tables[0].id);
              }
            }
            if (Array.isArray(fp.elements)) setElements(fp.elements);
          } else {
            loadLocalFallback();
          }
          if (Array.isArray(data.guests)) {
            setEventGuests(data.guests);
          }
        } else {
          loadLocalFallback();
        }
      } catch {
        loadLocalFallback();
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [eventId, localKey]);

  const selectedTable = useMemo(
    () => (selectedKind === 'table' ? tables.find((t) => t.id === selectedId) ?? null : null),
    [selectedKind, selectedId, tables]
  );

  const selectedElement = useMemo(
    () => (selectedKind === 'element' ? elements.find((el) => el.id === selectedId) ?? null : null),
    [selectedKind, selectedId, elements]
  );

  // Derived metrics
  const totalSeats = useMemo(() => tables.reduce((s, t) => s + t.seats, 0), [tables]);
  const seatedNamesSet = useMemo(() => {
    const s = new Set<string>();
    tables.forEach((t) => t.guests.forEach((g) => s.add(g.toLowerCase())));
    return s;
  }, [tables]);

  const seatedCount = useMemo(
    () => tables.reduce((s, t) => s + t.guests.length, 0),
    [tables]
  );

  const unseatedGuests = useMemo(() => {
    const q = guestSearch.trim().toLowerCase();
    return eventGuests.filter((g) => {
      if (g.status === 'declined') return false;
      if (seatedNamesSet.has(g.name.toLowerCase())) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        (g.group ?? '').toLowerCase().includes(q) ||
        g.meal.toLowerCase().includes(q)
      );
    });
  }, [eventGuests, seatedNamesSet, guestSearch]);

  // Pointer drag handling
  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      let x = ((e.clientX - rect.left) / rect.width) * 100;
      let y = ((e.clientY - rect.top) / rect.height) * 100;
      if (snapToGrid) {
        x = Math.round(x / 2) * 2;
        y = Math.round(y / 2) * 2;
      }
      x = Math.max(4, Math.min(96, x));
      y = Math.max(4, Math.min(96, y));

      if (dragging.kind === 'table') {
        setTables((prev) => prev.map((t) => (t.id === dragging.id ? { ...t, x, y } : t)));
      } else {
        setElements((prev) => prev.map((el) => (el.id === dragging.id ? { ...el, x, y } : el)));
      }
    },
    [dragging, snapToGrid]
  );

  const handleCanvasPointerUp = useCallback(() => {
    setDragging(null);
  }, []);

  // Mutators
  const updateSelectedTable = (patch: Partial<FloorTable>) => {
    if (!selectedTable) return;
    setTables((prev) => prev.map((t) => (t.id === selectedTable.id ? { ...t, ...patch } : t)));
  };

  const updateSelectedElement = (patch: Partial<FloorElement>) => {
    if (!selectedElement) return;
    setElements((prev) => prev.map((el) => (el.id === selectedElement.id ? { ...el, ...patch } : el)));
  };

  const handleAddTable = (shape: TableShape) => {
    const num = tables.length + 1;
    const seats = shape === 'sweetheart' ? 2 : shape === 'cocktail' ? 4 : shape === 'rectangle' ? 12 : 8;
    const nt: FloorTable = {
      id: `tbl-${Date.now()}`,
      name: shape === 'sweetheart' ? 'Sweetheart Table' : shape === 'cocktail' ? `Highboy ${num}` : `Table ${num}`,
      shape,
      seats,
      x: 50,
      y: 50,
      guests: [],
      rotation: 0,
      color: shape === 'sweetheart' ? '#ec4899' : '#6366f1',
    };
    setTables((prev) => [...prev, nt]);
    setSelectedKind('table');
    setSelectedId(nt.id);
    setInspectorTab('properties');
    addToast(`Added ${nt.name}`, 'success');
  };

  const handleAddElement = (preset: (typeof ELEMENT_PALETTE)[number]) => {
    const ne: FloorElement = {
      id: `el-${Date.now()}`,
      type: preset.type,
      label: preset.label,
      x: 50,
      y: 50,
      width: preset.w,
      height: preset.h,
      rotation: 0,
      color: preset.color,
    };
    setElements((prev) => [...prev, ne]);
    setSelectedKind('element');
    setSelectedId(ne.id);
    setInspectorTab('properties');
    addToast(`Added ${preset.label} to canvas`, 'success');
  };

  const handleDuplicateSelected = () => {
    if (selectedTable) {
      const copy: FloorTable = {
        ...selectedTable,
        id: `tbl-${Date.now()}`,
        name: `${selectedTable.name} Copy`,
        x: Math.min(92, selectedTable.x + 6),
        y: Math.min(92, selectedTable.y + 6),
        guests: [],
      };
      setTables((prev) => [...prev, copy]);
      setSelectedKind('table');
      setSelectedId(copy.id);
      addToast(`Duplicated ${selectedTable.name}`, 'info');
    } else if (selectedElement) {
      const copy: FloorElement = {
        ...selectedElement,
        id: `el-${Date.now()}`,
        label: `${selectedElement.label} Copy`,
        x: Math.min(92, selectedElement.x + 6),
        y: Math.min(92, selectedElement.y + 6),
      };
      setElements((prev) => [...prev, copy]);
      setSelectedKind('element');
      setSelectedId(copy.id);
      addToast(`Duplicated ${selectedElement.label}`, 'info');
    }
  };

  const handleDeleteSelected = () => {
    if (selectedTable) {
      setTables((prev) => prev.filter((t) => t.id !== selectedTable.id));
      setSelectedId(null);
      setSelectedKind(null);
      addToast(`Removed ${selectedTable.name}`, 'info');
    } else if (selectedElement) {
      setElements((prev) => prev.filter((el) => el.id !== selectedElement.id));
      setSelectedId(null);
      setSelectedKind(null);
      addToast(`Removed ${selectedElement.label}`, 'info');
    }
  };

  const handleAssignGuestToTable = (guestName: string, tableId: string) => {
    const clean = guestName.trim();
    if (!clean) return;
    const target = tables.find((t) => t.id === tableId);
    if (!target) return;
    if (target.guests.length >= target.seats) {
      addToast(`${target.name} is already at capacity (${target.seats} seats).`, 'warning');
      return;
    }
    setTables((prev) =>
      prev.map((t) => {
        const without = t.guests.filter((g) => g.toLowerCase() !== clean.toLowerCase());
        return t.id === tableId ? { ...t, guests: [...without, clean] } : { ...t, guests: without };
      })
    );
  };

  const handleRemoveGuestFromTable = (guestName: string, tableId: string) => {
    setTables((prev) =>
      prev.map((t) =>
        t.id === tableId ? { ...t, guests: t.guests.filter((g) => g !== guestName) } : t
      )
    );
  };

  const handleAutoSeat = () => {
    if (unseatedGuests.length === 0) {
      addToast('All active guests are already seated!', 'info');
      return;
    }
    // Sort unseated by group so party groups stay together
    const queue = [...unseatedGuests].sort((a, b) => (a.group ?? '').localeCompare(b.group ?? ''));
    let seatedCounter = 0;

    setTables((prev) =>
      prev.map((tbl) => {
        if (tbl.guests.length >= tbl.seats || queue.length === 0) return tbl;
        const copy = [...tbl.guests];
        while (copy.length < tbl.seats && queue.length > 0) {
          const next = queue.shift();
          if (next) {
            copy.push(next.name);
            seatedCounter += 1;
          }
        }
        return { ...tbl, guests: copy };
      })
    );

    if (seatedCounter > 0) {
      addToast(`Auto-seated ${seatedCounter} guests grouped by party!`, 'success');
    } else {
      addToast('No open seats remaining. Add a table or raise capacity.', 'warning');
    }
  };

  const applyPreset = (preset: RoomPreset) => {
    setRoomName(preset.roomName);
    setRoomWidthFt(preset.roomWidthFt);
    setRoomLengthFt(preset.roomLengthFt);
    setTables(preset.tables.map((t) => ({ ...t, guests: [...t.guests] })));
    setElements(preset.elements.map((el) => ({ ...el })));
    if (preset.tables[0]) {
      setSelectedKind('table');
      setSelectedId(preset.tables[0].id);
    }
    setStudioTab('canvas');
    addToast(`Applied "${preset.label}" layout preset`, 'success');
  };

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      eventId,
      roomName,
      roomTheme,
      roomWidthFt,
      roomLengthFt,
      snapToGrid,
      tables,
      elements,
    };
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(localKey, JSON.stringify(payload));
      }
      if (demoMode) {
        addToast('Floor plan saved to Demo Sandbox!', 'success');
        return;
      }
      const headers = await getAuthHeaders();
      if (!headers.Authorization) {
        addToast('Floor plan cached locally.', 'info');
        return;
      }
      const res = await fetch('/api/floor-plan', {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'Failed to save to database.', 'error');
        return;
      }
      addToast('Floor plan & seating synced to Upque cloud!', 'success');
    } catch {
      addToast('Error saving floor plan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePrintLayout = () => {
    const win = window.open('', '_blank', 'width=1024,height=780');
    if (!win) {
      addToast('Allow pop-ups to print floor plan & seating chart.', 'warning');
      return;
    }

    const tableNodesSvg = tables
      .map((t) => {
        const fill = escapeHtml(t.color || '#6366f1');
        return `<g transform="translate(${t.x * 8}, ${t.y * 5}) rotate(${t.rotation || 0})">
          <circle r="24" fill="${fill}22" stroke="${fill}" stroke-width="2" />
          <text y="-2" text-anchor="middle" font-size="9" font-weight="bold" fill="#111827">${escapeHtml(t.name)}</text>
          <text y="10" text-anchor="middle" font-size="8" fill="#4b5563">${t.guests.length}/${t.seats}</text>
        </g>`;
      })
      .join('');

    const elementNodesSvg = elements
      .map((el) => {
        const w = el.width * 8;
        const h = el.height * 5;
        const x = el.x * 8 - w / 2;
        const y = el.y * 5 - h / 2;
        const stroke = escapeHtml(el.color || '#6366f1');
        return `<g>
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${stroke}18" stroke="${stroke}" stroke-dasharray="4 3" stroke-width="1.5" />
          <text x="${el.x * 8}" y="${el.y * 5 + 3}" text-anchor="middle" font-size="9" font-weight="bold" fill="#111827">${escapeHtml(el.label)}</text>
        </g>`;
      })
      .join('');

    const matrixHtml = tables
      .map(
        (t) => `<div class="card">
          <h3>${escapeHtml(t.name)} <span>(${t.guests.length}/${t.seats} seats • ${escapeHtml(t.shape)})</span></h3>
          <ul>${
            t.guests.length === 0
              ? '<li class="empty">No guests assigned</li>'
              : t.guests.map((g) => `<li>${escapeHtml(g)}</li>`).join('')
          }</ul>
        </div>`
      )
      .join('');

    win.document.write(`<!doctype html><html><head><title>${escapeHtml(activeEvent?.name ?? 'Event')} — Floor Plan</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 28px; color: #111827; }
        h1 { margin: 0 0 4px; font-size: 20px; }
        .sub { margin: 0 0 18px; color: #4b5563; font-size: 12px; }
        svg { width: 100%; height: auto; border: 1px solid #d1d5db; border-radius: 12px; background: #fafafa; margin-bottom: 24px; }
        .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .card { border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px; break-inside: avoid; }
        .card h3 { margin: 0 0 8px; font-size: 13px; }
        .card h3 span { font-weight: normal; color: #6b7280; font-size: 11px; }
        .card ul { margin: 0; padding-left: 16px; font-size: 11px; line-height: 1.6; }
        .card .empty { color: #9ca3af; list-style: none; padding-left: 0; }
      </style></head><body>
      <h1>${escapeHtml(activeEvent?.name ?? 'Event')} — ${escapeHtml(roomName)}</h1>
      <p class="sub">${roomWidthFt} ft × ${roomLengthFt} ft • ${tables.length} Tables • ${seatedCount} / ${totalSeats} Seats Assigned</p>
      <svg viewBox="0 0 800 500">${elementNodesSvg}${tableNodesSvg}</svg>
      <div class="grid">${matrixHtml}</div>
      <script>window.onload = () => window.print();</script></body></html>`);
    win.document.close();
  };

  const handleEventSwitch = (nextId: string) => {
    setActiveEventId(nextId);
    if (routeEventId) {
      router.push(`/dashboard/events/${nextId}/floor-plan`);
    }
  };

  const themeCfg = THEME_STYLES[roomTheme];

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-10">
      <DashboardSectionHeader
        icon={LayoutGrid}
        iconColor="text-indigo-400"
        title="Floor Plan & Seating Studio"
        subtitle={`${activeEvent?.name ?? 'Active Event'} • ${roomName} (${roomWidthFt}×${roomLengthFt} ft) • ${seatedCount}/${totalSeats} seats assigned`}
        badge={`${unseatedGuests.length} Unseated`}
        actions={
          <>
            {events.length > 1 && (
              <select
                value={eventId}
                onChange={(e) => handleEventSwitch(e.target.value)}
                className="bg-[#0b0b10] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-200 focus:outline-none max-w-[180px]"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>{ev.name}</option>
                ))}
              </select>
            )}
            <button
              onClick={handleAutoSeat}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-colors"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Auto-Seat ({unseatedGuests.length})
            </button>
            <button
              onClick={handlePrintLayout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b0b10] hover:bg-white/5 border border-white/10 text-zinc-200 text-xs font-bold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export / Print PDF
            </button>
            <button
              onClick={() => void handleSave()}
              disabled={saving}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-500/25 disabled:opacity-60 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving…' : 'Save Layout'}
            </button>
          </>
        }
        tabs={[
          { id: 'canvas', label: 'Interactive Canvas', icon: LayoutGrid },
          { id: 'matrix', label: 'Seating Matrix', icon: Users, badge: tables.length },
          { id: 'room', label: 'Room & Presets', icon: Settings2 },
        ]}
        activeTab={studioTab}
        onTabChange={setStudioTab}
        tabRight={
          <Link
            href={`/dashboard/events/${eventId}/guests`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-indigo-300 hover:text-white bg-indigo-500/10 border border-indigo-500/25 transition-colors"
          >
            Guest Roster <ExternalLink className="w-3 h-3" />
          </Link>
        }
      />

      {loading ? (
        <div className="bg-[#0b0b10] border border-white/10 rounded-2xl py-16 text-center text-xs text-zinc-400">
          Loading venue floor plan &amp; event roster…
        </div>
      ) : studioTab === 'canvas' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Canvas Area */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-3">
            {/* Compact Canvas Toolbar */}
            <div className="bg-[#0b0b10] border border-white/10 rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => handleAddTable('round')}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-200 text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Round
                </button>
                <button
                  onClick={() => handleAddTable('rectangle')}
                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Banquet
                </button>
                <button
                  onClick={() => handleAddTable('cocktail')}
                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Highboy
                </button>
                <button
                  onClick={() => handleAddTable('sweetheart')}
                  className="px-2.5 py-1.5 rounded-lg bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/25 text-pink-200 text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Sweetheart
                </button>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const preset = ELEMENT_PALETTE.find((p) => p.type === e.target.value);
                    if (preset) handleAddElement(preset);
                    e.target.value = '';
                  }}
                  className="bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-bold text-zinc-200 focus:outline-none"
                >
                  <option value="" disabled>+ Add Zone / Element…</option>
                  {ELEMENT_PALETTE.map((p) => (
                    <option key={p.type} value={p.type}>{p.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSnapToGrid((s) => !s)}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                    snapToGrid ? 'bg-indigo-500/20 border-indigo-400/40 text-indigo-200' : 'bg-white/5 border-white/10 text-zinc-400'
                  }`}
                >
                  Snap 2%
                </button>
                <button
                  onClick={() => setShowGrid((g) => !g)}
                  className={`p-1.5 rounded-lg border transition-colors ${
                    showGrid ? 'bg-white/10 border-white/20 text-white' : 'bg-white/5 border-white/10 text-zinc-500'
                  }`}
                  title="Toggle Grid"
                >
                  <Grid className="w-3.5 h-3.5" />
                </button>
                <div className="flex items-center bg-black/50 border border-white/10 rounded-lg p-0.5">
                  <button onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(1)))} className="p-1 text-zinc-400 hover:text-white"><ZoomOut className="w-3.5 h-3.5" /></button>
                  <span className="px-1.5 text-[11px] font-bold text-zinc-300">{Math.round(zoom * 100)}%</span>
                  <button onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(1)))} className="p-1 text-zinc-400 hover:text-white"><ZoomIn className="w-3.5 h-3.5" /></button>
                  <button onClick={() => setZoom(1)} className="p-1 text-zinc-400 hover:text-white" title="Reset Zoom"><Maximize2 className="w-3 h-3" /></button>
                </div>
              </div>
            </div>

            {/* Interactive Floor Canvas */}
            <div className="bg-[#0b0b10] border border-white/10 rounded-2xl p-3 overflow-auto">
              <div
                ref={canvasRef}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerLeave={handleCanvasPointerUp}
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top center',
                  backgroundImage: showGrid ? themeCfg.grid : undefined,
                  backgroundSize: showGrid ? '24px 24px' : undefined,
                }}
                className={`relative w-full min-w-[640px] aspect-[16/10] rounded-xl border select-none overflow-hidden transition-transform ${themeCfg.canvas}`}
              >
                {/* Room Dimensions Watermark */}
                <div className="absolute top-2.5 left-3 z-0 pointer-events-none">
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-60 text-zinc-400">
                    {roomName} • {roomWidthFt} ft × {roomLengthFt} ft
                  </span>
                </div>

                {/* Room Elements */}
                {elements.map((el) => {
                  const isSelected = selectedKind === 'element' && selectedId === el.id;
                  const accent = el.color || '#6366f1';
                  return (
                    <div
                      key={el.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedKind('element');
                        setSelectedId(el.id);
                        setDragging({ kind: 'element', id: el.id });
                        setInspectorTab('properties');
                      }}
                      style={{
                        left: `${el.x}%`,
                        top: `${el.y}%`,
                        width: `${el.width}%`,
                        height: `${el.height}%`,
                        transform: `translate(-50%, -50%) rotate(${el.rotation ?? 0}deg)`,
                        borderColor: isSelected ? '#ffffff' : accent,
                        backgroundColor: `${accent}20`,
                      }}
                      className={`absolute rounded-xl border-2 border-dashed flex items-center justify-center text-center px-2 cursor-move transition-shadow ${
                        isSelected ? 'ring-2 ring-white/60 shadow-lg z-20' : 'z-10 hover:brightness-125'
                      }`}
                    >
                      <span className={`text-[10px] font-black uppercase tracking-wider leading-tight ${themeCfg.text}`}>
                        {el.label}
                      </span>
                    </div>
                  );
                })}

                {/* Tables */}
                {tables.map((tbl) => {
                  const isSelected = selectedKind === 'table' && selectedId === tbl.id;
                  const isFull = tbl.guests.length >= tbl.seats;
                  const accent = tbl.color || '#6366f1';
                  const sizeClasses =
                    tbl.shape === 'rectangle'
                      ? 'w-24 h-12 rounded-xl'
                      : tbl.shape === 'sweetheart'
                      ? 'w-16 h-10 rounded-full'
                      : tbl.shape === 'cocktail'
                      ? 'w-12 h-12 rounded-full'
                      : tbl.shape === 'lounge'
                      ? 'w-24 h-16 rounded-2xl'
                      : 'w-16 h-16 rounded-full';

                  return (
                    <div
                      key={tbl.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedKind('table');
                        setSelectedId(tbl.id);
                        setDragging({ kind: 'table', id: tbl.id });
                      }}
                      style={{
                        left: `${tbl.x}%`,
                        top: `${tbl.y}%`,
                        transform: `translate(-50%, -50%) rotate(${tbl.rotation}deg)`,
                        borderColor: isSelected ? '#ffffff' : isFull ? '#10b981' : accent,
                        backgroundColor: isSelected ? `${accent}45` : `${accent}22`,
                      }}
                      className={`absolute border-2 flex flex-col items-center justify-center cursor-move transition-shadow ${sizeClasses} ${
                        isSelected ? 'ring-2 ring-indigo-300 shadow-xl z-30' : 'z-20 hover:scale-105'
                      }`}
                    >
                      <span className={`text-[10px] font-black leading-tight text-center px-1 truncate max-w-full ${themeCfg.text}`}>
                        {tbl.name}
                      </span>
                      <span className="text-[9px] font-bold text-zinc-300 bg-black/50 px-1.5 py-0.5 rounded-full mt-0.5">
                        {tbl.guests.length}/{tbl.seats}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Condensed Properties & Guest Seating Inspector */}
          <div className="lg:col-span-4 xl:col-span-3 bg-[#0b0b10] border border-white/10 rounded-2xl p-4 flex flex-col gap-3 max-h-[680px]">
            <div className="grid grid-cols-2 gap-1 bg-black/40 border border-white/10 p-1 rounded-xl">
              <button
                onClick={() => setInspectorTab('properties')}
                className={`py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  inspectorTab === 'properties'
                    ? 'bg-indigo-600/25 border border-indigo-400/50 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Inspector
              </button>
              <button
                onClick={() => setInspectorTab('guests')}
                className={`py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  inspectorTab === 'guests'
                    ? 'bg-indigo-600/25 border border-indigo-400/50 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Guests ({unseatedGuests.length})
              </button>
            </div>

            {inspectorTab === 'properties' ? (
              selectedTable ? (
                <div className="space-y-3 overflow-y-auto pr-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Selected Table</span>
                    <div className="flex items-center gap-1">
                      <button onClick={handleDuplicateSelected} className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white" title="Duplicate"><Copy className="w-3.5 h-3.5" /></button>
                      <button onClick={handleDeleteSelected} className="p-1.5 rounded-lg hover:bg-rose-500/15 text-zinc-400 hover:text-rose-400" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">Table Name</label>
                    <input
                      type="text"
                      value={selectedTable.name}
                      onChange={(e) => updateSelectedTable({ name: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">Shape</label>
                      <select
                        value={selectedTable.shape}
                        onChange={(e) => updateSelectedTable({ shape: e.target.value as TableShape })}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-zinc-200 focus:outline-none"
                      >
                        <option value="round">Round</option>
                        <option value="rectangle">Banquet</option>
                        <option value="cocktail">Highboy</option>
                        <option value="sweetheart">Sweetheart</option>
                        <option value="lounge">Lounge Pod</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">Seats (1–40)</label>
                      <input
                        type="number"
                        min={1}
                        max={40}
                        value={selectedTable.seats}
                        onChange={(e) => updateSelectedTable({ seats: Math.max(1, Math.min(40, Number(e.target.value) || 1)) })}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-500 mb-1">
                      <span className="flex items-center gap-1"><RotateCw className="w-3 h-3" /> Rotation</span>
                      <span>{selectedTable.rotation}°</span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={5}
                      value={selectedTable.rotation}
                      onChange={(e) => updateSelectedTable({ rotation: Number(e.target.value) })}
                      className="w-full accent-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1.5">Accent Color</label>
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_SWATCHES.map((c) => (
                        <button
                          key={c}
                          onClick={() => updateSelectedTable({ color: c })}
                          style={{ backgroundColor: c }}
                          className={`w-6 h-6 rounded-lg border-2 ${selectedTable.color === c ? 'border-white scale-110' : 'border-transparent'}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-zinc-400">
                        Seated Guests ({selectedTable.guests.length}/{selectedTable.seats})
                      </span>
                      <button
                        onClick={() => setInspectorTab('guests')}
                        className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300"
                      >
                        + Assign
                      </button>
                    </div>
                    {selectedTable.guests.length === 0 ? (
                      <p className="text-[11px] text-zinc-500">No guests seated here yet.</p>
                    ) : (
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {selectedTable.guests.map((gName) => (
                          <div key={gName} className="flex items-center justify-between bg-black/40 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs">
                            <span className="text-zinc-200 truncate">{gName}</span>
                            <button
                              onClick={() => handleRemoveGuestFromTable(gName, selectedTable.id)}
                              className="text-zinc-500 hover:text-rose-400 ml-2"
                              title="Unseat"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : selectedElement ? (
                <div className="space-y-3 overflow-y-auto pr-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Room Element</span>
                    <div className="flex items-center gap-1">
                      <button onClick={handleDuplicateSelected} className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white" title="Duplicate"><Copy className="w-3.5 h-3.5" /></button>
                      <button onClick={handleDeleteSelected} className="p-1.5 rounded-lg hover:bg-rose-500/15 text-zinc-400 hover:text-rose-400" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">Zone Label</label>
                    <input
                      type="text"
                      value={selectedElement.label}
                      onChange={(e) => updateSelectedElement({ label: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">Width (%)</label>
                      <input
                        type="number"
                        min={4}
                        max={85}
                        value={selectedElement.width}
                        onChange={(e) => updateSelectedElement({ width: Math.max(4, Math.min(85, Number(e.target.value) || 10)) })}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">Depth (%)</label>
                      <input
                        type="number"
                        min={4}
                        max={85}
                        value={selectedElement.height}
                        onChange={(e) => updateSelectedElement({ height: Math.max(4, Math.min(85, Number(e.target.value) || 10)) })}
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-500 mb-1">
                      <span>Rotation</span>
                      <span>{selectedElement.rotation ?? 0}°</span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={5}
                      value={selectedElement.rotation ?? 0}
                      onChange={(e) => updateSelectedElement({ rotation: Number(e.target.value) })}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1.5">Zone Accent</label>
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_SWATCHES.map((c) => (
                        <button
                          key={c}
                          onClick={() => updateSelectedElement({ color: c })}
                          style={{ backgroundColor: c }}
                          className={`w-6 h-6 rounded-lg border-2 ${selectedElement.color === c ? 'border-white scale-110' : 'border-transparent'}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center space-y-2 text-xs text-zinc-500">
                  <Sparkles className="w-5 h-5 text-indigo-400 mx-auto" />
                  <p>Click any table or room zone on the canvas to customize size, rotation, color, and seating.</p>
                </div>
              )
            ) : (
              /* Guests Assignment Panel */
              <div className="flex flex-col gap-2.5 overflow-hidden flex-1">
                <div className="text-[11px] font-semibold text-zinc-400">
                  Assigning to:{' '}
                  <span className="text-white font-bold">
                    {selectedTable ? `${selectedTable.name} (${selectedTable.guests.length}/${selectedTable.seats})` : 'Select a table first'}
                  </span>
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={guestSearch}
                    onChange={(e) => setGuestSearch(e.target.value)}
                    placeholder="Filter unseated guests…"
                    className="w-full bg-black/50 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none"
                  />
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={manualGuestName}
                    onChange={(e) => setManualGuestName(e.target.value)}
                    placeholder="Quick seat name…"
                    className="flex-1 bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                  />
                  <button
                    onClick={() => {
                      if (!selectedTable || !manualGuestName.trim()) return;
                      handleAssignGuestToTable(manualGuestName, selectedTable.id);
                      setManualGuestName('');
                    }}
                    disabled={!selectedTable || !manualGuestName.trim()}
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold disabled:opacity-40"
                  >
                    Seat
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                  {unseatedGuests.length === 0 ? (
                    <p className="py-8 text-center text-xs text-zinc-500">All matching guests are seated.</p>
                  ) : (
                    unseatedGuests.map((g) => (
                      <div key={g.id} className="flex items-center justify-between bg-black/40 border border-white/5 rounded-xl px-2.5 py-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-bold text-zinc-200 truncate">{g.name}</p>
                          <p className="text-[10px] text-zinc-500 capitalize">
                            {g.meal} {g.group ? `• ${g.group}` : ''}
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            if (!selectedTable) {
                              addToast('Click a table on the canvas first.', 'info');
                              return;
                            }
                            handleAssignGuestToTable(g.name, selectedTable.id);
                          }}
                          className="px-2 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-500/30 text-indigo-200 text-[11px] font-bold flex items-center gap-1 shrink-0"
                        >
                          <UserPlus className="w-3 h-3" /> Seat
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : studioTab === 'matrix' ? (
        /* Seating Matrix Tab */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {tables.map((t) => (
            <div key={t.id} className="bg-[#0b0b10] border border-white/10 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-white">{t.name}</h3>
                  <p className="text-[11px] text-zinc-500 capitalize">{t.shape} • {t.guests.length} / {t.seats} filled</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedKind('table');
                    setSelectedId(t.id);
                    setStudioTab('canvas');
                    setInspectorTab('guests');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-indigo-300"
                >
                  Edit on Canvas
                </button>
              </div>
              <div className="space-y-1.5">
                {t.guests.length === 0 ? (
                  <p className="text-xs text-zinc-600 italic">Open table — use Auto-Seat or click Edit on Canvas</p>
                ) : (
                  t.guests.map((gName) => (
                    <div key={gName} className="flex items-center justify-between bg-black/40 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs">
                      <span className="text-zinc-200">{gName}</span>
                      <button
                        onClick={() => handleRemoveGuestFromTable(gName, t.id)}
                        className="text-zinc-500 hover:text-rose-400"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Room & Presets Tab */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 bg-[#0b0b10] border border-white/10 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <Palette className="w-4 h-4 text-indigo-400" /> Room Dimensions &amp; Canvas Theme
            </h2>
            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">Room / Ballroom Name</label>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">Width (ft)</label>
                <input
                  type="number"
                  min={15}
                  max={500}
                  value={roomWidthFt}
                  onChange={(e) => setRoomWidthFt(Math.max(15, Math.min(500, Number(e.target.value) || 60)))}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">Length (ft)</label>
                <input
                  type="number"
                  min={15}
                  max={500}
                  value={roomLengthFt}
                  onChange={(e) => setRoomLengthFt(Math.max(15, Math.min(500, Number(e.target.value) || 50)))}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-2">Blueprint Theme</label>
              <div className="grid grid-cols-3 gap-2">
                {(['obsidian', 'blueprint', 'ivory'] as const).map((th) => (
                  <button
                    key={th}
                    onClick={() => setRoomTheme(th)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold capitalize border transition-all ${
                      roomTheme === th
                        ? 'bg-indigo-600/25 border-indigo-400/60 text-white'
                        : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {th}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#0b0b10] border border-white/10 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" /> Venue Layout Presets
            </h2>
            <p className="text-xs text-zinc-400">
              Load a balanced production layout template and adjust tables to match your venue dimensions.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ROOM_PRESETS.map((preset) => (
                <div key={preset.id} className="bg-black/40 border border-white/10 rounded-xl p-3.5 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-black text-white">{preset.label}</h3>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      {preset.roomWidthFt}×{preset.roomLengthFt} ft • {preset.tables.length} tables • {preset.elements.length} zones
                    </p>
                  </div>
                  <button
                    onClick={() => applyPreset(preset)}
                    className="w-full py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/30 text-indigo-200 text-xs font-bold transition-colors"
                  >
                    Apply Preset
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
