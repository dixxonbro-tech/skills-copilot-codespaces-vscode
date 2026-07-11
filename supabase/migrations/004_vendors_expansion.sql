-- =============================================================================
-- Zyntune Schema Expansion
-- Migration: 004_vendors_expansion.sql
-- Run this in: Supabase Dashboard → SQL Editor
-- Adds new columns to `vendors` and creates `vendor_reviews` table.
-- =============================================================================

-- 1. ADD NEW COLUMNS TO VENDORS
ALTER TABLE vendors
ADD COLUMN tier TEXT DEFAULT 'Pending' CHECK (tier IN ('Preferred', 'Verified', 'Staff', 'Pending', 'Archived')),
ADD COLUMN location TEXT,
ADD COLUMN vendor_split TEXT,
ADD COLUMN contract_status TEXT DEFAULT 'none' CHECK (contract_status IN ('signed', 'sent', 'viewed', 'expired', 'none'));

-- 2. CREATE VENDOR_REVIEWS TABLE
CREATE TABLE IF NOT EXISTS vendor_reviews (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vendor_id       UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_name      TEXT NOT NULL,
  date            TEXT NOT NULL,
  rating          NUMERIC(3, 1) NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment         TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE vendor_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Vendor reviews owner access"
  ON vendor_reviews FOR ALL USING ((select auth.uid()) = owner_id);

CREATE INDEX IF NOT EXISTS idx_vendor_reviews_vendor ON vendor_reviews(vendor_id);

CREATE TRIGGER set_updated_at_vendor_reviews
  BEFORE UPDATE ON vendor_reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ENABLE REALTIME
ALTER PUBLICATION supabase_realtime ADD TABLE vendor_reviews;
