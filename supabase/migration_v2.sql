-- Migration V2: Store Settings + Product Images
-- Run this in Supabase SQL Editor

-- 1. Store Settings table
create table if not exists public.store_settings (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null unique references public.stores (id) on delete cascade,
  store_name text not null default '',
  address text not null default '',
  phone text not null default '',
  logo_url text,
  updated_at timestamptz not null default now()
);

-- 2. Add image_url to products
alter table public.products add column if not exists image_url text;

-- 3. RLS for store_settings
alter table public.store_settings enable row level security;

create policy "store_settings_select_own" on public.store_settings
for select to authenticated
using (store_id = public.current_store_id());

create policy "store_settings_insert_own" on public.store_settings
for insert to authenticated
with check (store_id = public.current_store_id());

create policy "store_settings_update_own" on public.store_settings
for update to authenticated
using (store_id = public.current_store_id())
with check (store_id = public.current_store_id());

-- 4. Index
create index if not exists store_settings_store_id_idx on public.store_settings (store_id);

/*
  SUPABASE STORAGE SETUP (do this manually in Dashboard → Storage):

  1. Create a new bucket called "product-images"
  2. Set it to PUBLIC
  3. Add a policy for INSERT:
     - Name: "Authenticated users can upload"
     - Target roles: authenticated
     - WITH CHECK: true
  4. Add a policy for SELECT:
     - Name: "Public read access"
     - Target roles: anon, authenticated
     - USING: true
  5. Add a policy for DELETE:
     - Name: "Authenticated users can delete own"
     - Target roles: authenticated
     - USING: true
*/
