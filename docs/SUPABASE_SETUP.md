# Supabase & Dual-Module Setup Guide

This project enforces **strict separation** between two independent public modules inside a single codebase:

- **Part 1 — Price Comparison (`/`):** Tables prefixed `cmp_*` (`cmp_categories`, `cmp_merchants`, `cmp_products`, `cmp_product_categories`, `cmp_product_offers`, `cmp_price_history`, `cmp_import_jobs`, `cmp_cms_pages`, `cmp_blog_posts`, `cmp_blog_post_products`, `cmp_affiliate_clicks`). Sitemap: `/sitemap-comparison.xml`.
- **Part 2 — Gutscheine / Coupons (`/gutscheine`):** Tables prefixed `cpn_*` (`cpn_brands`, `cpn_categories`, `cpn_deals`, `cpn_deal_categories`, `cpn_pages`). Sitemap: `/gutscheine/sitemap.xml`.
- **Shared Infrastructure:** `admin_users` and `slug_redirects` (`module` is `'comparison'` or `'coupons'`).
- **Zero foreign keys** exist between `cmp_*` and `cpn_*`.

## 1. Environment Variables (`.env` / `.env.local` / Hostinger)

```bash
# Required for signing HTTP-only admin sessions (use 32+ random chars in production)
SESSION_SECRET="replace-with-long-random-secret"

# Initial admin credentials (hashed with salted scrypt at seed/runtime)
ADMIN_USERNAME="shahzaib"
ADMIN_PASSWORD="your-strong-password-here"

# Optional: canonical public URL used in XML sitemaps
APP_URL="https://www.yourdomain.nl"

# Supabase (when running migrations / direct PostgreSQL scripts)
SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
```

## 2. Run Migrations & Seed

1. Open your Supabase **SQL Editor** and run `supabase/migrations/0001_initial_schema.sql`.
2. Run `supabase/seed.sql` to populate both modules independently (idempotent).
3. Hash and create the initial admin user safely from environment variables:
   ```bash
   ADMIN_USERNAME=shahzaib ADMIN_PASSWORD="your-strong-password" npx tsx supabase/seed-admin.ts
   ```
4. Never commit real passwords or service-role keys to Git.

## 3. Separate XML Sitemaps

Submit these independently to Search Console for each module:
- Price Comparison: `https://www.yourdomain.nl/sitemap-comparison.xml`
- Gutscheine / Coupons: `https://www.yourdomain.nl/gutscheine/sitemap.xml`
