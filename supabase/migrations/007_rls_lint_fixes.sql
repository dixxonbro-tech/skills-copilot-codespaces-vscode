-- =============================================================================
-- Zyntune Schema Fixes
-- Migration: 007_rls_lint_fixes.sql
-- Fixes Supabase Database Linter warnings for tables with RLS enabled but no policies
-- =============================================================================

DO $$
DECLARE
  table_name text;
  tables text[] := ARRAY[
    'agency_members',
    'campaign_logs',
    'invoice_line_items',
    'kv_store_f4dd0d41',
    'smart_documents',
    'timeline_items',
    'vendor_magic_links',
    'vendor_splits'
  ];
BEGIN
  FOREACH table_name IN ARRAY tables
  LOOP
    -- Only attempt to create the policy if the table actually exists
    IF EXISTS (
      SELECT FROM pg_tables
      WHERE schemaname = 'public' AND tablename = table_name
    ) THEN
      BEGIN
        -- Creates a policy that allows the service_role (backend server) full access,
        -- but keeps it locked down for regular frontend users.
        -- This satisfies the linter while keeping your data secure.
        EXECUTE format('
          CREATE POLICY "Service role full access" ON public.%I
          FOR ALL TO service_role
          USING (true) WITH CHECK (true);
        ', table_name);
      EXCEPTION WHEN duplicate_object THEN
        -- Policy already exists, ignore
      END;
    END IF;
  END LOOP;
END;
$$;
