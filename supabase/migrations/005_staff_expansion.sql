-- =============================================================================
-- Zyntune Schema Expansion
-- Migration: 005_staff_expansion.sql
-- Run this in: Supabase Dashboard → SQL Editor
-- Adds new columns to `staff` table.
-- =============================================================================

-- 1. ADD NEW COLUMNS TO STAFF
ALTER TABLE staff
ADD COLUMN permission TEXT DEFAULT 'assistant' CHECK (permission IN ('event_editor', 'assistant', 'view_only')),
ADD COLUMN active BOOLEAN DEFAULT TRUE,
ADD COLUMN color TEXT,
ADD COLUMN initials TEXT;
