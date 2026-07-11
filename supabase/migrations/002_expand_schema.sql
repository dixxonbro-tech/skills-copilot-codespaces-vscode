-- =============================================================================
-- Zyntune Schema Expansion
-- Migration: 002_expand_schema.sql
-- Run this in: Supabase Dashboard → SQL Editor
-- Adds tables for: financials, documents, inventory, contracts, CRM,
--   calendar, support, templates, staff, DJ, booking_leads
-- =============================================================================

-- =============================================================================
-- 1. LEDGER_ITEMS
--    Income/expense tracking for events and the agency
-- =============================================================================
CREATE TABLE IF NOT EXISTS ledger_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id       UUID REFERENCES agencies(id) ON DELETE CASCADE,
  event_id        UUID REFERENCES events(id) ON DELETE SET NULL,

  type            TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category        TEXT NOT NULL DEFAULT 'general',
  description     TEXT NOT NULL,
  amount          NUMERIC(12,2) NOT NULL DEFAULT 0,
  date            DATE NOT NULL DEFAULT CURRENT_DATE,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled')),
  payment_method  TEXT,
  vendor_id       UUID REFERENCES vendors(id) ON DELETE SET NULL,
  receipt_url     TEXT,
  notes           TEXT,
  is_recurring    BOOLEAN DEFAULT FALSE,
  stripe_payment_id TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE ledger_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ledger owner access"
  ON ledger_items FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_ledger_owner_date ON ledger_items(owner_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_event ON ledger_items(event_id);

CREATE TRIGGER set_updated_at_ledger_items
  BEFORE UPDATE ON ledger_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 2. DOCUMENTS
--    Contracts, invoices, proposals, event briefs, media files
-- =============================================================================
CREATE TABLE IF NOT EXISTS documents (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id       UUID REFERENCES agencies(id) ON DELETE CASCADE,
  event_id        UUID REFERENCES events(id) ON DELETE SET NULL,

  name            TEXT NOT NULL,
  type            TEXT NOT NULL DEFAULT 'other'
                    CHECK (type IN ('contract', 'invoice', 'proposal', 'event_brief', 'media', 'other')),
  status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'sent', 'signed', 'expired', 'archived')),
  file_url        TEXT,
  file_size       BIGINT,
  mime_type       TEXT,
  description     TEXT,
  is_starred      BOOLEAN DEFAULT FALSE,
  signed_at       TIMESTAMPTZ,
  signed_by       TEXT,
  expires_at      TIMESTAMPTZ,
  tags            TEXT[] DEFAULT '{}',

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Document owner access"
  ON documents FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_documents_owner_type ON documents(owner_id, type);
CREATE INDEX IF NOT EXISTS idx_documents_event ON documents(event_id);

CREATE TRIGGER set_updated_at_documents
  BEFORE UPDATE ON documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 3. INVENTORY_ITEMS
--    Equipment, decor, and supply inventory
-- =============================================================================
CREATE TABLE IF NOT EXISTS inventory_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id       UUID REFERENCES agencies(id) ON DELETE CASCADE,

  name            TEXT NOT NULL,
  sku             TEXT,
  category        TEXT NOT NULL DEFAULT 'general'
                    CHECK (category IN ('decor', 'lighting', 'audio', 'furniture', 'linens', 'tableware', 'floral', 'signage', 'general')),
  quantity         INTEGER NOT NULL DEFAULT 0,
  available_qty   INTEGER NOT NULL DEFAULT 0,
  unit_cost       NUMERIC(10,2) DEFAULT 0,
  condition       TEXT DEFAULT 'good'
                    CHECK (condition IN ('new', 'good', 'fair', 'worn', 'damaged')),
  location        TEXT,
  image_url       TEXT,
  notes           TEXT,
  low_stock_threshold INTEGER DEFAULT 5,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Inventory owner access"
  ON inventory_items FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_inventory_owner_category ON inventory_items(owner_id, category);

CREATE TRIGGER set_updated_at_inventory_items
  BEFORE UPDATE ON inventory_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 4. DECOR_KITS
