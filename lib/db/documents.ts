/**
 * lib/db/documents.ts
 * Typed query helpers for the `documents` table.
 */

import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type DocType = 'contract' | 'invoice' | 'proposal' | 'event_brief' | 'media' | 'other';
export type DocStatus = 'draft' | 'sent' | 'signed' | 'expired' | 'archived';

export interface DBDocument {
  id: string;
  owner_id: string;
  agency_id: string | null;
  event_id: string | null;
  name: string;
  type: DocType;
  status: DocStatus;
  file_url: string | null;
  file_size: number | null;
  mime_type: string | null;
  description: string | null;
  is_starred: boolean;
  signed_at: string | null;
  signed_by: string | null;
  expires_at: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export type NewDocument = Pick<DBDocument, 'name' | 'type'> &
  Partial<Pick<DBDocument, 'event_id' | 'status' | 'file_url' | 'file_size' | 'mime_type' | 'description' | 'expires_at' | 'tags'>>;

// ── Queries ───────────────────────────────────────────────────────────────────

export async function fetchDocuments(type?: DocType): Promise<DBDocument[]> {
  let query = getSupabase()
    .from('documents')
    .select('*')
    .order('created_at', { ascending: false });

  if (type) query = query.eq('type', type);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBDocument[];
}

export async function fetchDocument(id: string): Promise<DBDocument | null> {
  const { data, error } = await getSupabase()
    .from('documents')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(error.message);
  return (data ?? null) as DBDocument | null;
}

export async function createDocument(payload: NewDocument): Promise<DBDocument> {
  const { data, error } = await getSupabase()
    .from('documents')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBDocument;
}

export async function updateDocument(id: string, payload: Partial<DBDocument>): Promise<DBDocument> {
  const { data, error } = await getSupabase()
    .from('documents')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBDocument;
}

export async function toggleStar(id: string, starred: boolean): Promise<DBDocument> {
  return updateDocument(id, { is_starred: starred });
}

export async function deleteDocument(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('documents')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}
