/**
 * hooks/useTemplates.ts
 * React hook for template data from Supabase.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBTemplate } from '@/lib/db/templates';

export interface UITemplate {
  id: string;
  name: string;
  description: string;
  eventType: string;
  category: string;
  isPremium: boolean;
  isPublic: boolean;
  thumbnailUrl: string;
  config: Record<string, unknown>;
  usageCount: number;
  source: string;
  createdAt: string;
}

function toUI(t: DBTemplate): UITemplate {
  return {
    id: t.id, name: t.name, description: t.description ?? '', eventType: t.event_type,
    category: t.category, isPremium: t.is_premium, isPublic: t.is_public,
    thumbnailUrl: t.thumbnail_url ?? '', config: t.config ?? {}, usageCount: t.usage_count,
    source: t.source, createdAt: t.created_at,
  };
}

// Mock data removed

interface UseTemplatesReturn {
  templates: UITemplate[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addTemplate: (payload: Partial<DBTemplate>) => Promise<UITemplate | null>;
  updateTemplate: (id: string, payload: Partial<DBTemplate>) => Promise<void>;
  removeTemplate: (id: string) => Promise<void>;
}

export function useTemplates(): UseTemplatesReturn {
  const [templates, setTemplates] = useState<UITemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { setTemplates([]); return; }
      const res = await fetch('/api/templates', { headers: { Authorization: `Bearer ${session.access_token}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const db: DBTemplate[] = json.templates ?? [];
      if (db.length === 0) { setTemplates([]); }
      else { setTemplates(db.map(toUI)); }
    } catch (err) { console.error('[useTemplates]', err); setError('Failed to load templates.'); setTemplates([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addTemplate = useCallback(async (payload: Partial<DBTemplate>): Promise<UITemplate | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/templates', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(payload) });
      if (!res.ok) return null;
      const { template } = await res.json();
      const ui = toUI(template as DBTemplate);
      setTemplates(prev => [ui, ...prev]);
      return ui;
    } catch (err) { console.error('[useTemplates.addTemplate]', err); return null; }
  }, []);

  const updateTemplate = useCallback(async (id: string, payload: Partial<DBTemplate>) => {
    setTemplates(prev => prev.map(t => t.id === id ? { ...t, ...payload } as UITemplate : t));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/templates', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ id, ...payload }) });
    } catch (err) { console.error('[useTemplates.updateTemplate]', err); load(); }
  }, [load]);

  const removeTemplate = useCallback(async (id: string) => {
    setTemplates(prev => prev.filter(t => t.id !== id));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch(`/api/templates?id=${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${session.access_token}` } });
    } catch (err) { console.error('[useTemplates.removeTemplate]', err); load(); }
  }, [load]);

  return { templates, loading, error, refresh: load, addTemplate, updateTemplate, removeTemplate };
}
