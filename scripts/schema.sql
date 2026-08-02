-- =============================================================================
-- upQue Supabase Schema
-- =============================================================================
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- This is idempotent: safe to re-run via CREATE TABLE IF NOT EXISTS, etc.
-- =============================================================================


-- ─────────────────────────────────────────────────────────────────────────────
-- 0. EXTENSIONS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- =============================================================================
-- 1. AGENCIES  (global tenant / company record, created during Phase 2 onboarding)
-- =============================================================================
CREATE TABLE IF NOT EXISTS agencies (
  id                UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_code       TEXT        UNIQUE NOT NULL,   -- e.g. "ZYN-7839-4A"

  -- Basics (Phase 2 Company form)
  name              TEXT        NOT NULL,
  industry          TEXT        NOT NULL CHECK (industry IN (
                                  'Event Coordinator', 'DJ/Audio',
                                  'Photography', 'Catering', 'Other')),
  company_size      TEXT        NOT NULL CHECK (company_size IN ('1', '2-5', '6-15', '16+')),

  -- Web presence
  is_existing_company BOOLEAN   DEFAULT FALSE,
  has_website         BOOLEAN   DEFAULT FALSE,
  website_url         TEXT,
  free_alias          TEXT      UNIQUE,  -- e.g. "acme" → acme.upQue.com

  -- Subscription state (managed by Stripe webhook)
  stripe_customer_id         TEXT UNIQUE,
  stripe_subscription_id     TEXT UNIQUE,
  subscription_tier          TEXT     DEFAULT 'none' CHECK (subscription_tier IN ('none', 'Z1', 'Z3')),
  subscription_status        TEXT     DEFAULT 'inactive' CHECK (subscription_status IN (
                               'active', 'inactive', 'past_due', 'canceled', 'trialing')),
  subscription_period_end    TIMESTAMPTZ,

  -- Profitability settings (mirrors Settings → Resilience & AI)
  min_margin_alert_pct       NUMERIC(5,2) DEFAULT 20.00,  -- alert threshold %
  iQue AI_confidence_threshold  NUMERIC(5,2) DEFAULT 85.00,  -- auto-act threshold %

  -- iQue AI AI automation flags
  iQue AI_auto_rsvp             BOOLEAN DEFAULT TRUE,
  iQue AI_auto_timeline         BOOLEAN DEFAULT FALSE,

  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);


-- =============================================================================
-- 2. PROFILES  (one per Supabase auth user — maps to Phase 1 onboarding form)
-- =============================================================================
CREATE TABLE IF NOT EXISTS profiles (
  id              UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_id       UUID        REFERENCES agencies(id) ON DELETE SET NULL,

  -- Identity (Phase 1 profile form)
  first_name      TEXT        NOT NULL,
  last_name       TEXT        NOT NULL,
  display_name    TEXT,
  pronouns        TEXT,
  role            TEXT        NOT NULL DEFAULT 'Owner' CHECK (role IN (
                                'Owner', 'GM', 'CEO', 'Sole Proprietor',
                                'Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor')),

  -- Contact
  email           TEXT        NOT NULL,
  phone           TEXT,
  billing_zip     TEXT,

  -- Notification prefs (Settings page)
  notify_email    BOOLEAN     DEFAULT TRUE,
  notify_sms      BOOLEAN     DEFAULT TRUE,

  -- Privacy
  accepted_privacy_at TIMESTAMPTZ,

  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);


-- =============================================================================
-- 3. EVENTS  (core entity — the EventData shape used throughout the app)
-- =============================================================================
CREATE TYPE event_type_enum AS ENUM (
  'Wedding', 'Corporate', 'Concert', 'Private Party', 'Birthday', 'Conference'
);

CREATE TYPE event_status_enum AS ENUM (
  'Planning', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'
);

