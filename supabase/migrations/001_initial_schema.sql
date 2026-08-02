-- =============================================================================
-- upQue Production Schema
-- Migration: 001_initial_schema.sql
-- Run this in: Supabase Dashboard → SQL Editor
-- =============================================================================

-- Enable UUID extension (usually pre-enabled on Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- 1. PROFILES
--    Stores planner/staff user data, linked 1:1 with auth.users
-- =============================================================================
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT,
  full_name     TEXT,
  avatar_url    TEXT,
  role          TEXT NOT NULL DEFAULT 'Mastermind'
                  CHECK (role IN ('Mastermind','Coordinator','DJ','Vendor','EventStaff','Client')),
  agency_id     UUID,                        -- FK added after agencies table
  phone         TEXT,
  bio           TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT USING ((select auth.uid()) = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING ((select auth.uid()) = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT WITH CHECK ((select auth.uid()) = id);

-- =============================================================================
-- 2. AGENCIES
--    Represents a planning company / agency account
-- =============================================================================
CREATE TABLE IF NOT EXISTS agencies (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  industry        TEXT,
  size            TEXT,
  website         TEXT,
  stripe_customer_id TEXT,
  subscription_tier  TEXT DEFAULT 'none' CHECK (subscription_tier IN ('none','Z1','Z3')),
  subscription_status TEXT DEFAULT 'inactive',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(owner_id)
);

ALTER TABLE agencies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Agency owner full access"
  ON agencies FOR ALL USING ((select auth.uid()) = owner_id);

-- Back-fill FK on profiles
ALTER TABLE profiles
  ADD CONSTRAINT fk_profiles_agency
  FOREIGN KEY (agency_id) REFERENCES agencies(id) ON DELETE SET NULL;

-- =============================================================================
-- 3. AGENCY_SETTINGS
--    Persists iQue AI automation toggle states per agency
-- =============================================================================
CREATE TABLE IF NOT EXISTS agency_settings (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  iQue AI_automations JSONB,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(owner_id)
);

ALTER TABLE agency_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Agency settings owner access"
  ON agency_settings FOR ALL USING ((select auth.uid()) = owner_id);

-- =============================================================================
-- 4. EVENTS
--    Core event entity — drives the pipeline board and all automations
-- =============================================================================
CREATE TABLE IF NOT EXISTS events (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id           UUID REFERENCES agencies(id) ON DELETE CASCADE,
  owner_id            UUID NOT NULL REFERENCES auth.users(id),

  -- Core details
  name                TEXT NOT NULL,
  event_type          TEXT DEFAULT 'wedding',
  date                TIMESTAMPTZ,
  time                TEXT,
  location            TEXT,
  guest_count         INTEGER DEFAULT 0,
  notes               TEXT,

  -- Client info
  client_name         TEXT,
  client_email        TEXT,
  client_phone        TEXT,
  client_avatar       TEXT,

  -- Financials
  budget              NUMERIC(12,2) DEFAULT 0,
  deposit_amount      NUMERIC(12,2) DEFAULT 0,
  deposit_status      TEXT DEFAULT 'pending'
                        CHECK (deposit_status IN ('pending','confirmed','failed')),
  stripe_session_id   TEXT,
  stripe_payment_intent TEXT,

  -- Pipeline
  pipeline_stage      TEXT NOT NULL DEFAULT 'prospect'
                        CHECK (pipeline_stage IN ('prospect','engaged','active','day_of','completed')),
  progress            INTEGER DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),

  -- Readiness flags
  portal_created      BOOLEAN DEFAULT FALSE,
  vendors_assigned    BOOLEAN DEFAULT FALSE,
  welcome_kit_sent    BOOLEAN DEFAULT FALSE,

  -- Staff + Coordinator
  coordinator_name    TEXT,
  coordinator_email   TEXT,
  staff_assignments   JSONB DEFAULT '[]',
  vendors             JSONB DEFAULT '[]',

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Event owner access"
  ON events FOR ALL USING ((select auth.uid()) = owner_id);

-- Index for pipeline board queries
CREATE INDEX IF NOT EXISTS idx_events_pipeline_stage ON events(pipeline_stage);
CREATE INDEX IF NOT EXISTS idx_events_owner_date ON events(owner_id, date);

-- =============================================================================
-- 5. EVENT_TASKS
--    Tasks linked to events — populated by TaskModal and iQue AI AI
-- =============================================================================
CREATE TABLE IF NOT EXISTS event_tasks (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id        UUID REFERENCES events(id) ON DELETE CASCADE,

  title           TEXT NOT NULL,
  description     TEXT,
  status          TEXT NOT NULL DEFAULT 'Todo'
                    CHECK (status IN ('Todo','In Progress','Done')),
  priority        TEXT NOT NULL DEFAULT 'medium'
                    CHECK (priority IN ('low','medium','high')),
  due_date        DATE,
  is_ai_generated BOOLEAN DEFAULT FALSE,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE event_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Task owner access"
  ON event_tasks FOR ALL USING ((select auth.uid()) = user_id);

CREATE INDEX IF NOT EXISTS idx_event_tasks_user ON event_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_event_tasks_event ON event_tasks(event_id);

-- =============================================================================
-- 6. VENDORS
--    Vendor directory
-- =============================================================================
CREATE TABLE IF NOT EXISTS vendors (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agency_id   UUID REFERENCES agencies(id) ON DELETE CASCADE,
  owner_id    UUID NOT NULL REFERENCES auth.users(id),

  name        TEXT NOT NULL,
  category    TEXT,
  email       TEXT,
  phone       TEXT,
  website     TEXT,
  status      TEXT DEFAULT 'active' CHECK (status IN ('active','inactive','pending')),
  notes       TEXT,
  rating      SMALLINT CHECK (rating BETWEEN 1 AND 5),

  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Vendor owner access"
  ON vendors FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_vendors_status ON vendors(owner_id, status);

-- =============================================================================
-- 7. ACTIVITY_LOG
--    Powers the "Recent Activity" feed on the dashboard
-- =============================================================================
CREATE TABLE IF NOT EXISTS activity_log (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id    UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id    UUID REFERENCES events(id) ON DELETE SET NULL,

  description TEXT NOT NULL,
  type        TEXT NOT NULL DEFAULT 'system'
                CHECK (type IN ('payment','event','task','vendor','staff','client','system')),

  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Activity log owner access"
  ON activity_log FOR SELECT USING ((select auth.uid()) = owner_id);

CREATE POLICY "Activity log insert"
  ON activity_log FOR INSERT WITH CHECK ((select auth.uid()) = owner_id); -- restricted to owner (service role bypasses this)

CREATE INDEX IF NOT EXISTS idx_activity_log_owner ON activity_log(owner_id, created_at DESC);

-- =============================================================================
-- 8. REALTIME — Enable on key tables
--    Allows Supabase Realtime channels to broadcast changes
-- =============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE events;
ALTER PUBLICATION supabase_realtime ADD TABLE activity_log;
ALTER PUBLICATION supabase_realtime ADD TABLE event_tasks;

-- =============================================================================
-- 9. TRIGGERS — Auto-update updated_at timestamps
-- =============================================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_updated_at_profiles
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_updated_at_agencies
  BEFORE UPDATE ON agencies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_updated_at_events
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_updated_at_event_tasks
  BEFORE UPDATE ON event_tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_updated_at_vendors
  BEFORE UPDATE ON vendors
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 10. AUTO-CREATE PROFILE ON SIGNUP
--     Trigger on auth.users insert to create a matching profiles row
-- =============================================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE(NEW.raw_user_meta_data->>'role', 'Mastermind')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Secure the trigger function against direct execution from API
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- =============================================================================
-- DONE ✅
-- Run this entire file in Supabase SQL Editor:
-- https://app.supabase.com → Your Project → SQL Editor → New Query → Paste → Run
-- =============================================================================
