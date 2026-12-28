-- ============================================================================
-- Migration 017: Lock down Row Level Security across all 11 tables
-- ----------------------------------------------------------------------------
-- All server-side database access in this application goes through
-- lib/supabase/admin.ts (SUPABASE_SERVICE_ROLE_KEY), which bypasses RLS.
-- Direct anon/authenticated access via Supabase PostgREST is not used.
--
-- This migration:
-- 1. Enables RLS on billiard_game_entries and station_game_entries
--    (created in migrations 013 and 014 without RLS).
-- 2. Drops the temporary permissive mvp_allow_all_* policies from 001.
--
-- Result: RLS is enabled on all 11 tables with no permissive policies,
-- denying direct anon/authenticated access by default while preserving
-- server-side service_role operations.
--
-- NOTE: Do NOT run against an existing production database until
-- supabase_migrations.schema_migrations has been inspected and approved.
-- ============================================================================

-- 1. Enable RLS on tables created after migration 001
ALTER TABLE public.billiard_game_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.station_game_entries ENABLE ROW LEVEL SECURITY;

-- 2. Drop temporary permissive MVP policies (idempotent)
DROP POLICY IF EXISTS "mvp_allow_all_shops" ON public.shops;
DROP POLICY IF EXISTS "mvp_allow_all_users" ON public.users;
DROP POLICY IF EXISTS "mvp_allow_all_stations" ON public.stations;
DROP POLICY IF EXISTS "mvp_allow_all_pricing_rules" ON public.pricing_rules;
DROP POLICY IF EXISTS "mvp_allow_all_shifts" ON public.shifts;
DROP POLICY IF EXISTS "mvp_allow_all_sessions" ON public.sessions;
DROP POLICY IF EXISTS "mvp_allow_all_products" ON public.products;
DROP POLICY IF EXISTS "mvp_allow_all_sale_items" ON public.sale_items;
DROP POLICY IF EXISTS "mvp_allow_all_expenses" ON public.expenses;
