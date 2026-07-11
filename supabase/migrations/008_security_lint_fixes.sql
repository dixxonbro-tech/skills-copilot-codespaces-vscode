-- =============================================================================
-- Zyntune Security Lint Fixes
-- Migration: 008_security_lint_fixes.sql
-- Fixes Supabase Database Linter warnings for functions and RLS policies
-- =============================================================================

-- 1. Fix "Function Search Path Mutable" for handle_new_user
ALTER FUNCTION public.handle_new_user() SET search_path = public;

-- 2. Fix "Public Can Execute SECURITY DEFINER Function"
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;

-- 3. Fix "Function Search Path Mutable" for update_updated_at
ALTER FUNCTION public.update_updated_at() SET search_path = public;

-- 4. Fix "RLS Policy Always True" for activity_log
DROP POLICY IF EXISTS "Activity log insert" ON public.activity_log;
CREATE POLICY "Activity log insert"
  ON public.activity_log FOR INSERT 
  WITH CHECK ((select auth.uid()) = owner_id);

-- 5. Fix "RLS Policy Always True" for booking_leads
DROP POLICY IF EXISTS "Public booking lead insert" ON public.booking_leads;
CREATE POLICY "Public booking lead insert"
  ON public.booking_leads FOR INSERT 
  WITH CHECK (owner_id IS NOT NULL);

-- 6. Fix "RLS Policy Always True" for support_messages
DROP POLICY IF EXISTS "Support message insert" ON public.support_messages;
CREATE POLICY "Support message insert"
  ON public.support_messages FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.support_tickets
      WHERE public.support_tickets.id = ticket_id
        AND public.support_tickets.owner_id = (select auth.uid())
    )
  );
