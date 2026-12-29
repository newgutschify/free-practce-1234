-- ============================================================================
-- DUAL-MODULE PLATFORM SCHEMA (Supabase PostgreSQL)
-- STRICT SEPARATION RULE:
--   • Part 1 tables use prefix `cmp_` (Price Comparison at `/`)
--   • Part 2 tables use prefix `cpn_` (Gutscheine / Coupons at `/gutscheine`)
--   • ZERO foreign keys exist between `cmp_*` and `cpn_*`
--   • Shared infrastructure: `admin_users` and `slug_redirects`
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- SHARED INFRASTRUCTURE
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  role text not null default 'super_admin' check (role in ('super_admin', 'admin', 'editor')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.slug_redirects (
  id uuid primary key default gen_random_uuid(),
  module text not null check (module in ('comparison', 'coupons')),
  old_path text not null,
  new_path text not null,
  created_at timestamptz not null default now(),
  unique (module, old_path)
);

create index if not exists idx_slug_redirects_lookup on public.slug_redirects (module, old_path);

-- ----------------------------------------------------------------------------
-- PART 1: PRICE COMPARISON MODULE (cmp_*)
-- ----------------------------------------------------------------------------
create table if not exists public.cmp_categories (
  id uuid primary key default gen_random_uuid(),
  name_nl text not null,
  slug text not null unique,
  parent_id uuid references public.cmp_categories(id) on delete set null,
  description_nl text not null default '',
  icon_name text not null default 'Folder',
  meta_title text not null default '',
  meta_description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.cmp_merchants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  affiliate_network text not null default 'manual'
    check (affiliate_network in ('awin', 'tradetracker', 'daisycon', 'manual', 'other')),
  default_tracking_params text not null default '',
  is_trusted_nl boolean not null default true,
  rating numeric(2,1) not null default 4.5,
  created_at timestamptz not null default now()
);

create table if not exists public.cmp_products (
  id uuid primary key default gen_random_uuid(),
  title_nl text not null,
  slug text not null unique,
  brand text not null default '',
  sku text,
  ean_gtin text,
  description_nl text not null default '',
  image_url text not null default '',
  gallery_urls jsonb not null default '[]'::jsonb,
  specs jsonb not null default '[]'::jsonb,
  primary_category_id uuid not null references public.cmp_categories(id) on delete restrict,
  lowest_price_eur numeric(12,2) not null default 0,
  original_price_eur numeric(12,2) not null default 0,
  rating_avg numeric(2,1) not null default 4.6,
  review_count integer not null default 0,
  is_featured boolean not null default false,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cmp_products_ean on public.cmp_products (ean_gtin) where ean_gtin is not null;
create index if not exists idx_cmp_products_status on public.cmp_products (status, is_featured);

create table if not exists public.cmp_product_categories (
  product_id uuid not null references public.cmp_products(id) on delete cascade,
  category_id uuid not null references public.cmp_categories(id) on delete cascade,
  is_primary boolean not null default false,
  primary key (product_id, category_id)
);

create table if not exists public.cmp_product_offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.cmp_products(id) on delete cascade,
  merchant_id uuid not null references public.cmp_merchants(id) on delete cascade,
  external_product_id text,
  price_eur numeric(12,2) not null check (price_eur >= 0),
  old_price_eur numeric(12,2),
  shipping_cost_eur numeric(12,2) not null default 0,
  availability_status text not null default 'in_stock'
    check (availability_status in ('in_stock', 'limited', 'out_of_stock', 'preorder')),
  delivery_text text not null default '1–2 werkdagen',
  affiliate_url text not null,
  last_synced_at timestamptz not null default now()
);

create index if not exists idx_cmp_offers_product on public.cmp_product_offers (product_id);
create index if not exists idx_cmp_offers_external on public.cmp_product_offers (external_product_id) where external_product_id is not null;

create table if not exists public.cmp_price_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.cmp_products(id) on delete cascade,
  merchant_id uuid not null references public.cmp_merchants(id) on delete cascade,
  price_eur numeric(12,2) not null,
  recorded_at timestamptz not null default now()
);

