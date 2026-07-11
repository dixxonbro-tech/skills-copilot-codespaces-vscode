-- =============================================================================
-- Zyntune RLS Performance Fixes
-- Migration: 010_rls_performance_fixes.sql
-- Fixes Supabase Database Linter warnings for auth.uid() initplans
-- =============================================================================

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Agency owner full access" ON public.agencies;
CREATE POLICY "Agency owner full access"
  ON agencies FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Agency settings owner access" ON public.agency_settings;
CREATE POLICY "Agency settings owner access"
  ON agency_settings FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Event owner access" ON public.events;
CREATE POLICY "Event owner access"
  ON events FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Task owner access" ON public.event_tasks;
CREATE POLICY "Task owner access"
  ON event_tasks FOR ALL USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Vendor owner access" ON public.vendors;
CREATE POLICY "Vendor owner access"
  ON vendors FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Activity log owner access" ON public.activity_log;
CREATE POLICY "Activity log owner access"
  ON activity_log FOR SELECT USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Activity log insert" ON public.activity_log;
CREATE POLICY "Activity log insert"
  ON activity_log FOR INSERT WITH CHECK ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Ledger owner access" ON public.ledger_items;
CREATE POLICY "Ledger owner access"
  ON ledger_items FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Document owner access" ON public.documents;
CREATE POLICY "Document owner access"
  ON documents FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Inventory owner access" ON public.inventory_items;
CREATE POLICY "Inventory owner access"
  ON inventory_items FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Decor kit owner access" ON public.decor_kits;
CREATE POLICY "Decor kit owner access"
  ON decor_kits FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Contract owner access" ON public.contracts;
CREATE POLICY "Contract owner access"
  ON contracts FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "CRM contact owner access" ON public.crm_contacts;
CREATE POLICY "CRM contact owner access"
  ON crm_contacts FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Booking lead owner access" ON public.booking_leads;
CREATE POLICY "Booking lead owner access"
  ON booking_leads FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Support ticket owner access" ON public.support_tickets;
CREATE POLICY "Support ticket owner access"
  ON support_tickets FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Support message access" ON public.support_messages;
CREATE POLICY "Support message access"
  ON support_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM support_tickets
      WHERE support_tickets.id = support_messages.ticket_id
        AND support_tickets.owner_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Support message insert" ON public.support_messages;
CREATE POLICY "Support message insert"
  ON support_messages FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM support_tickets
      WHERE support_tickets.id = ticket_id
        AND support_tickets.owner_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Staff owner access" ON public.staff;
CREATE POLICY "Staff owner access"
  ON staff FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Staff assignment owner access" ON public.event_staff_assignments;
CREATE POLICY "Staff assignment owner access"
  ON event_staff_assignments FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Event vendor owner access" ON public.event_vendors;
CREATE POLICY "Event vendor owner access"
  ON event_vendors FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Timeline owner access" ON public.event_timeline;
CREATE POLICY "Timeline owner access"
  ON event_timeline FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Setlist owner access" ON public.dj_setlists;
CREATE POLICY "Setlist owner access"
  ON dj_setlists FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Track owner access" ON public.dj_tracks;
CREATE POLICY "Track owner access"
  ON dj_tracks FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Template owner access" ON public.templates;
CREATE POLICY "Template owner access"
  ON templates FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Event guests owner access" ON public.event_guests;
CREATE POLICY "Event guests owner access"
  ON event_guests FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Music requests owner access" ON public.music_requests;
CREATE POLICY "Music requests owner access"
  ON music_requests FOR ALL USING ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Vendor reviews owner access" ON public.vendor_reviews;
CREATE POLICY "Vendor reviews owner access"
  ON vendor_reviews FOR ALL USING ((select auth.uid()) = owner_id);