--    Grouped inventory items as reusable kits
-- =============================================================================
CREATE TABLE IF NOT EXISTS decor_kits (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id       UUID REFERENCES agencies(id) ON DELETE CASCADE,

  name            TEXT NOT NULL,
  description     TEXT,
  style           TEXT,
  items           JSONB DEFAULT '[]',    -- array of { item_id, quantity }
  estimated_cost  NUMERIC(10,2) DEFAULT 0,
  image_url       TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE decor_kits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Decor kit owner access"
  ON decor_kits FOR ALL USING ((select auth.uid()) = owner_id);

CREATE TRIGGER set_updated_at_decor_kits
  BEFORE UPDATE ON decor_kits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 5. CONTRACTS
--    Contract management with signing workflow
-- =============================================================================
CREATE TABLE IF NOT EXISTS contracts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id       UUID REFERENCES agencies(id) ON DELETE CASCADE,
  event_id        UUID REFERENCES events(id) ON DELETE SET NULL,
  document_id     UUID REFERENCES documents(id) ON DELETE SET NULL,

  title           TEXT NOT NULL,
  client_name     TEXT,
  client_email    TEXT,
  status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'sent', 'viewed', 'signed', 'expired', 'cancelled')),
  total_value     NUMERIC(12,2) DEFAULT 0,
  deposit_required NUMERIC(12,2) DEFAULT 0,
  deposit_paid    BOOLEAN DEFAULT FALSE,
  signed_at       TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  signature_url   TEXT,
  terms           TEXT,
  notes           TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Contract owner access"
  ON contracts FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_contracts_owner_status ON contracts(owner_id, status);
CREATE INDEX IF NOT EXISTS idx_contracts_event ON contracts(event_id);

CREATE TRIGGER set_updated_at_contracts
  BEFORE UPDATE ON contracts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 6. CRM_CONTACTS
--    Lead and client relationship management
-- =============================================================================
CREATE TABLE IF NOT EXISTS crm_contacts (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id       UUID REFERENCES agencies(id) ON DELETE CASCADE,

  name            TEXT NOT NULL,
  email           TEXT,
  phone           TEXT,
  company         TEXT,
  type            TEXT NOT NULL DEFAULT 'lead'
                    CHECK (type IN ('lead', 'prospect', 'client', 'past_client', 'referral')),
  source          TEXT DEFAULT 'manual'
                    CHECK (source IN ('manual', 'website', 'referral', 'social', 'booking_widget', 'import')),
  score           INTEGER DEFAULT 0 CHECK (score BETWEEN 0 AND 100),
  stage           TEXT DEFAULT 'new'
                    CHECK (stage IN ('new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost')),
  event_type_interest TEXT,
  estimated_budget NUMERIC(12,2),
  notes           TEXT,
  last_contacted_at TIMESTAMPTZ,
  tags            TEXT[] DEFAULT '{}',

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE crm_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "CRM contact owner access"
  ON crm_contacts FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_crm_owner_stage ON crm_contacts(owner_id, stage);
CREATE INDEX IF NOT EXISTS idx_crm_owner_type ON crm_contacts(owner_id, type);

CREATE TRIGGER set_updated_at_crm_contacts
  BEFORE UPDATE ON crm_contacts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 7. BOOKING_LEADS
--    Public widget submissions → feeds into CRM
-- =============================================================================
CREATE TABLE IF NOT EXISTS booking_leads (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id       UUID REFERENCES agencies(id) ON DELETE CASCADE,
  owner_id        UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  name            TEXT NOT NULL,
  email           TEXT NOT NULL,
  phone           TEXT,
  event_type      TEXT,
  event_date      DATE,
  guest_count     INTEGER,
  budget_range    TEXT,
  venue           TEXT,
  message         TEXT,
  status          TEXT NOT NULL DEFAULT 'new'
                    CHECK (status IN ('new', 'contacted', 'qualified', 'converted', 'archived')),
  source          TEXT DEFAULT 'widget',
  converted_event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  converted_contact_id UUID REFERENCES crm_contacts(id) ON DELETE SET NULL,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE booking_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Booking lead owner access"
  ON booking_leads FOR ALL TO authenticated USING ((select auth.uid()) = owner_id);

-- Also allow inserts from anonymous (widget is public)
CREATE POLICY "Public booking lead insert"
  ON booking_leads FOR INSERT TO anon WITH CHECK (owner_id IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_booking_leads_status ON booking_leads(owner_id, status);

CREATE TRIGGER set_updated_at_booking_leads
  BEFORE UPDATE ON booking_leads
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 8. SUPPORT_TICKETS
--    Internal support / help desk
-- =============================================================================
CREATE TABLE IF NOT EXISTS support_tickets (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id       UUID REFERENCES agencies(id) ON DELETE CASCADE,

  subject         TEXT NOT NULL,
  category        TEXT DEFAULT 'general'
                    CHECK (category IN ('general', 'billing', 'technical', 'feature_request', 'bug')),
  priority        TEXT DEFAULT 'medium'
                    CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status          TEXT NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open', 'in_progress', 'waiting', 'resolved', 'closed')),
  description     TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Support ticket owner access"
  ON support_tickets FOR ALL USING ((select auth.uid()) = owner_id);

CREATE TRIGGER set_updated_at_support_tickets
  BEFORE UPDATE ON support_tickets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 9. SUPPORT_MESSAGES
--    Messages within a support ticket thread
-- =============================================================================
CREATE TABLE IF NOT EXISTS support_messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id       UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id       UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  content         TEXT NOT NULL,
  is_agent        BOOLEAN DEFAULT FALSE,
  attachments     TEXT[] DEFAULT '{}',

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE support_messages ENABLE ROW LEVEL SECURITY;

-- Users can see messages on their own tickets
CREATE POLICY "Support message access"
  ON support_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM support_tickets
      WHERE support_tickets.id = support_messages.ticket_id
        AND support_tickets.owner_id = (select auth.uid())
    )
  );

CREATE POLICY "Support message insert"
  ON support_messages FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM support_tickets
      WHERE support_tickets.id = ticket_id
        AND support_tickets.owner_id = (select auth.uid())
    )
  );

