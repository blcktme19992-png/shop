-- 收銀台中台完整資料庫
-- 請在 Supabase SQL Editor 整份執行。
-- 新專案與既有專案都可以重複執行。

create extension if not exists "pgcrypto";

create table if not exists public.platform_settings (
  id integer primary key default 1 check (id = 1),
  default_currency text not null default 'HKD',
  default_fee_percent numeric(8,4) not null default 3,
  default_fee_fixed numeric(12,2) not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id)
values (1)
on conflict (id) do nothing;

create table if not exists public.sites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  kind text not null check (kind in ('shop', 'franchise')),
  currency text not null default 'HKD',
  fee_percent numeric(8,4) not null default 3,
  fee_fixed numeric(12,2) not null default 0,
  api_key_hash text,
  api_key_prefix text,
  status text not null default 'active' check (status in ('active', 'disabled')),
  success_url text,
  cancel_url text,
  notify_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('platform_admin', 'merchant', 'member')),
  site_id uuid references public.sites(id) on delete set null,
  email text not null,
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null,
  username text,
  full_name text,
  created_at timestamptz not null default now(),
  unique (site_id, email)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites(id) on delete cascade,
  slug text not null,
  sku text,
  name text not null,
  description text,
  price numeric(12,2) not null default 0,
  currency text not null default 'HKD',
  image_url text,
  source_path text,
  stock_unlimited boolean not null default true,
  stock_qty integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site_id, slug)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique,
  site_id uuid not null references public.sites(id),
  member_id uuid references public.members(id),
  status text not null default 'paying' check (status in ('paying', 'paid', 'shipping', 'shipped', 'pending', 'failed', 'cancelled')),
  currency text not null,
  subtotal numeric(12,2) not null,
  fee_percent numeric(8,4) not null,
  fee_fixed numeric(12,2) not null,
  platform_fee numeric(12,2) not null default 0,
  merchant_amount numeric(12,2) not null default 0,
  success_url text,
  cancel_url text,
  source text not null default 'storefront',
  customer_email text,
  customer_name text,
  customer_phone text,
  billing jsonb,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id),
  sku text,
  name text not null,
  unit_price numeric(12,2) not null,
  quantity integer not null check (quantity > 0),
  line_total numeric(12,2) not null
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'mock',
  status text not null check (status in ('pending', 'succeeded', 'failed')),
  amount numeric(12,2) not null,
  currency text not null,
  raw_payload jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  site_id uuid not null references public.sites(id),
  entry_type text not null check (entry_type in ('sale', 'platform_fee', 'merchant_payable')),
  amount numeric(12,2) not null,
  currency text not null,
  created_at timestamptz not null default now()
);

-- 既有資料表補欄位
alter table public.sites add column if not exists notify_email text;
alter table public.members add column if not exists username text;
alter table public.orders add column if not exists customer_email text;
alter table public.orders add column if not exists customer_name text;
alter table public.orders add column if not exists customer_phone text;
alter table public.orders add column if not exists billing jsonb;

create table if not exists public.password_resets (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  site_id uuid references public.sites(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  to_email text not null,
  subject text not null,
  body text not null,
  kind text not null,
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'skipped')),
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists idx_products_site on public.products(site_id);
create index if not exists idx_orders_site on public.orders(site_id);
create index if not exists idx_members_site on public.members(site_id);
create index if not exists idx_ledger_site on public.ledger_entries(site_id);
create unique index if not exists idx_members_site_username
  on public.members (site_id, username)
  where username is not null;

alter table public.platform_settings enable row level security;
alter table public.sites enable row level security;
alter table public.profiles enable row level security;
alter table public.members enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.password_resets enable row level security;
alter table public.email_outbox enable row level security;

-- 後台與 API 走 service role，前端不直接讀寫這些表。
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on public.password_resets to service_role;
grant all on public.email_outbox to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

-- 幣別改為港幣。金額數字維持不變。
alter table public.platform_settings alter column default_currency set default 'HKD';
alter table public.sites alter column currency set default 'HKD';
alter table public.products alter column currency set default 'HKD';
update public.platform_settings set default_currency = 'HKD', updated_at = now() where id = 1;
update public.sites set currency = 'HKD', updated_at = now() where currency is distinct from 'HKD';
update public.products set currency = 'HKD', updated_at = now() where currency is distinct from 'HKD';
update public.orders set currency = 'HKD', updated_at = now() where currency is distinct from 'HKD';
update public.payments set currency = 'HKD' where currency is distinct from 'HKD';
update public.ledger_entries set currency = 'HKD' where currency is distinct from 'HKD';

-- 訂單狀態改為：付款中、已付款、發貨中、已發貨
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders alter column status set default 'paying';
update public.orders set status = 'paying', updated_at = now() where status in ('pending', 'failed', 'cancelled');
alter table public.orders add constraint orders_status_check
  check (status in ('paying', 'paid', 'shipping', 'shipped', 'pending', 'failed', 'cancelled'));
