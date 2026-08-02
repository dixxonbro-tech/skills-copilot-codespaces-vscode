-- ============================================================
-- upQue: Core Schema Migration
-- Run against: db.zesywyuufphnhtiuyjvh.supabase.co
-- ============================================================

-- ── 1. profiles ─────────────────────────────────────────────
-- Linked 1:1 to auth.users. Stores the user's role and basic
-- metadata. The `role` column is what login/page.tsx reads to
-- enforce portal routing (planner vs client).
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role        TEXT NOT NULL DEFAULT 'EventStaff'
                CHECK (role IN ('Mastermind','Coordinator','DJ','Vendor','EventStaff','Client')),
  full_name   TEXT,
  avatar_url  TEXT,
  agency_name TEXT,
  phone       TEXT,
  onboarded   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ── 2. Auto-create profile on new signup ─────────────────────
-- When a new user signs up via Supabase Auth (email or OAuth),
-- this trigger inserts a minimal profiles row automatically.
-- The onboarding flow then fills in the role, agency_name, etc.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── 3. Row-Level Security ────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Service role (used by /api routes) can read all profiles
DROP POLICY IF EXISTS "profiles_select_service" ON public.profiles;
CREATE POLICY "profiles_select_service"
  ON public.profiles FOR SELECT
  USING (auth.role() = 'service_role');

-- ── 4. Seed dev accounts ─────────────────────────────────────
-- Back-fill profiles for the dev test accounts created via the
-- Supabase signup API (planner-dev@upque.app, client-dev@upque.app).
-- Uses DO block so it's safe to re-run (ON CONFLICT = no-op).
DO $$
DECLARE
  planner_id UUID;
  client_id  UUID;
BEGIN
  -- Look up the dev planner account
  SELECT id INTO planner_id
  FROM auth.users
  WHERE email = 'planner-dev@upque.app'
  LIMIT 1;

  IF planner_id IS NOT NULL THEN
    INSERT INTO public.profiles (id, role, full_name, onboarded)
    VALUES (planner_id, 'Mastermind', 'Dev Planner', TRUE)
    ON CONFLICT (id) DO UPDATE
      SET role = 'Mastermind', onboarded = TRUE;
  END IF;

  -- Look up the dev client account
  SELECT id INTO client_id
  FROM auth.users
  WHERE email = 'client-dev@upque.app'
  LIMIT 1;

  IF client_id IS NOT NULL THEN
    INSERT INTO public.profiles (id, role, full_name, onboarded)
    VALUES (client_id, 'Client', 'Dev Client', TRUE)
    ON CONFLICT (id) DO UPDATE
      SET role = 'Client', onboarded = TRUE;
  END IF;
END $$;

-- ── 5. Verify ────────────────────────────────────────────────
SELECT id, role, full_name, onboarded FROM public.profiles;