CREATE INDEX IF NOT EXISTS idx_support_messages_ticket ON support_messages(ticket_id, created_at);

-- =============================================================================
-- 10. STAFF
--     Employee / team member management
-- =============================================================================
CREATE TABLE IF NOT EXISTS staff (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id       UUID REFERENCES agencies(id) ON DELETE CASCADE,
  profile_id      UUID REFERENCES profiles(id) ON DELETE SET NULL,

  name            TEXT NOT NULL,
  email           TEXT,
  phone           TEXT,
  role            TEXT NOT NULL DEFAULT 'Coordinator'
                    CHECK (role IN ('Coordinator', 'DJ', 'EventStaff', 'Assistant', 'Intern', 'Freelancer')),
  status          TEXT DEFAULT 'active'
                    CHECK (status IN ('active', 'inactive', 'on_leave')),
  hourly_rate     NUMERIC(8,2),
  specialty       TEXT,
  avatar_url      TEXT,
  notes           TEXT,
  hire_date       DATE,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff owner access"
  ON staff FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_staff_owner_status ON staff(owner_id, status);

CREATE TRIGGER set_updated_at_staff
  BEFORE UPDATE ON staff
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 11. EVENT_STAFF_ASSIGNMENTS
--     Junction: which staff are assigned to which events
-- =============================================================================
CREATE TABLE IF NOT EXISTS event_staff_assignments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  staff_id        UUID NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  role_on_event   TEXT,
  hours_scheduled NUMERIC(5,1),
  notes           TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, staff_id)
);

ALTER TABLE event_staff_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff assignment owner access"
  ON event_staff_assignments FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_staff_assignments_event ON event_staff_assignments(event_id);

-- =============================================================================
-- 12. EVENT_VENDORS
--     Junction: which vendors are assigned to which events
-- =============================================================================
CREATE TABLE IF NOT EXISTS event_vendors (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  vendor_id       UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  role_on_event   TEXT,
  quoted_amount   NUMERIC(12,2),
  paid_amount     NUMERIC(12,2) DEFAULT 0,
  payment_status  TEXT DEFAULT 'pending'
                    CHECK (payment_status IN ('pending', 'partial', 'paid', 'overdue')),
  notes           TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, vendor_id)
);

ALTER TABLE event_vendors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Event vendor owner access"
  ON event_vendors FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_event_vendors_event ON event_vendors(event_id);

