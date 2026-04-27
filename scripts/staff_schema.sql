-- =============================================================================
-- Zyntune Staff & HR Management Migration
-- =============================================================================

-- 1. ENUMS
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

-- 2. STAFF TABLE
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

-- 3. EVENT STAFF ASSIGNMENTS (Junction)
CREATE TABLE IF NOT EXISTS event_staff_assignments (
    id              UUID                PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id        UUID                NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    staff_id        UUID                NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    role_name       TEXT                NOT NULL, -- The role they are playing in THIS event
    
    created_at      TIMESTAMPTZ         DEFAULT NOW(),
    UNIQUE(event_id, staff_id, role_name)
);

-- 4. INDEXES
CREATE INDEX IF NOT EXISTS idx_staff_agency_id ON staff(agency_id);
CREATE INDEX IF NOT EXISTS idx_staff_email     ON staff(email);
CREATE INDEX IF NOT EXISTS idx_event_staff_event_id ON event_staff_assignments(event_id);
CREATE INDEX IF NOT EXISTS idx_event_staff_staff_id ON event_staff_assignments(staff_id);

-- 5. RLS POLICIES
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_staff_assignments ENABLE ROW LEVEL SECURITY;

-- Reuse the my_agency_id() helper if it exists, otherwise define simple policies
DO $$ BEGIN
    CREATE POLICY "agency_scope_staff" ON staff
        FOR ALL USING (agency_id = (SELECT agency_id FROM profiles WHERE id = auth.uid()));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "agency_scope_event_staff" ON event_staff_assignments
        FOR ALL USING (
            event_id IN (SELECT id FROM events WHERE agency_id = (SELECT agency_id FROM profiles WHERE id = auth.uid()))
        );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 6. TRIGGER
DROP TRIGGER IF EXISTS trg_staff_updated_at ON staff;
CREATE TRIGGER trg_staff_updated_at
    BEFORE UPDATE ON staff
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
