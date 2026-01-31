-- Fix Row Level Security for advisories table
-- Run this in Supabase Dashboard → SQL Editor

-- Enable RLS on advisories (if not already)
ALTER TABLE advisories ENABLE ROW LEVEL SECURITY;

-- Drop existing policies that might block inserts (adjust names if your project uses different ones)
DROP POLICY IF EXISTS "Users can insert advisories for own crops" ON advisories;
DROP POLICY IF EXISTS "Users can read advisories for own crops" ON advisories;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON advisories;
DROP POLICY IF EXISTS "Enable read for users based on crop ownership" ON advisories;

-- Allow INSERT: user can only insert advisories for crops they own (crop_id → crops.user_id = auth.uid())
CREATE POLICY "Users can insert advisories for own crops"
ON advisories
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM crops
    WHERE crops.id = advisories.crop_id
    AND crops.user_id = auth.uid()
  )
);

-- Allow SELECT: user can only read advisories for their own crops
CREATE POLICY "Users can read advisories for own crops"
ON advisories
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM crops
    WHERE crops.id = advisories.crop_id
    AND crops.user_id = auth.uid()
  )
);

-- Optional: allow DELETE/UPDATE for own crop advisories (uncomment if needed)
-- CREATE POLICY "Users can update advisories for own crops"
-- ON advisories FOR UPDATE TO authenticated
-- USING (EXISTS (SELECT 1 FROM crops WHERE crops.id = advisories.crop_id AND crops.user_id = auth.uid()));
-- CREATE POLICY "Users can delete advisories for own crops"
-- ON advisories FOR DELETE TO authenticated
-- USING (EXISTS (SELECT 1 FROM crops WHERE crops.id = advisories.crop_id AND crops.user_id = auth.uid()));