CREATE TRIGGER set_updated_at_event_vendors
  BEFORE UPDATE ON event_vendors
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 13. EVENT_TIMELINE
--     Day-of timeline items (Run-of-Show entries)
-- =============================================================================
CREATE TABLE IF NOT EXISTS event_timeline (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  title           TEXT NOT NULL,
  start_time      TIME NOT NULL,
  end_time        TIME,
  phase           TEXT DEFAULT 'main'
                    CHECK (phase IN ('setup', 'ceremony', 'cocktail', 'reception', 'main', 'entertainment', 'teardown')),
  description     TEXT,
  assigned_vendor_id UUID REFERENCES vendors(id) ON DELETE SET NULL,
  assigned_staff_id  UUID REFERENCES staff(id) ON DELETE SET NULL,
  is_ai_generated BOOLEAN DEFAULT FALSE,
  sort_order      INTEGER DEFAULT 0,
  status          TEXT DEFAULT 'pending'
                    CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
  music_cue       TEXT,
  mc_notes        TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE event_timeline ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Timeline owner access"
  ON event_timeline FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_timeline_event_order ON event_timeline(event_id, sort_order);

CREATE TRIGGER set_updated_at_event_timeline
  BEFORE UPDATE ON event_timeline
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 14. DJ_SETLISTS
--     DJ setlist management for events
-- =============================================================================
CREATE TABLE IF NOT EXISTS dj_setlists (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  name            TEXT NOT NULL DEFAULT 'Main Set',
  genre           TEXT,
  duration_minutes INTEGER,
  notes           TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE dj_setlists ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Setlist owner access"
  ON dj_setlists FOR ALL USING ((select auth.uid()) = owner_id);

CREATE TRIGGER set_updated_at_dj_setlists
  BEFORE UPDATE ON dj_setlists
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 15. DJ_TRACKS
--     Individual tracks within a setlist
-- =============================================================================
CREATE TABLE IF NOT EXISTS dj_tracks (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  setlist_id      UUID NOT NULL REFERENCES dj_setlists(id) ON DELETE CASCADE,
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  title           TEXT NOT NULL,
  artist          TEXT,
  bpm             INTEGER,
  key             TEXT,
  duration_seconds INTEGER,
  sort_order      INTEGER DEFAULT 0,
  is_requested    BOOLEAN DEFAULT FALSE,
  requested_by    TEXT,
  notes           TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE dj_tracks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Track owner access"
  ON dj_tracks FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_dj_tracks_setlist ON dj_tracks(setlist_id, sort_order);

-- =============================================================================
-- 16. TEMPLATES
--     Reusable event templates
-- =============================================================================
CREATE TABLE IF NOT EXISTS templates (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id       UUID REFERENCES agencies(id) ON DELETE CASCADE,

  name            TEXT NOT NULL,
  description     TEXT,
  event_type      TEXT DEFAULT 'wedding',
  category        TEXT DEFAULT 'custom'
                    CHECK (category IN ('wedding', 'corporate', 'social', 'concert', 'custom')),
  is_premium      BOOLEAN DEFAULT FALSE,
  is_public       BOOLEAN DEFAULT FALSE,
  thumbnail_url   TEXT,
  config          JSONB DEFAULT '{}',   -- timeline items, task templates, vendor roles, etc.
  usage_count     INTEGER DEFAULT 0,
  source          TEXT DEFAULT 'custom'
                    CHECK (source IN ('custom', 'zyntune', 'community', 'import')),

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Template owner access"
  ON templates FOR ALL USING ((select auth.uid()) = owner_id);

CREATE POLICY "Public template read"
  ON templates FOR SELECT USING (is_public = TRUE);

CREATE INDEX IF NOT EXISTS idx_templates_owner ON templates(owner_id);

CREATE TRIGGER set_updated_at_templates
  BEFORE UPDATE ON templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 17. ENABLE REALTIME on new tables
-- =============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE ledger_items;
ALTER PUBLICATION supabase_realtime ADD TABLE documents;
ALTER PUBLICATION supabase_realtime ADD TABLE contracts;
ALTER PUBLICATION supabase_realtime ADD TABLE crm_contacts;
ALTER PUBLICATION supabase_realtime ADD TABLE support_tickets;
ALTER PUBLICATION supabase_realtime ADD TABLE event_timeline;
ALTER PUBLICATION supabase_realtime ADD TABLE booking_leads;

-- =============================================================================
-- DONE ✅
-- Run this entire file in Supabase SQL Editor:
-- https://app.supabase.com → Your Project → SQL Editor → New Query → Paste → Run
-- =============================================================================