CREATE TABLE IF NOT EXISTS events (
  id              UUID              PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id       UUID              NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  coordinator_id  UUID              REFERENCES profiles(id) ON DELETE SET NULL,

  -- Core fields (EventData interface + NewEventModal form)
  name            TEXT              NOT NULL,
  type            event_type_enum   NOT NULL,
  status          event_status_enum NOT NULL DEFAULT 'Planning',

  -- Schedule
  event_date      DATE              NOT NULL,
  start_time      TIME,
  end_time        TIME,

  -- Venue
  venue_name      TEXT,
  location        TEXT,

  -- Client info
  client_name     TEXT              NOT NULL,
  client_email    TEXT,
  client_phone    TEXT,

  -- Scope
  guest_count     INTEGER           DEFAULT 0,
  budget          NUMERIC(12, 2)    DEFAULT 0,

  -- iQue AI AI notes (from NewEventModal "Notes for iQue AI AI" field)
  iQue AI_notes      TEXT,

  -- Financials (live-computed, cached for performance)
  total_revenue   NUMERIC(12, 2)    DEFAULT 0,
  total_expenses  NUMERIC(12, 2)    DEFAULT 0,
  net_margin_pct  NUMERIC(5, 2)     DEFAULT 0,
  budgeted_margin_pct NUMERIC(5,2)  DEFAULT 35.00,

  created_at      TIMESTAMPTZ       DEFAULT NOW(),
  updated_at      TIMESTAMPTZ       DEFAULT NOW()
);


-- =============================================================================
-- 4. EVENT TIMELINE  (replaces the Dexie IndexedDB offline store in lib/db.ts)
-- =============================================================================
CREATE TYPE timeline_status_enum AS ENUM ('synced', 'pending', 'conflict');

CREATE TABLE IF NOT EXISTS event_timeline (
  id            UUID                   PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id      UUID                   NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  created_by    UUID                   REFERENCES profiles(id) ON DELETE SET NULL,

  title         TEXT                   NOT NULL,
  description   TEXT,
  start_time    TIMESTAMPTZ            NOT NULL,
  end_time      TIMESTAMPTZ            NOT NULL,
  status        timeline_status_enum   NOT NULL DEFAULT 'synced',
  last_modified BIGINT                 NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())::BIGINT,

  created_at    TIMESTAMPTZ            DEFAULT NOW()
);


-- =============================================================================
-- 5. VENDORS & STAFF  (Vendors page — supports both external vendors and staff)
-- =============================================================================
CREATE TYPE vendor_status_enum AS ENUM ('Preferred', 'Verified', 'Staff', 'Pending', 'Inactive');

CREATE TABLE IF NOT EXISTS vendors (
  id              UUID                 PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id       UUID                 NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,

  name            TEXT                 NOT NULL,
  role            TEXT                 NOT NULL,   -- e.g. "Catering", "Lead DJ", "Venue"
  status          vendor_status_enum   NOT NULL DEFAULT 'Pending',

  email           TEXT,
  phone           TEXT,

  -- Stripe Connect (for vendor payouts in Financials → Pending Vendor Payouts)
  stripe_connect_account_id TEXT,

  -- Linked upQue profile (if this vendor is also a platform user)
  profile_id      UUID                 REFERENCES profiles(id) ON DELETE SET NULL,

  notes           TEXT,
  created_at      TIMESTAMPTZ          DEFAULT NOW(),
  updated_at      TIMESTAMPTZ          DEFAULT NOW()
);


-- ─ Junction: vendors ↔ events ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS event_vendors (
  id          UUID  PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id    UUID  NOT NULL REFERENCES events(id)  ON DELETE CASCADE,
  vendor_id   UUID  NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  notes       TEXT,
  UNIQUE (event_id, vendor_id)
);


-- =============================================================================
-- 6. FINANCIAL LEDGER  (Financials page — LedgerItem shape)
-- =============================================================================
CREATE TYPE ledger_type_enum   AS ENUM ('income', 'expense');
CREATE TYPE ledger_status_enum AS ENUM ('paid', 'pending', 'overdue', 'disputed');

