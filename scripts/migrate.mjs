#!/usr/bin/env node
/**
 * scripts/migrate.mjs
 * Applies the upQue core schema to Supabase via direct Postgres connection.
 * Uses the `pg` npm package (already a transitive dep in most Next.js projects).
 *
 * Usage: node scripts/migrate.mjs
 */

import pg from 'pg';

const { Client } = pg;

const client = new Client({
  host: 'db.zesywyuufphnhtiuyjvh.supabase.co',
  port: 5432,
  database: 'postgres',
  user: 'postgres',
  password: '[9DriPdikkkx3',
  ssl: { rejectUnauthorized: false },
});

const MIGRATION = /* sql */ `
-- ── 1. profiles table ───────────────────────────────────────────────────────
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

-- ── 2. updated_at auto-trigger ───────────────────────────────────────────────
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

-- ── 3. Auto-create profile on every new Supabase Auth signup ────────────────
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

-- ── 4. Row-Level Security ───────────────────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own"     ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own"     ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_service" ON public.profiles;

CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_select_service"
  ON public.profiles FOR SELECT
  USING (auth.role() = 'service_role');

-- ── 5. Seed dev accounts ────────────────────────────────────────────────────
DO $$
DECLARE
  planner_id UUID;
  client_id  UUID;
BEGIN
  SELECT id INTO planner_id FROM auth.users WHERE email = 'planner-dev@upque.app' LIMIT 1;
  IF planner_id IS NOT NULL THEN
    INSERT INTO public.profiles (id, role, full_name, onboarded)
    VALUES (planner_id, 'Mastermind', 'Dev Planner', TRUE)
    ON CONFLICT (id) DO UPDATE SET role = 'Mastermind', onboarded = TRUE;
    RAISE NOTICE 'Seeded dev planner: %', planner_id;
  ELSE
    RAISE NOTICE 'Dev planner account not found (planner-dev@upque.app) - skipping seed';
  END IF;

  SELECT id INTO client_id FROM auth.users WHERE email = 'client-dev@upque.app' LIMIT 1;
  IF client_id IS NOT NULL THEN
    INSERT INTO public.profiles (id, role, full_name, onboarded)
    VALUES (client_id, 'Client', 'Dev Client', TRUE)
    ON CONFLICT (id) DO UPDATE SET role = 'Client', onboarded = TRUE;
    RAISE NOTICE 'Seeded dev client: %', client_id;
  ELSE
    RAISE NOTICE 'Dev client account not found (client-dev@upque.app) - skipping seed';
  END IF;
END $$;
`;

const VERIFY = `
SELECT id, role, full_name, onboarded, created_at
FROM public.profiles
ORDER BY created_at;
`;

async function run() {
  console.log('\n🚀  upQue — core schema migration\n');
  console.log(`   Host: db.zesywyuufphnhtiuyjvh.supabase.co`);
  console.log(`   DB:   postgres\n`);

  try {
    await client.connect();
    console.log('✅  Connected to Supabase Postgres\n');

    console.log('⏳  Applying migration…');
    await client.query(MIGRATION);
    console.log('✅  Migration applied successfully\n');

    console.log('🔍  Verifying profiles table:');
    const { rows } = await client.query(VERIFY);
    if (rows.length === 0) {
      console.log('   ℹ️  Table created — no rows yet (dev accounts will be seeded on next login)');
    } else {
      rows.forEach(r =>
        console.log(`   • ${(r.full_name ?? '(unnamed)').padEnd(16)} role=${r.role.padEnd(12)} onboarded=${r.onboarded}`)
      );
    }

    console.log('\n🎉  All done. Auth will now work correctly.\n');
  } catch (err) {
    console.error('\n❌  Migration failed:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
