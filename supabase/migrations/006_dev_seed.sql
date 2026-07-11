-- =============================================================================
-- Zyntune Developer Seed Script
-- Run this in: Supabase Dashboard → SQL Editor
--
-- PREREQUISITES:
--   1. Create the planner account: Auth → Users → Invite User
--      email: planner-dev@zyntune.site, then confirm email
--   2. Create the client account: Auth → Users → Invite User
--      email: client-dev@zyntune.site, then confirm email
--   3. Then run this script to set roles + seed sample data
-- =============================================================================

-- ── Fix: Add portal_enabled column if it doesn't exist ────────────────────────
-- (The initial schema has portal_created; the client portal code uses portal_enabled)
ALTER TABLE events ADD COLUMN IF NOT EXISTS portal_enabled BOOLEAN DEFAULT FALSE;


-- ── Step 1: Get the UUIDs for our dev users ───────────────────────────────────
-- (We use a DO block so these variables persist across statements)

DO $$
DECLARE
  planner_id UUID;
  client_id  UUID;
  agency_uuid UUID;
  event_uuid UUID;
BEGIN

  -- Get planner user ID
  SELECT id INTO planner_id
  FROM auth.users
  WHERE email = 'planner-dev@zyntune.site'
  LIMIT 1;

  -- Get client user ID
  SELECT id INTO client_id
  FROM auth.users
  WHERE email = 'client-dev@zyntune.site'
  LIMIT 1;

  IF planner_id IS NULL THEN
    RAISE NOTICE 'Planner user not found. Create it in Auth → Users first.';
    RETURN;
  END IF;

  IF client_id IS NULL THEN
    RAISE NOTICE 'Client user not found. Create it in Auth → Users first.';
    RETURN;
  END IF;

  -- ── Step 2: Upsert planner profile ─────────────────────────────────────────
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (planner_id, 'planner-dev@zyntune.site', 'Dev Planner', 'Mastermind')
  ON CONFLICT (id) DO UPDATE SET
    role      = 'Mastermind',
    full_name = COALESCE(profiles.full_name, 'Dev Planner'),
    email     = 'planner-dev@zyntune.site';

  -- ── Step 3: Upsert client profile ──────────────────────────────────────────
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (client_id, 'client-dev@zyntune.site', 'Dev Client', 'Client')
  ON CONFLICT (id) DO UPDATE SET
    role      = 'Client',
    full_name = COALESCE(profiles.full_name, 'Dev Client'),
    email     = 'client-dev@zyntune.site';

  -- ── Step 4: Create a demo agency for the planner ───────────────────────────
  INSERT INTO agencies (owner_id, name, industry, size, subscription_tier, subscription_status)
  VALUES (planner_id, 'Zyntune Demo Agency', 'Events', '1-10', 'Z3', 'active')
  ON CONFLICT (owner_id) DO UPDATE SET
    name = COALESCE(agencies.name, 'Zyntune Demo Agency')
  RETURNING id INTO agency_uuid;

  IF agency_uuid IS NULL THEN
    SELECT id INTO agency_uuid FROM agencies WHERE owner_id = planner_id LIMIT 1;
  END IF;

  -- Update planner profile with agency
  UPDATE profiles SET agency_id = agency_uuid WHERE id = planner_id;

  -- ── Step 5: Seed 3 demo events for the planner ─────────────────────────────

  -- Event 1 — Active wedding
  INSERT INTO events (
    id, agency_id, owner_id, name, event_type, date, time, location,
    guest_count, client_name, client_email, pipeline_stage, progress,
    budget, deposit_amount, deposit_status, portal_enabled,
    coordinator_name, coordinator_email
  )
  VALUES (
    gen_random_uuid(),
    agency_uuid, planner_id,
    'The Morrison Wedding', 'Wedding',
    NOW() + INTERVAL '45 days', '5:00 PM', 'The Grand Ballroom, Miami, FL',
    200, 'Dev Client', 'client-dev@zyntune.site',
    'active', 72, 28000, 8400, 'confirmed', TRUE,
    'Dev Planner', 'planner-dev@zyntune.site'
  )
  ON CONFLICT DO NOTHING;

  -- Event 2 — Engaged corporate
  INSERT INTO events (
    id, agency_id, owner_id, name, event_type, date, time, location,
    guest_count, client_name, client_email, pipeline_stage, progress,
    budget, deposit_amount, deposit_status, portal_enabled,
    coordinator_name, coordinator_email
  )
  VALUES (
    gen_random_uuid(),
    agency_uuid, planner_id,
    'TechCorp Annual Summit', 'Corporate',
    NOW() + INTERVAL '90 days', '9:00 AM', 'Marriott Downtown, Chicago, IL',
    500, 'Corporate Client', 'corp@example.com',
    'engaged', 45, 75000, 15000, 'confirmed', FALSE,
    'Dev Planner', 'planner-dev@zyntune.site'
  )
  ON CONFLICT DO NOTHING;

  -- Event 3 — Prospect birthday
  INSERT INTO events (
    id, agency_id, owner_id, name, event_type, date, time, location,
    guest_count, client_name, client_email, pipeline_stage, progress,
    budget, portal_enabled
  )
  VALUES (
    gen_random_uuid(),
    agency_uuid, planner_id,
    'Elena''s Sweet 30 Gala', 'Birthday',
    NOW() + INTERVAL '120 days', '7:00 PM', 'Rooftop Venue, NYC',
    80, 'Elena Richards', 'elena@example.com',
    'prospect', 15, 12000, FALSE
  )
  ON CONFLICT DO NOTHING;

  -- ── Step 6: Seed activity log entries ──────────────────────────────────────
  INSERT INTO activity_log (owner_id, description, type)
  VALUES
    (planner_id, 'Deposit confirmed for The Morrison Wedding — $8,400 received', 'payment'),
    (planner_id, 'New event created: TechCorp Annual Summit', 'event'),
    (planner_id, 'Elena''s Sweet 30 Gala moved to Prospect stage', 'event'),
    (planner_id, 'Welcome kit sent to Morrison Wedding team', 'staff'),
    (planner_id, 'Vendor contract dispatched to AV Solutions Inc.', 'vendor'),
    (planner_id, 'New inquiry from Elena Richards — $12k budget', 'client')
  ON CONFLICT DO NOTHING;

  RAISE NOTICE 'Seed complete. Planner ID: %, Client ID: %, Agency ID: %', planner_id, client_id, agency_uuid;

END;
$$;

-- =============================================================================
-- Verification — Run these to confirm everything is set up
-- =============================================================================
SELECT id, email, full_name, role, agency_id FROM profiles
WHERE email IN ('planner-dev@zyntune.site', 'client-dev@zyntune.site');

SELECT id, name, pipeline_stage, client_email, portal_enabled FROM events
WHERE client_email IN ('client-dev@zyntune.site', 'corp@example.com', 'elena@example.com')
ORDER BY created_at DESC;
