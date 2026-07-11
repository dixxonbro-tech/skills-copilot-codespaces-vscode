-- =============================================================================
-- Zyntune Security Lint Fixes (Part 2)
-- Migration: 009_enable_rls_lint_fixes.sql
-- Fixes "RLS Disabled in Public" for tables missing RLS entirely
-- =============================================================================

DO $$
DECLARE
  table_name text;
  tables text[] := ARRAY[
    'event_phases',
    'item_assignments',
    'ai_cues'
  ];
BEGIN
  FOREACH table_name IN ARRAY tables
  LOOP
    IF EXISTS (
      SELECT FROM pg_tables
      WHERE schemaname = 'public' AND tablename = table_name
    ) THEN
      BEGIN
        -- 1. Enable RLS (fixes the "RLS Disabled in Public" ERROR)
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', table_name);
        
        -- 2. Add a Service Role policy (prevents the "RLS Enabled No Policy" INFO/WARN)
        -- This locks the tables down from the frontend API but allows backend access.
        EXECUTE format('
          CREATE POLICY "Service role full access" ON public.%I
          FOR ALL TO service_role
          USING (true) WITH CHECK (true);
        ', table_name);
      EXCEPTION WHEN duplicate_object THEN
        -- Ignore if policy already exists
      END;
    END IF;
  END LOOP;
END;
$$;
