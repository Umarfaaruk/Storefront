-- ============================================================
-- STOREFRONT DATABASE SCHEMA
-- Run this in Supabase SQL Editor (Dashboard > SQL Editor > New query)
-- ============================================================

-- Extensions
create extension if not exists "uuid-ossp";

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
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- CATEGORIES ----------
create table if not exists categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

-- ---------- PRODUCTS ----------
create table if not exists products (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  description text,
  price_paise bigint not null,        -- store price in paise (INR smallest unit) to avoid float issues
  compare_at_price_paise bigint,      -- optional "strike-through" price
  category_id uuid references categories(id) on delete set null,
  images text[] not null default '{}',
  stock int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_active on products(is_active);

-- ---------- WISHLISTS ----------
create table if not exists wishlist_items (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, product_id)
);

-- ---------- ORDERS ----------
create table if not exists orders (
  id uuid primary key default uuid_generate_v4(),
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
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,   -- snapshot in case product changes later
  unit_price_paise bigint not null,
  quantity int not null check (quantity > 0)
);

create index if not exists idx_orders_user on orders(user_id);
create index if not exists idx_order_items_order on order_items(order_id);

-- Called after a verified payment to reduce stock for each purchased line.
-- SECURITY DEFINER so it can run from the service-role checkout/webhook routes.
create or replace function public.decrement_stock(p_product_id uuid, p_quantity int)
returns void as $$
begin
  update products
  set stock = greatest(stock - p_quantity, 0),
      updated_at = now()
  where id = p_product_id;
end;
$$ language plpgsql security definer;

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
returns boolean as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- Profiles: users see/edit their own row; admins see all
create policy "profiles_select_own_or_admin" on profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_update_own" on profiles
  for update using (auth.uid() = id);

-- Categories: public read, admin write
create policy "categories_public_read" on categories
  for select using (true);
create policy "categories_admin_write" on categories
  for all using (public.is_admin()) with check (public.is_admin());

-- Products: public read of active products, admin full access
create policy "products_public_read" on products
  for select using (is_active = true or public.is_admin());
create policy "products_admin_write" on products
  for all using (public.is_admin()) with check (public.is_admin());

-- Wishlist: only the owner
create policy "wishlist_owner_all" on wishlist_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Orders: owner can read own orders; admin can read/update all.
-- Inserts happen from server (service role) during checkout, so no public insert policy is needed.
create policy "orders_owner_read" on orders
  for select using (auth.uid() = user_id or public.is_admin());
create policy "orders_admin_update" on orders
  for update using (public.is_admin());

create policy "order_items_owner_read" on order_items
  for select using (
    exists (
      select 1 from orders o
      where o.id = order_items.order_id
      and (o.user_id = auth.uid() or public.is_admin())
    )
  );

-- ============================================================
-- STORAGE — product images bucket
-- Create the bucket first: Dashboard > Storage > New bucket > "product-images" > Public bucket ✓
-- Then run the policies below (bucket must exist before these will apply).
-- ============================================================
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'product-images');

create policy "product_images_admin_write" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());

create policy "product_images_admin_update" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());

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
