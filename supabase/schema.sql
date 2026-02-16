create extension if not exists "pgcrypto";

create type public.user_role as enum ('admin', 'cashier');

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  store_id uuid not null references public.stores (id) on delete restrict,
  role public.user_role not null,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete restrict,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete restrict,
  category_id uuid references public.categories (id) on delete set null,
  name text not null,
  sku text not null,
  price numeric(12,2) not null check (price >= 0),
  cost_price numeric(12,2) not null check (cost_price >= 0),
  stock integer not null check (stock >= 0),
  created_at timestamptz not null default now()
);

create index if not exists products_store_id_idx on public.products (store_id);
create index if not exists products_store_id_sku_idx on public.products (store_id, sku);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete restrict,
  user_id uuid not null references auth.users (id) on delete restrict,
  total numeric(12,2) not null check (total >= 0),
  paid_amount numeric(12,2) not null check (paid_amount >= 0),
  change_amount numeric(12,2) not null check (change_amount >= 0),
  payment_method text not null default 'cash',
  created_at timestamptz not null default now()
);

create index if not exists transactions_store_created_idx on public.transactions (store_id, created_at desc);

create table if not exists public.transaction_items (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity integer not null check (quantity > 0),
  price numeric(12,2) not null check (price >= 0),
  cost_price numeric(12,2) not null check (cost_price >= 0),
  subtotal numeric(12,2) not null check (subtotal >= 0)
);

create index if not exists transaction_items_transaction_id_idx on public.transaction_items (transaction_id);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete restrict,
  title text not null,
  amount numeric(12,2) not null check (amount >= 0),
  category text not null,
  created_at timestamptz not null default now()
);

create index if not exists expenses_store_created_idx on public.expenses (store_id, created_at desc);

create or replace function public.current_store_id()
returns uuid
language sql
stable
as $$
  select up.store_id
  from public.user_profiles up
  where up.id = auth.uid()
$$;

create or replace function public.create_pos_transaction(p_paid_amount numeric, p_items jsonb)
returns table (transaction_id uuid, change_amount numeric, total numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store_id uuid;
  v_transaction_id uuid;
  v_total numeric := 0;
  v_change numeric := 0;
  v_item record;
  v_product record;
begin
  if auth.uid() is null then
    raise exception 'unauthorized';
  end if;

  select up.store_id into v_store_id
  from public.user_profiles up
  where up.id = auth.uid();

  if v_store_id is null then
    raise exception 'profile_not_found';
  end if;

  if p_items is null
    or jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart';
  end if;

  for v_item in
    with raw_items as (
      select
        (elem->>'product_id')::uuid as product_id,
        (elem->>'quantity')::int as quantity
      from jsonb_array_elements(p_items) elem
    )
    select product_id, sum(quantity)::int as quantity
    from raw_items
    group by product_id
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'invalid_quantity';
    end if;

    select id, price, cost_price, stock
      into v_product
    from public.products
    where store_id = v_store_id and id = v_item.product_id
    for update;

    if not found then
      raise exception 'product_not_found';
    end if;

    if v_product.stock < v_item.quantity then
      raise exception 'insufficient_stock';
    end if;

    v_total := v_total + (v_product.price * v_item.quantity);
  end loop;

  if p_paid_amount < v_total then
    raise exception 'paid_amount_too_small';
  end if;

  v_change := p_paid_amount - v_total;

  insert into public.transactions (store_id, user_id, total, paid_amount, change_amount, payment_method)
  values (v_store_id, auth.uid(), v_total, p_paid_amount, v_change, 'cash')
  returning id into v_transaction_id;

  for v_item in
    with raw_items as (
      select
        (elem->>'product_id')::uuid as product_id,
        (elem->>'quantity')::int as quantity
      from jsonb_array_elements(p_items) elem
    )
    select product_id, sum(quantity)::int as quantity
    from raw_items
    group by product_id
  loop
    select id, price, cost_price
      into v_product
    from public.products
    where store_id = v_store_id and id = v_item.product_id
    for update;

    insert into public.transaction_items (transaction_id, product_id, quantity, price, cost_price, subtotal)
    values (
      v_transaction_id,
      v_item.product_id,
      v_item.quantity,
      v_product.price,
      v_product.cost_price,
      v_product.price * v_item.quantity
    );

    update public.products
    set stock = stock - v_item.quantity
    where store_id = v_store_id and id = v_item.product_id;
  end loop;

  return query
  select v_transaction_id, v_change, v_total;
end;
$$;

revoke all on function public.create_pos_transaction(numeric, jsonb) from public;
grant execute on function public.create_pos_transaction(numeric, jsonb) to authenticated;

alter table public.stores enable row level security;
alter table public.user_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_items enable row level security;
alter table public.expenses enable row level security;

create policy "stores_select_own" on public.stores
for select to authenticated
using (
  exists (
    select 1 from public.user_profiles up
    where up.id = auth.uid() and up.store_id = stores.id
  )
);

create policy "profiles_select_own" on public.user_profiles
for select to authenticated
using (id = auth.uid());

create policy "categories_rw_own_store" on public.categories
for all to authenticated
using (store_id = public.current_store_id())
with check (store_id = public.current_store_id());

create policy "products_rw_own_store" on public.products
for all to authenticated
using (store_id = public.current_store_id())
with check (store_id = public.current_store_id());

create policy "expenses_rw_own_store" on public.expenses
for all to authenticated
using (store_id = public.current_store_id())
with check (store_id = public.current_store_id());

create policy "transactions_select_own_store" on public.transactions
for select to authenticated
using (store_id = public.current_store_id());

create policy "transactions_insert_own_store" on public.transactions
for insert to authenticated
with check (store_id = public.current_store_id() and user_id = auth.uid());

create policy "transaction_items_select_own_store" on public.transaction_items
for select to authenticated
using (
  exists (
    select 1
    from public.transactions t
    where t.id = transaction_items.transaction_id
      and t.store_id = public.current_store_id()
  )
);

