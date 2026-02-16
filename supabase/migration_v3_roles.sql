-- Migration v3: Rename role 'admin' → 'owner'
-- Run this in Supabase SQL Editor

-- Step 1: Add new enum value
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'owner';

-- Step 2: Update existing rows
UPDATE public.user_profiles
SET role = 'owner'
WHERE role = 'admin';

-- Note: PostgreSQL does not support removing enum values directly.
-- The 'admin' value will remain in the enum but will no longer be used.
-- All new code references 'owner' exclusively.

-- Step 3: Verify
-- SELECT role, count(*) FROM user_profiles GROUP BY role;
