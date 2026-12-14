/**
 * hooks/useDocuments.ts
 * React hook for document data from Supabase.
 * Falls back to mock data when unauthenticated.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBDocument } from '@/lib/db/documents';

// ── UI-shaped document ────────────────────────────────────────────────────────

export interface UIDocument {
  id: string;
  name: string;
  type: string;
  status: string;
  fileUrl: string;
  description: string;
  isStarred: boolean;
  signedAt: string | null;
  expiresAt: string | null;
  tags: string[];
  eventId: string | null;
  createdAt: string;
}

function toUI(d: DBDocument): UIDocument {
  return {
    id: d.id,
    name: d.name,
    type: d.type,
    status: d.status,
    fileUrl: d.file_url ?? '',
    description: d.description ?? '',
    isStarred: d.is_starred,
    signedAt: d.signed_at,
    expiresAt: d.expires_at,
    tags: d.tags ?? [],
    eventId: d.event_id,
    createdAt: d.created_at,
  };
}

// ── Mock fallback ─────────────────────────────────────────────────────────────

// Mock data removed

// ── Hook ──────────────────────────────────────────────────────────────────────

interface UseDocumentsReturn {
  documents: UIDocument[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addDocument: (payload: Partial<DBDocument>) => Promise<UIDocument | null>;
  updateDocument: (id: string, payload: Partial<DBDocument>) => Promise<void>;
  removeDocument: (id: string) => Promise<void>;
  toggleStar: (id: string) => Promise<void>;
}

export function useDocuments(docType?: string): UseDocumentsReturn {
  const [documents, setDocuments] = useState<UIDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();

      if (!session) {
        setDocuments([]);
        return;
      }

      const url = docType ? `/api/documents?type=${docType}` : '/api/documents';
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const dbDocs: DBDocument[] = json.documents ?? [];

      if (dbDocs.length === 0) {
        setDocuments([]);
      } else {
        setDocuments(dbDocs.map(toUI));
      }
    } catch (err) {
      console.error('[useDocuments]', err);
      setError('Failed to load documents. Showing demo data.');
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  }, [docType]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void load();
    });
    return () => { cancelled = true; };
  }, [load]);

  const addDocument = useCallback(async (payload: Partial<DBDocument>): Promise<UIDocument | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const { document } = await res.json();
      const ui = toUI(document as DBDocument);
      setDocuments(prev => [ui, ...prev]);
      return ui;
    } catch (err) {
      console.error('[useDocuments.addDocument]', err);
      return null;
    }
  }, []);

  const updateDocument = useCallback(async (id: string, payload: Partial<DBDocument>) => {
    setDocuments(prev => prev.map(d => d.id === id ? { ...d, ...payload } as UIDocument : d));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/documents', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ id, ...payload }),
      });
    } catch (err) {
      console.error('[useDocuments.updateDocument]', err);
      load();
    }
  }, [load]);

  const removeDocument = useCallback(async (id: string) => {
    setDocuments(prev => prev.filter(d => d.id !== id));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch(`/api/documents?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
    } catch (err) {
      console.error('[useDocuments.removeDocument]', err);
      load();
    }
  }, [load]);

  const toggleStar = useCallback(async (id: string) => {
    const doc = documents.find(d => d.id === id);
    if (!doc) return;
    const newStarred = !doc.isStarred;
    setDocuments(prev => prev.map(d => d.id === id ? { ...d, isStarred: newStarred } : d));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/documents', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ id, is_starred: newStarred }),
      });
    } catch (err) {
      console.error('[useDocuments.toggleStar]', err);
      load();
    }
  }, [documents, load]);

  return { documents, loading, error, refresh: load, addDocument, updateDocument, removeDocument, toggleStar };
}
