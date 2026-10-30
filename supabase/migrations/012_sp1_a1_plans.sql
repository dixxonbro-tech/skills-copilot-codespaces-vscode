-- 012_sp1_a1_plans.sql
--
-- Renames the subscription tiers to SP1 (Single Planner) and A1 (Agency), and
-- stores the monthly billing anchor the customer chooses at checkout.
--
-- Why this is required: 001_initial_schema.sql constrains subscription_tier to
-- ('none','Z1','Z3'), so the webhook writing 'SP1' or 'A1' would fail the CHECK
-- and provisioning would silently leave paying customers un-provisioned.

BEGIN;

-- ── 1. Allow the new tier values ─────────────────────────────────────────────
-- Drop first, migrate the data, then re-add so existing rows never violate it.
ALTER TABLE public.agencies
  DROP CONSTRAINT IF EXISTS agencies_subscription_tier_check;

-- ── 2. Migrate existing rows to the new codes ────────────────────────────────
UPDATE public.agencies SET subscription_tier = 'SP1' WHERE subscription_tier = 'Z1';
UPDATE public.agencies SET subscription_tier = 'A1'  WHERE subscription_tier = 'Z3';

-- ── 3. Re-add the constraint, still accepting the legacy codes ───────────────
-- Legacy values stay permitted so a rollback to the previous deploy does not
-- start failing writes.
ALTER TABLE public.agencies
  ADD CONSTRAINT agencies_subscription_tier_check
  CHECK (subscription_tier IN ('none','SP1','A1','Z1','Z3'));

-- ── 4. Billing preferences ───────────────────────────────────────────────────
-- billing_day: day of month (1–28) the monthly subscription recurs on. NULL for
-- annual plans and for monthly plans anchored to the signup date.
ALTER TABLE public.agencies
  ADD COLUMN IF NOT EXISTS billing_day SMALLINT
  CHECK (billing_day IS NULL OR (billing_day >= 1 AND billing_day <= 28));

ALTER TABLE public.agencies
  ADD COLUMN IF NOT EXISTS subscription_interval TEXT
  CHECK (subscription_interval IS NULL OR subscription_interval IN ('monthly','annual'));

COMMENT ON COLUMN public.agencies.billing_day IS
  'Day of month (1-28) the monthly subscription recurs on. NULL = anchored to signup date or annual plan.';
COMMENT ON COLUMN public.agencies.subscription_interval IS
  'Billing interval of the active subscription: monthly or annual.';

-- ── 5. Index for the event staff cap check ───────────────────────────────────
-- lib/entitlements.ts counts EventStaff per agency on every staff insert.
CREATE INDEX IF NOT EXISTS idx_staff_agency_role
  ON public.staff (agency_id, role);

COMMIT;