CREATE TABLE IF NOT EXISTS ledger_items (
  id              UUID                 PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id       UUID                 NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  event_id        UUID                 REFERENCES events(id) ON DELETE SET NULL,
  vendor_id       UUID                 REFERENCES vendors(id) ON DELETE SET NULL,
  created_by      UUID                 REFERENCES profiles(id) ON DELETE SET NULL,

  vendor_name     TEXT                 NOT NULL,   -- denormalized for display speed
  description     TEXT                 NOT NULL,
  amount          NUMERIC(12, 2)       NOT NULL,   -- positive = income, negative = expense
  type            ledger_type_enum     NOT NULL,
  status          ledger_status_enum   NOT NULL DEFAULT 'pending',

  -- Margin impact (pre-computed for iQue AI AI margin warnings)
  margin_impact   NUMERIC(6, 3)        DEFAULT 0,

  -- Stripe payout tracking
  stripe_payout_id      TEXT,
  stripe_invoice_id     TEXT,
  authorized_by         UUID           REFERENCES profiles(id) ON DELETE SET NULL,
  authorized_at         TIMESTAMPTZ,

  transaction_date DATE                NOT NULL DEFAULT CURRENT_DATE,
  created_at       TIMESTAMPTZ         DEFAULT NOW(),
  updated_at       TIMESTAMPTZ         DEFAULT NOW()
);


-- =============================================================================
-- 7. INVENTORY  (Inventory Manager — InventoryItem shape)
-- =============================================================================
CREATE TYPE item_category_enum AS ENUM (
  'Decor', 'Furniture', 'Linens', 'Lighting', 'Tableware', 'Signage', 'Floral Props', 'Equipment', 'Other'
);

CREATE TYPE item_status_enum AS ENUM ('In Stock', 'Low Stock', 'Out of Stock', 'Reserved');

CREATE TABLE IF NOT EXISTS inventory_items (
  id              UUID                 PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id       UUID                 NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,

  -- Core fields (InventoryItem interface)
  name            TEXT                 NOT NULL,
  sku             TEXT                 NOT NULL,
  category        item_category_enum   NOT NULL,
  color           TEXT,

  qty             INTEGER              NOT NULL DEFAULT 0,
  min_qty         INTEGER              NOT NULL DEFAULT 1,
  reserved        INTEGER              NOT NULL DEFAULT 0,
  status          item_status_enum     NOT NULL DEFAULT 'In Stock',

  -- Assignment
  event_assigned  TEXT,                           -- display name, FK via junction
  kit_group       TEXT,                           -- FK via decor_kits

  created_at      TIMESTAMPTZ          DEFAULT NOW(),
  updated_at      TIMESTAMPTZ          DEFAULT NOW(),

  UNIQUE (agency_id, sku)
);


