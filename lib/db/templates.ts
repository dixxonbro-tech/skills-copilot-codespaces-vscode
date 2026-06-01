/**
 * lib/db/templates.ts
 * Typed query helpers for the `templates` table.
 */

import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type TemplateCategory = 'wedding' | 'corporate' | 'social' | 'concert' | 'custom';
export type TemplateSource = 'custom' | 'zyntune' | 'community' | 'import';

export interface DBTemplate {
  id: string;
  owner_id: string;
  agency_id: string | null;
  name: string;
  description: string | null;
  event_type: string;
  category: TemplateCategory;
  is_premium: boolean;
  is_public: boolean;
  thumbnail_url: string | null;
  config: Record<string, unknown>;
  usage_count: number;
  source: TemplateSource;
  created_at: string;
  updated_at: string;
}

export type NewTemplate = Pick<DBTemplate, 'name'> &
  Partial<Pick<DBTemplate, 'description' | 'event_type' | 'category' | 'is_premium' | 'is_public' | 'thumbnail_url' | 'config' | 'source'>>;

// ── Queries ───────────────────────────────────────────────────────────────────

export async function fetchTemplates(category?: TemplateCategory): Promise<DBTemplate[]> {
  let query = getSupabase()
    .from('templates')
    .select('*')
    .order('usage_count', { ascending: false });

  if (category) query = query.eq('category', category);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBTemplate[];
}

export async function fetchTemplate(id: string): Promise<DBTemplate | null> {
  const { data, error } = await getSupabase()
    .from('templates')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(error.message);
  return (data ?? null) as DBTemplate | null;
}

export async function createTemplate(payload: NewTemplate): Promise<DBTemplate> {
  const { data, error } = await getSupabase()
    .from('templates')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBTemplate;
}

export async function updateTemplate(id: string, payload: Partial<DBTemplate>): Promise<DBTemplate> {
  const { data, error } = await getSupabase()
    .from('templates')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBTemplate;
}

export async function deleteTemplate(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('templates')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}
