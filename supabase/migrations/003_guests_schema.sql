-- =============================================================================
-- Zyntune Schema Expansion
-- Migration: 003_guests_schema.sql
-- Run this in: Supabase Dashboard → SQL Editor
-- Adds tables for: event_guests, music_requests
-- =============================================================================

-- =============================================================================
-- 1. EVENT_GUESTS
--    Event attendee management
-- =============================================================================
CREATE TABLE IF NOT EXISTS event_guests (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  name            TEXT NOT NULL,
  email           TEXT,
  phone           TEXT,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('confirmed', 'pending', 'declined', 'waitlist')),
  plus_one        BOOLEAN DEFAULT FALSE,
  plus_one_name   TEXT,
  meal            TEXT DEFAULT 'standard'
                    CHECK (meal IN ('standard', 'vegetarian', 'vegan', 'gluten-free', 'kosher')),
  table_number    INTEGER,
  group_name      TEXT,
  last_contacted  TEXT,
  notes           TEXT,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE event_guests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Event guests owner access"
  ON event_guests FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_event_guests_event ON event_guests(event_id);

CREATE TRIGGER set_updated_at_event_guests
  BEFORE UPDATE ON event_guests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- 2. MUSIC_REQUESTS
--    Song requests for DJ setlists
-- =============================================================================
CREATE TABLE IF NOT EXISTS music_requests (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id        UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  song            TEXT NOT NULL,
  artist          TEXT NOT NULL,
  requested_by    TEXT,
  category        TEXT NOT NULL DEFAULT 'If Possible'
                    CHECK (category IN ('Must Play', 'If Possible', 'Do Not Play')),
  votes           INTEGER DEFAULT 0,
  has_voted       BOOLEAN DEFAULT FALSE, -- for MVP local tracking, real app would use a junction table

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE music_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Music requests owner access"
  ON music_requests FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_music_requests_event ON music_requests(event_id);

CREATE TRIGGER set_updated_at_music_requests
  BEFORE UPDATE ON music_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- ENABLE REALTIME
-- =============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE event_guests;
ALTER PUBLICATION supabase_realtime ADD TABLE music_requests;