-- =============================================================================
-- 8. DECOR KITS  (Inventory → Decor Kits tab — DecorKit shape)
-- =============================================================================
CREATE TABLE IF NOT EXISTS decor_kits (
  id          UUID  PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id   UUID  NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,

  name        TEXT  NOT NULL,
  theme       TEXT,
  emoji       TEXT  DEFAULT '✨',
  color_class TEXT, -- Tailwind gradient string stored for display

  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Kit ↔ Item junction
CREATE TABLE IF NOT EXISTS decor_kit_items (
  kit_id   UUID NOT NULL REFERENCES decor_kits(id)         ON DELETE CASCADE,
  item_id  UUID NOT NULL REFERENCES inventory_items(id)    ON DELETE CASCADE,
  PRIMARY KEY (kit_id, item_id)
);

-- Inventory ↔ Event reservation junction
CREATE TABLE IF NOT EXISTS inventory_reservations (
  id          UUID  PRIMARY KEY DEFAULT uuid_generate_v4(),
  item_id     UUID  NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  event_id    UUID  NOT NULL REFERENCES events(id)          ON DELETE CASCADE,
  qty         INTEGER NOT NULL DEFAULT 1,
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);


-- =============================================================================
-- 9. DOCUMENTS  (Documents dashboard page — contracts, invoices, proposals)
-- =============================================================================
CREATE TYPE doc_type_enum AS ENUM ('Contract', 'Invoice', 'Proposal', 'Report', 'Other');
CREATE TYPE doc_status_enum AS ENUM ('Draft', 'Sent', 'Signed', 'Archived');

CREATE TABLE IF NOT EXISTS documents (
  id              UUID              PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id       UUID              NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  event_id        UUID              REFERENCES events(id) ON DELETE SET NULL,
  created_by      UUID              REFERENCES profiles(id) ON DELETE SET NULL,

  title           TEXT              NOT NULL,
  type            doc_type_enum     NOT NULL DEFAULT 'Other',
  status          doc_status_enum   NOT NULL DEFAULT 'Draft',

  -- Vercel Blob / Supabase Storage reference
  storage_path    TEXT,             -- e.g. "documents/agency_id/filename.pdf"
  public_url      TEXT,

  created_at      TIMESTAMPTZ       DEFAULT NOW(),
  updated_at      TIMESTAMPTZ       DEFAULT NOW()
);


-- =============================================================================
-- 10. SUPPORT TICKETS  (Support Hub page)
-- =============================================================================
CREATE TYPE ticket_priority_enum AS ENUM ('Low', 'Medium', 'High', 'Critical');
CREATE TYPE ticket_status_enum  AS ENUM ('Open', 'In Progress', 'Resolved', 'Closed');

CREATE TABLE IF NOT EXISTS support_tickets (
  id              UUID                   PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id       UUID                   NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  submitted_by    UUID                   REFERENCES profiles(id) ON DELETE SET NULL,

  subject         TEXT                   NOT NULL,
  description     TEXT                   NOT NULL,
  priority        ticket_priority_enum   NOT NULL DEFAULT 'Medium',
  status          ticket_status_enum     NOT NULL DEFAULT 'Open',

  resolved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ            DEFAULT NOW(),
  updated_at      TIMESTAMPTZ            DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_messages (
  id          UUID  PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id   UUID  NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id   UUID  REFERENCES profiles(id) ON DELETE SET NULL,
  is_staff    BOOLEAN DEFAULT FALSE,
  body        TEXT  NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);


-- =============================================================================
-- 11. iQue AI AI LOG  (iQue AI AI interactions / task generations)
-- =============================================================================
CREATE TYPE iQue AI_action_enum AS ENUM (
  'task_generated', 'email_drafted', 'margin_alert',
  'vendor_scout', 'timeline_update', 'rsvp_update', 'query'
);

CREATE TABLE IF NOT EXISTS iQue AI_log (
  id              UUID               PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id       UUID               NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  event_id        UUID               REFERENCES events(id) ON DELETE SET NULL,
  triggered_by    UUID               REFERENCES profiles(id) ON DELETE SET NULL,

  action          iQue AI_action_enum   NOT NULL,
  prompt          TEXT,              -- user's prompt / system trigger
  response        TEXT,              -- iQue AI's output
  confidence      NUMERIC(5,2),      -- 0–100
  was_auto_applied BOOLEAN           DEFAULT FALSE,

  created_at      TIMESTAMPTZ        DEFAULT NOW()
);


-- =============================================================================
-- 12. DJ BOOTH / SETLIST  (DJ Dashboard + DJ Booth page)
-- =============================================================================
CREATE TABLE IF NOT EXISTS dj_setlists (
  id          UUID  PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id    UUID  NOT NULL REFERENCES events(id)  ON DELETE CASCADE,
  dj_id       UUID  REFERENCES profiles(id) ON DELETE SET NULL,

  name        TEXT  NOT NULL DEFAULT 'Untitled Set',
  bpm_avg     NUMERIC(5,1),
  duration_min INTEGER,

  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dj_tracks (
  id          UUID    PRIMARY KEY DEFAULT uuid_generate_v4(),
  setlist_id  UUID    NOT NULL REFERENCES dj_setlists(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL,
  title       TEXT    NOT NULL,
  artist      TEXT,
  bpm         NUMERIC(5,1),
  duration_s  INTEGER,
  notes       TEXT
);


-- =============================================================================
-- 13. BOOKINGS / BOOKING WIDGET LEADS  (Settings → Marketing Tools → Booking Widget)
-- =============================================================================
CREATE TYPE booking_status_enum AS ENUM ('New', 'Contacted', 'Converted', 'Declined');

CREATE TABLE IF NOT EXISTS booking_leads (
  id              UUID                  PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id       UUID                  NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,

  -- Lead details (captured via the public booking widget)
  client_name     TEXT                  NOT NULL,
  client_email    TEXT                  NOT NULL,
  client_phone    TEXT,
  event_type      TEXT,
  event_date      DATE,
  guest_count     INTEGER,
  budget_estimate NUMERIC(12,2),
  message         TEXT,

  status          booking_status_enum   NOT NULL DEFAULT 'New',

  -- If converted, link to the resulting event
  converted_event_id UUID               REFERENCES events(id) ON DELETE SET NULL,

  created_at      TIMESTAMPTZ           DEFAULT NOW(),
  updated_at      TIMESTAMPTZ           DEFAULT NOW()
);


-- =============================================================================
-- 14. TASKS  (iQue AI-generated task list shown on dashboard)
-- =============================================================================
CREATE TYPE task_status_enum AS ENUM ('Pending', 'In Progress', 'Completed', 'Cancelled');

CREATE TABLE IF NOT EXISTS tasks (
  id          UUID               PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id   UUID               NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
  event_id    UUID               REFERENCES events(id) ON DELETE CASCADE,
  assigned_to UUID               REFERENCES profiles(id) ON DELETE SET NULL,
  created_by  UUID               REFERENCES profiles(id) ON DELETE SET NULL,

  title       TEXT               NOT NULL,
  description TEXT,
  status      task_status_enum   NOT NULL DEFAULT 'Pending',
  due_date    DATE,

  -- Source
  is_iQue AI_generated BOOLEAN      DEFAULT FALSE,

  created_at  TIMESTAMPTZ        DEFAULT NOW(),
  updated_at  TIMESTAMPTZ        DEFAULT NOW()
);


-- =============================================================================
-- INDEXES  (performance for common query patterns)
-- =============================================================================

-- Events
CREATE INDEX IF NOT EXISTS idx_events_agency_id        ON events (agency_id);
CREATE INDEX IF NOT EXISTS idx_events_status           ON events (status);
CREATE INDEX IF NOT EXISTS idx_events_event_date       ON events (event_date);
CREATE INDEX IF NOT EXISTS idx_events_coordinator_id   ON events (coordinator_id);

-- Timeline
CREATE INDEX IF NOT EXISTS idx_timeline_event_id       ON event_timeline (event_id);
CREATE INDEX IF NOT EXISTS idx_timeline_status         ON event_timeline (status);

-- Ledger
CREATE INDEX IF NOT EXISTS idx_ledger_agency_id        ON ledger_items (agency_id);
CREATE INDEX IF NOT EXISTS idx_ledger_event_id         ON ledger_items (event_id);
CREATE INDEX IF NOT EXISTS idx_ledger_status           ON ledger_items (status);
CREATE INDEX IF NOT EXISTS idx_ledger_type             ON ledger_items (type);

-- Inventory
CREATE INDEX IF NOT EXISTS idx_inventory_agency_id     ON inventory_items (agency_id);
CREATE INDEX IF NOT EXISTS idx_inventory_status        ON inventory_items (status);
CREATE INDEX IF NOT EXISTS idx_inventory_category      ON inventory_items (category);

-- Tasks
CREATE INDEX IF NOT EXISTS idx_tasks_agency_id         ON tasks (agency_id);
CREATE INDEX IF NOT EXISTS idx_tasks_event_id          ON tasks (event_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to       ON tasks (assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status            ON tasks (status);

-- Booking leads
CREATE INDEX IF NOT EXISTS idx_booking_leads_agency_id ON booking_leads (agency_id);
CREATE INDEX IF NOT EXISTS idx_booking_leads_status    ON booking_leads (status);

-- iQue AI log
CREATE INDEX IF NOT EXISTS idx_iQue AI_log_agency_id      ON iQue AI_log (agency_id);
CREATE INDEX IF NOT EXISTS idx_iQue AI_log_event_id       ON iQue AI_log (event_id);


-- =============================================================================
-- UPDATED_AT TRIGGER  (auto-bump updated_at on any row change)
-- =============================================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'agencies', 'profiles', 'events', 'vendors', 'ledger_items',
    'inventory_items', 'decor_kits', 'documents', 'support_tickets',
    'dj_setlists', 'booking_leads', 'tasks'
  ] LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I;
       CREATE TRIGGER trg_%I_updated_at
         BEFORE UPDATE ON %I
         FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
      tbl, tbl, tbl, tbl
    );
  END LOOP;
END;
$$;


-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
-- Enable RLS on all user-facing tables.
-- Policy: users can only see rows belonging to their own agency.
-- The service-role key (SUPABASE_SERVICE_ROLE_KEY) bypasses RLS for webhooks.

ALTER TABLE agencies          ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE events            ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_timeline    ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors           ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_vendors     ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger_items      ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE decor_kits        ENABLE ROW LEVEL SECURITY;
ALTER TABLE decor_kit_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents         ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets   ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_messages  ENABLE ROW LEVEL SECURITY;
ALTER TABLE iQue AI_log          ENABLE ROW LEVEL SECURITY;
ALTER TABLE dj_setlists       ENABLE ROW LEVEL SECURITY;
ALTER TABLE dj_tracks         ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_leads     ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks             ENABLE ROW LEVEL SECURITY;

-- Helper: returns the agency_id for the logged-in user
CREATE OR REPLACE FUNCTION my_agency_id()
RETURNS UUID LANGUAGE sql STABLE AS $$
  SELECT agency_id FROM profiles WHERE id = auth.uid();
$$;

-- Policies — SELECT, INSERT, UPDATE, DELETE scoped to the user's agency

-- profiles: user can read/update their own row
CREATE POLICY "profiles_own_row" ON profiles
  FOR ALL USING (id = auth.uid());

-- agencies: members of the agency
CREATE POLICY "agencies_member" ON agencies
  FOR ALL USING (id = my_agency_id());

-- Generic per-agency policies for all other tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'events', 'vendors', 'ledger_items', 'inventory_items', 'decor_kits', 
    'documents', 'support_tickets', 'iQue AI_log', 'booking_leads', 'tasks'
  ] LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS "agency_scope_%I" ON %I;
       CREATE POLICY "agency_scope_%I" ON %I
         FOR ALL USING (agency_id = my_agency_id());',
      tbl, tbl, tbl, tbl
    );
  END LOOP;
END;
$$;

-- ─ Special Policies for Junction/Child Tables (via parent agency_id) ─────────

-- event_timeline: via events
DROP POLICY IF EXISTS "agency_scope_event_timeline" ON event_timeline;
CREATE POLICY "agency_scope_event_timeline" ON event_timeline
  FOR ALL USING (event_id IN (SELECT id FROM events WHERE agency_id = my_agency_id()));

-- event_vendors: via events
DROP POLICY IF EXISTS "agency_scope_event_vendors" ON event_vendors;
CREATE POLICY "agency_scope_event_vendors" ON event_vendors
  FOR ALL USING (event_id IN (SELECT id FROM events WHERE agency_id = my_agency_id()));

-- dj_setlists: via events
DROP POLICY IF EXISTS "agency_scope_dj_setlists" ON dj_setlists;
CREATE POLICY "agency_scope_dj_setlists" ON dj_setlists
  FOR ALL USING (event_id IN (SELECT id FROM events WHERE agency_id = my_agency_id()));

-- dj_tracks & support_messages don't have agency_id — scope via parent
DROP POLICY IF EXISTS "agency_scope_dj_tracks" ON dj_tracks;
CREATE POLICY "agency_scope_dj_tracks" ON dj_tracks
  FOR ALL USING (
    setlist_id IN (
      SELECT ds.id FROM dj_setlists ds
      WHERE ds.event_id IN (
        SELECT e.id FROM events e WHERE e.agency_id = my_agency_id()
      )
    )
  );

DROP POLICY IF EXISTS "agency_scope_support_messages" ON support_messages;
CREATE POLICY "agency_scope_support_messages" ON support_messages
  FOR ALL USING (
    ticket_id IN (
      SELECT st.id FROM support_tickets st WHERE st.agency_id = my_agency_id()
    )
  );

DROP POLICY IF EXISTS "agency_scope_decor_kit_items" ON decor_kit_items;
CREATE POLICY "agency_scope_decor_kit_items" ON decor_kit_items
  FOR ALL USING (
    kit_id IN (SELECT dk.id FROM decor_kits dk WHERE dk.agency_id = my_agency_id())
  );

DROP POLICY IF EXISTS "agency_scope_inventory_reservations" ON inventory_reservations;
CREATE POLICY "agency_scope_inventory_reservations" ON inventory_reservations
  FOR ALL USING (
    item_id IN (SELECT ii.id FROM inventory_items ii WHERE ii.agency_id = my_agency_id())
  );

DROP POLICY IF EXISTS "agency_scope_event_vendors" ON event_vendors;
CREATE POLICY "agency_scope_event_vendors" ON event_vendors
  FOR ALL USING (
    event_id IN (SELECT e.id FROM events e WHERE e.agency_id = my_agency_id())
  );

-- =============================================================================
-- STAFF & HR MANAGEMENT (merged from staff_schema.sql)
-- =============================================================================

-- Enums (safe to re-run)
DO $$ BEGIN
    CREATE TYPE staff_status_enum AS ENUM ('Active', 'Onboarding', 'Inactive');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE pay_type_enum AS ENUM ('Hourly', 'Flat-Rate', 'Salary');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Staff Table
CREATE TABLE IF NOT EXISTS staff (
    id              UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    agency_id       UUID                NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
    profile_id      UUID                REFERENCES profiles(id) ON DELETE SET NULL,

    name            TEXT                NOT NULL,
    email           TEXT                NOT NULL,
    phone           TEXT,

    role            TEXT                NOT NULL, -- e.g. "Coordinator", "Planner"
    level           TEXT                NOT NULL, -- e.g. "Event Lead", "Execution"

    status          staff_status_enum   NOT NULL DEFAULT 'Onboarding',
    pay_type        pay_type_enum       NOT NULL DEFAULT 'Hourly',
    pay_rate        TEXT,               -- e.g. "$45/hr", "$120,000/yr"

    onboarded_pct   INTEGER             DEFAULT 0,
    start_date      TEXT,               -- e.g. "Oct 2026"

    -- Dynamic JSON checklist
    -- Example: [{"label": "W-4 Signed", "done": true}, ...]
    onboarding_checklist JSONB          DEFAULT '[]'::jsonb,

    -- Stripe Integration
    stripe_account_id  TEXT,               -- For Stripe Connect (payouts)
    stripe_customer_id TEXT,               -- For individual billing (if applicable)

    created_at      TIMESTAMPTZ         DEFAULT NOW(),
    updated_at      TIMESTAMPTZ         DEFAULT NOW()
);

-- Event Staff Assignments (Junction)
CREATE TABLE IF NOT EXISTS event_staff_assignments (
    id              UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id        UUID                NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    staff_id        UUID                NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    role_name       TEXT                NOT NULL, -- The role they are playing in THIS event

    created_at      TIMESTAMPTZ         DEFAULT NOW(),
    UNIQUE(event_id, staff_id, role_name)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_staff_agency_id ON staff(agency_id);
CREATE INDEX IF NOT EXISTS idx_staff_email     ON staff(email);
CREATE INDEX IF NOT EXISTS idx_event_staff_event_id ON event_staff_assignments(event_id);
CREATE INDEX IF NOT EXISTS idx_event_staff_staff_id ON event_staff_assignments(staff_id);

-- RLS (using my_agency_id() for consistency with the rest of the schema)
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_staff_assignments ENABLE ROW LEVEL SECURITY;

-- Agency staff can view leads for their agency
DROP POLICY IF EXISTS "agency_scope_booking_leads_select" ON booking_leads;
CREATE POLICY "agency_scope_booking_leads_select" ON booking_leads
  FOR SELECT USING (agency_id = my_agency_id());

-- Agency staff can update leads for their agency
DROP POLICY IF EXISTS "agency_scope_booking_leads_update" ON booking_leads;
CREATE POLICY "agency_scope_booking_leads_update" ON booking_leads
  FOR UPDATE USING (agency_id = my_agency_id());

-- Agency staff can delete leads for their agency
DROP POLICY IF EXISTS "agency_scope_booking_leads_delete" ON booking_leads;
CREATE POLICY "agency_scope_booking_leads_delete" ON booking_leads
  FOR DELETE USING (agency_id = my_agency_id());

-- Anyone (public) can insert leads
DROP POLICY IF EXISTS "public_insert_booking_leads" ON booking_leads;
CREATE POLICY "public_insert_booking_leads" ON booking_leads
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "agency_scope_staff" ON staff;
CREATE POLICY "agency_scope_staff" ON staff
    FOR ALL USING (agency_id = my_agency_id());

DROP POLICY IF EXISTS "agency_scope_event_staff" ON event_staff_assignments;
CREATE POLICY "agency_scope_event_staff" ON event_staff_assignments
    FOR ALL USING (
        event_id IN (SELECT e.id FROM events e WHERE e.agency_id = my_agency_id())
    );

-- Trigger
DROP TRIGGER IF EXISTS trg_staff_updated_at ON staff;
CREATE TRIGGER trg_staff_updated_at
    BEFORE UPDATE ON staff
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
