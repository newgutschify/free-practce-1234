-- HuisTuinVergelijk.nl — Production PostgreSQL / Supabase Migration
-- Covers all 12 core tables + SEO slug_redirects + affiliate click tracking + RLS

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper: updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. admin_users
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'editor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. categories (supports nested sub-categories via self-FK parent_id)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_nl TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  parent_id UUID NULL REFERENCES public.categories(id) ON DELETE SET NULL,
  description_nl TEXT NOT NULL DEFAULT '',
  icon_name TEXT NOT NULL DEFAULT 'Folder',
  meta_title TEXT NOT NULL DEFAULT '',
  meta_description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON public.categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_active_sort ON public.categories(is_active, sort_order);

-- 3. merchants
CREATE TABLE IF NOT EXISTS public.merchants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT NULL,
  affiliate_network TEXT NOT NULL DEFAULT 'manual'
    CHECK (affiliate_network IN ('awin', 'tradetracker', 'daisycon', 'manual', 'other')),
  default_tracking_params TEXT NOT NULL DEFAULT '',
  is_trusted_nl BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_nl TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  brand TEXT NOT NULL DEFAULT '',
  sku TEXT NULL,
  ean_gtin TEXT NULL,
  description_nl TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  specs JSONB NOT NULL DEFAULT '[]'::jsonb,
  primary_category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  lowest_price_eur NUMERIC(10, 2) NULL,
  original_price_eur NUMERIC(10, 2) NULL,
  rating_avg NUMERIC(3, 2) NOT NULL DEFAULT 4.50,
  review_count INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(primary_category_id);
CREATE INDEX IF NOT EXISTS idx_products_ean ON public.products(ean_gtin) WHERE ean_gtin IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_status_featured ON public.products(status, is_featured);
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. product_categories (multi-category join table)
CREATE TABLE IF NOT EXISTS public.product_categories (
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (product_id, category_id)
);

-- 6. product_offers
CREATE TABLE IF NOT EXISTS public.product_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  external_product_id TEXT NULL,
  price_eur NUMERIC(10, 2) NOT NULL CHECK (price_eur >= 0),
  old_price_eur NUMERIC(10, 2) NULL CHECK (old_price_eur IS NULL OR old_price_eur >= 0),
  shipping_cost_eur NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_cost_eur >= 0),
  availability_status TEXT NOT NULL DEFAULT 'in_stock'
    CHECK (availability_status IN ('in_stock', 'limited', 'out_of_stock', 'preorder')),
  delivery_text TEXT NOT NULL DEFAULT '1–2 werkdagen',
  affiliate_url TEXT NOT NULL,
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (merchant_id, external_product_id)
);
CREATE INDEX IF NOT EXISTS idx_offers_product_price ON public.product_offers(product_id, price_eur);

-- 7. price_history
CREATE TABLE IF NOT EXISTS public.price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  price_eur NUMERIC(10, 2) NOT NULL CHECK (price_eur >= 0),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_price_history_product_time ON public.price_history(product_id, recorded_at DESC);

-- 8. coupons
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  title_nl TEXT NOT NULL,
  description_nl TEXT NOT NULL DEFAULT '',
  code TEXT NULL,
  discount_label TEXT NOT NULL,
  min_spend_eur NUMERIC(10, 2) NULL,
  affiliate_url TEXT NOT NULL,
  category_id UUID NULL REFERENCES public.categories(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ NULL,
  expires_at TIMESTAMPTZ NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  used_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON public.coupons(is_active, expires_at);

-- 9. import_jobs
CREATE TABLE IF NOT EXISTS public.import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network_name TEXT NOT NULL CHECK (network_name IN ('awin', 'custom_csv')),
  file_name TEXT NOT NULL,
  total_rows INTEGER NOT NULL DEFAULT 0,
  inserted_count INTEGER NOT NULL DEFAULT 0,
  updated_count INTEGER NOT NULL DEFAULT 0,
  skipped_count INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  mapping_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  errors_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. cms_pages
CREATE TABLE IF NOT EXISTS public.cms_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_nl TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  content_mdx_or_html TEXT NOT NULL DEFAULT '',
  meta_title TEXT NOT NULL DEFAULT '',
  meta_description TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_cms_pages_updated_at
  BEFORE UPDATE ON public.cms_pages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. blog_posts
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_nl TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt_nl TEXT NOT NULL DEFAULT '',
  content_mdx_or_html TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT NULL,
  category_id UUID NULL REFERENCES public.categories(id) ON DELETE SET NULL,
  meta_title TEXT NOT NULL DEFAULT '',
  meta_description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_blog_posts_updated_at
  BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 12. blog_post_products (join table with ordering)
CREATE TABLE IF NOT EXISTS public.blog_post_products (
  blog_post_id UUID NOT NULL REFERENCES public.blog_posts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (blog_post_id, product_id)
);

-- Bonus SEO table: slug_redirects (308 permanent redirects on slug change)
CREATE TABLE IF NOT EXISTS public.slug_redirects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('category', 'product', 'page', 'blog')),
  old_slug TEXT NOT NULL,
  new_slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entity_type, old_slug)
);

-- Bonus tracking table: affiliate_clicks (/go/[offerId])
CREATE TABLE IF NOT EXISTS public.affiliate_clicks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id UUID NOT NULL REFERENCES public.product_offers(id) ON DELETE CASCADE,
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  referrer TEXT NULL,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-recalculate lowest_price_eur on product_offers mutation
CREATE OR REPLACE FUNCTION public.recalc_product_lowest_price()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_product_id UUID := COALESCE(NEW.product_id, OLD.product_id);
BEGIN
  UPDATE public.products
  SET lowest_price_eur = (
    SELECT MIN(price_eur + shipping_cost_eur)
    FROM public.product_offers
    WHERE product_id = v_product_id AND availability_status <> 'out_of_stock'
  )
  WHERE id = v_product_id;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_offers_recalc_lowest
  AFTER INSERT OR UPDATE OR DELETE ON public.product_offers
  FOR EACH ROW EXECUTE FUNCTION public.recalc_product_lowest_price();

-- Enable Row Level Security (public read for published storefront records; mutations via service role)
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_post_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slug_redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_clicks ENABLE ROW LEVEL SECURITY;

-- Public read policies (anon/authenticated storefront)
CREATE POLICY "Public read active categories" ON public.categories FOR SELECT USING (is_active = TRUE);
CREATE POLICY "Public read trusted merchants" ON public.merchants FOR SELECT USING (TRUE);
CREATE POLICY "Public read published products" ON public.products FOR SELECT USING (status = 'published');
CREATE POLICY "Public read product categories" ON public.product_categories FOR SELECT USING (TRUE);
CREATE POLICY "Public read product offers" ON public.product_offers FOR SELECT USING (TRUE);
CREATE POLICY "Public read price history" ON public.price_history FOR SELECT USING (TRUE);
CREATE POLICY "Public read active coupons" ON public.coupons FOR SELECT USING (is_active = TRUE);
CREATE POLICY "Public read published cms pages" ON public.cms_pages FOR SELECT USING (is_published = TRUE);
CREATE POLICY "Public read published blog posts" ON public.blog_posts FOR SELECT USING (status = 'published');
CREATE POLICY "Public read blog post products" ON public.blog_post_products FOR SELECT USING (TRUE);
CREATE POLICY "Public read slug redirects" ON public.slug_redirects FOR SELECT USING (TRUE);
-- Note: admin_users, import_jobs, affiliate_clicks have NO public policies (service role only).
