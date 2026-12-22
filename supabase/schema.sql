-- ============================================================
-- STOREFRONT DATABASE SCHEMA
-- Run this in Supabase SQL Editor (Dashboard > SQL Editor > New query)
-- Safe to run again: it upgrades functions, policies and permissions in place
-- and leaves your data alone.
-- ============================================================

-- ---------- PROFILES ----------
-- Mirrors auth.users, adds role for admin access
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

-- Auto-create a profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- CATEGORIES ----------
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

-- ---------- PRODUCTS ----------
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  price_paise bigint not null check (price_paise >= 0),  -- store price in paise (INR smallest unit) to avoid float issues
  compare_at_price_paise bigint,      -- optional "strike-through" price
  category_id uuid references categories(id) on delete set null,
  images text[] not null default '{}',
  stock int not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_active on products(is_active);

-- ---------- WISHLISTS ----------
create table if not exists wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, product_id)
);

-- ---------- ORDERS ----------
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','paid','failed','shipped','delivered','cancelled')),
  subtotal_paise bigint not null,
  shipping_paise bigint not null default 0,
  total_paise bigint not null,
  shipping_address jsonb,
  razorpay_order_id text unique,
  razorpay_payment_id text,
  razorpay_signature text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,   -- snapshot in case product changes later
  unit_price_paise bigint not null,
  quantity int not null check (quantity > 0)
);

create index if not exists idx_orders_user on orders(user_id);
create index if not exists idx_order_items_order on order_items(order_id);

-- Keep updated_at current on every change.
create or replace function public.set_updated_at()
returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on products;
create trigger products_set_updated_at
  before update on products
  for each row execute procedure public.set_updated_at();

drop trigger if exists orders_set_updated_at on orders;
create trigger orders_set_updated_at
  before update on orders
  for each row execute procedure public.set_updated_at();

-- Called by the server after a verified payment. Marks the order paid and
-- reduces stock in one transaction. Returns false, changing nothing, when the
-- order was already processed, so the browser and the webhook can both report
-- the same payment without stock being reduced twice.
create or replace function public.mark_order_paid(
  p_razorpay_order_id text,
  p_payment_id text,
  p_signature text default null
)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_order_id uuid;
begin
  update public.orders
  set status = 'paid',
      razorpay_payment_id = p_payment_id,
      razorpay_signature = p_signature
  where razorpay_order_id = p_razorpay_order_id
    and status in ('pending', 'failed')   -- failed: the customer retried and it worked
  returning id into v_order_id;

  if v_order_id is null then
    return false;
  end if;

  update public.products p
  set stock = greatest(p.stock - i.quantity, 0)
  from (
    select product_id, sum(quantity)::int as quantity
    from public.order_items
    where order_id = v_order_id and product_id is not null
    group by product_id
  ) i
  where p.id = i.product_id;

  return true;
end;
$$;

-- Replaced by mark_order_paid. The old version could be called by any visitor.
drop function if exists public.decrement_stock(uuid, int);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table profiles enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table wishlist_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

-- Helper: is the current user an admin?
create or replace function public.is_admin()
returns boolean
language sql security definer stable set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- Profiles: users see/edit their own row; admins see all.
-- Which columns they may edit is limited under PERMISSIONS below.
drop policy if exists "profiles_select_own_or_admin" on profiles;
create policy "profiles_select_own_or_admin" on profiles
  for select using (auth.uid() = id or public.is_admin());
drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Categories: public read, admin write
drop policy if exists "categories_public_read" on categories;
create policy "categories_public_read" on categories
  for select using (true);
drop policy if exists "categories_admin_write" on categories;
create policy "categories_admin_write" on categories
  for all using (public.is_admin()) with check (public.is_admin());

-- Products: public read of active products, admin full access
drop policy if exists "products_public_read" on products;
create policy "products_public_read" on products
  for select using (is_active = true or public.is_admin());
drop policy if exists "products_admin_write" on products;
create policy "products_admin_write" on products
  for all using (public.is_admin()) with check (public.is_admin());

-- Wishlist: only the owner
drop policy if exists "wishlist_owner_all" on wishlist_items;
create policy "wishlist_owner_all" on wishlist_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Orders: owner can read own orders; admin can read/update all.
-- Inserts happen from server (service role) during checkout, so no public insert policy is needed.
drop policy if exists "orders_owner_read" on orders;
create policy "orders_owner_read" on orders
  for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "orders_admin_update" on orders;
create policy "orders_admin_update" on orders
  for update using (public.is_admin());

drop policy if exists "order_items_owner_read" on order_items;
create policy "order_items_owner_read" on order_items
  for select using (
    exists (
      select 1 from orders o
      where o.id = order_items.order_id
      and (o.user_id = auth.uid() or public.is_admin())
    )
  );

-- ============================================================
-- PERMISSIONS
-- RLS decides which rows a visitor can reach; these grants decide which
-- operations and columns.
-- ============================================================
revoke all on profiles, categories, products, wishlist_items, orders, order_items
  from anon, authenticated;

grant select on categories, products to anon, authenticated;
grant insert, update, delete on categories, products to authenticated;  -- admins only, via RLS
grant select, insert, update, delete on wishlist_items to authenticated;
grant select on orders, order_items to authenticated;
grant update (status) on orders to authenticated;                       -- admins only, via RLS

-- `role` is deliberately left out, otherwise anyone could make themselves an
-- admin. Change it from the Supabase dashboard.
grant select on profiles to authenticated;
grant update (full_name, phone) on profiles to authenticated;

grant all on profiles, categories, products, wishlist_items, orders, order_items
  to service_role;

-- Server only.
revoke execute on function public.mark_order_paid(text, text, text)
  from public, anon, authenticated;
grant execute on function public.mark_order_paid(text, text, text) to service_role;

-- ============================================================
-- STORAGE: public "product-images" bucket, writable by admins only
-- ============================================================
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_write" on storage.objects;
create policy "product_images_admin_write" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());

-- ============================================================
-- SEED DATA (optional — remove or edit before running in production)
-- ============================================================
insert into categories (name, slug) values
  ('Apparel', 'apparel'),
  ('Home Goods', 'home-goods'),
  ('Accessories', 'accessories')
on conflict (slug) do nothing;