create index if not exists idx_cmp_price_history_product on public.cmp_price_history (product_id, recorded_at desc);

create table if not exists public.cmp_import_jobs (
  id uuid primary key default gen_random_uuid(),
  network_name text not null check (network_name in ('awin', 'custom_csv')),
  file_name text not null,
  total_rows integer not null default 0,
  inserted_count integer not null default 0,
  updated_count integer not null default 0,
  skipped_count integer not null default 0,
  error_count integer not null default 0,
  mapping_json jsonb not null default '{}'::jsonb,
  errors jsonb not null default '[]'::jsonb,
  status text not null default 'completed' check (status in ('completed', 'failed')),
  created_at timestamptz not null default now()
);

create table if not exists public.cmp_cms_pages (
  id uuid primary key default gen_random_uuid(),
  title_nl text not null,
  slug text not null unique,
  content_mdx_or_html text not null default '',
  meta_title text not null default '',
  meta_description text not null default '',
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.cmp_blog_posts (
  id uuid primary key default gen_random_uuid(),
  title_nl text not null,
  slug text not null unique,
  excerpt_nl text not null default '',
  content_mdx_or_html text not null default '',
  cover_image_url text,
  category_id uuid references public.cmp_categories(id) on delete set null,
  meta_title text not null default '',
  meta_description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.cmp_blog_post_products (
  blog_post_id uuid not null references public.cmp_blog_posts(id) on delete cascade,
  product_id uuid not null references public.cmp_products(id) on delete cascade,
  sort_order integer not null default 0,
  primary key (blog_post_id, product_id)
);

create table if not exists public.cmp_affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.cmp_product_offers(id) on delete cascade,
  merchant_id uuid not null references public.cmp_merchants(id) on delete cascade,
  referrer text not null default '',
  clicked_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- PART 2: STANDALONE COUPONS / GUTSCHEINE MODULE (cpn_*)
-- ZERO foreign keys referencing any `cmp_*` table
-- ----------------------------------------------------------------------------
create table if not exists public.cpn_brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  website_url text not null,
  affiliate_url text not null,
  description text not null default '',
  meta_title text not null default '',
  meta_description text not null default '',
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cpn_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  parent_id uuid references public.cpn_categories(id) on delete set null,
  description text not null default '',
  meta_title text not null default '',
  meta_description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.cpn_deals (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.cpn_brands(id) on delete cascade,
  deal_type text not null default 'code' check (deal_type in ('code', 'deal')),
  title text not null,
  description text not null default '',
  code text,
  discount_badge text not null,
  min_spend_eur numeric(12,2),
  affiliate_url text not null,
  verified_at timestamptz,
  expires_at date,
  is_exclusive boolean not null default false,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  priority integer not null default 10,
  click_count integer not null default 0,
  success_rate integer not null default 98 check (success_rate between 0 and 100),
  terms jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cpn_deals_brand on public.cpn_deals (brand_id, is_active, priority);

create table if not exists public.cpn_deal_categories (
  deal_id uuid not null references public.cpn_deals(id) on delete cascade,
  category_id uuid not null references public.cpn_categories(id) on delete cascade,
  primary key (deal_id, category_id)
);

create table if not exists public.cpn_pages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  content_mdx_or_html text not null default '',
  meta_title text not null default '',
  meta_description text not null default '',
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.cpn_sponsored_offers (
  id uuid primary key default gen_random_uuid(),
  badge text not null check (badge in ('GESPONSERT', 'HOT OFFER')),
  title text not null,
  shop_name text not null,
  discount_text text not null,
  image_url text not null,
  affiliate_url text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.cpn_blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category_label text not null default 'SPARTIPPS',
  excerpt text not null default '',
  content_mdx_or_html text not null default '',
  cover_image_url text not null default '',
  published_at date not null default current_date,
  meta_title text not null default '',
  meta_description text not null default '',
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.cpn_newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  consent_accepted boolean not null default true,
  subscribed_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (Public Read on Published Rows, Service-Role Writes)
-- ----------------------------------------------------------------------------
alter table public.admin_users enable row level security;
alter table public.slug_redirects enable row level security;

alter table public.cmp_categories enable row level security;
alter table public.cmp_merchants enable row level security;
alter table public.cmp_products enable row level security;
alter table public.cmp_product_categories enable row level security;
alter table public.cmp_product_offers enable row level security;
alter table public.cmp_price_history enable row level security;
alter table public.cmp_import_jobs enable row level security;
alter table public.cmp_cms_pages enable row level security;
alter table public.cmp_blog_posts enable row level security;
alter table public.cmp_blog_post_products enable row level security;
alter table public.cmp_affiliate_clicks enable row level security;

alter table public.cpn_brands enable row level security;
alter table public.cpn_categories enable row level security;
alter table public.cpn_deals enable row level security;
alter table public.cpn_deal_categories enable row level security;
alter table public.cpn_pages enable row level security;
alter table public.cpn_sponsored_offers enable row level security;
alter table public.cpn_blog_posts enable row level security;
alter table public.cpn_newsletter_subscribers enable row level security;

-- Public read policies (strictly published/active only)
drop policy if exists "public_read_cmp_categories" on public.cmp_categories;
create policy "public_read_cmp_categories" on public.cmp_categories for select using (is_active = true);

drop policy if exists "public_read_cmp_merchants" on public.cmp_merchants;
create policy "public_read_cmp_merchants" on public.cmp_merchants for select using (true);

drop policy if exists "public_read_cmp_products" on public.cmp_products;
create policy "public_read_cmp_products" on public.cmp_products for select using (status = 'published');

drop policy if exists "public_read_cmp_offers" on public.cmp_product_offers;
create policy "public_read_cmp_offers" on public.cmp_product_offers for select using (true);

drop policy if exists "public_read_cmp_history" on public.cmp_price_history;
create policy "public_read_cmp_history" on public.cmp_price_history for select using (true);

drop policy if exists "public_read_cmp_pages" on public.cmp_cms_pages;
create policy "public_read_cmp_pages" on public.cmp_cms_pages for select using (is_published = true);

drop policy if exists "public_read_cmp_blogs" on public.cmp_blog_posts;
create policy "public_read_cmp_blogs" on public.cmp_blog_posts for select using (status = 'published');

drop policy if exists "public_read_cpn_brands" on public.cpn_brands;
create policy "public_read_cpn_brands" on public.cpn_brands for select using (is_active = true);

drop policy if exists "public_read_cpn_categories" on public.cpn_categories;
create policy "public_read_cpn_categories" on public.cpn_categories for select using (is_active = true);

drop policy if exists "public_read_cpn_deals" on public.cpn_deals;
create policy "public_read_cpn_deals" on public.cpn_deals for select using (is_active = true);

drop policy if exists "public_read_cpn_pages" on public.cpn_pages;
create policy "public_read_cpn_pages" on public.cpn_pages for select using (is_published = true);

drop policy if exists "public_read_cpn_sponsored_offers" on public.cpn_sponsored_offers;
create policy "public_read_cpn_sponsored_offers" on public.cpn_sponsored_offers for select using (is_active = true);

drop policy if exists "public_read_cpn_blog_posts" on public.cpn_blog_posts;
create policy "public_read_cpn_blog_posts" on public.cpn_blog_posts for select using (is_published = true);

-- Lock admin and private tables completely from anon/authenticated clients (server service_role bypasses RLS)
drop policy if exists "deny_admin_users" on public.admin_users;
create policy "deny_admin_users" on public.admin_users for all using (false);

drop policy if exists "deny_cmp_import_jobs" on public.cmp_import_jobs;
create policy "deny_cmp_import_jobs" on public.cmp_import_jobs for all using (false);

drop policy if exists "deny_cmp_clicks" on public.cmp_affiliate_clicks;
create policy "deny_cmp_clicks" on public.cmp_affiliate_clicks for all using (false);

drop policy if exists "deny_cpn_newsletter" on public.cpn_newsletter_subscribers;
create policy "deny_cpn_newsletter" on public.cpn_newsletter_subscribers for all using (false);

drop policy if exists "public_read_redirects" on public.slug_redirects;
create policy "public_read_redirects" on public.slug_redirects for select using (true);
