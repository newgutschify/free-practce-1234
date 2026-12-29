# HuisTuinVergelijk.nl — Supabase & Environment Setup

## 1. Environment Variables (`.env.local`)
Copy `.env.example` to `.env.local` and configure:

```env
ADMIN_USERNAME=shahzaib
ADMIN_PASSWORD=<choose-a-strong-password>
SESSION_SECRET=<output of: openssl rand -hex 32>

NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

## 2. Database Migration & Seed
1. Open the Supabase SQL Editor and run `supabase/migrations/0001_initial_schema.sql`.
2. Run `supabase/seed.sql` to populate Dutch Home & Garden categories, partner stores, and CMS pages.
3. Run `npx tsx supabase/seed-admin.ts` with `ADMIN_USERNAME` and `ADMIN_PASSWORD` set to store the `scrypt` hashed admin account in `admin_users`.
4. After signing in at `/admin/login`, rotate the password immediately inside `/admin/settings`.

## 3. Storage Buckets
Create a public Supabase Storage bucket named `catalog-images` for product photos and blog covers, with authenticated/service-role upload policies.

## 4. Security Notes
- Never expose `SUPABASE_SERVICE_ROLE_KEY` or `SESSION_SECRET` to client bundles (`NEXT_PUBLIC_` / `VITE_`).
- All mutations in the Express server validate payloads with `zod`, require verified session auth + CSRF header check, and rate-limit `/api/admin/login`.
- Editing an existing category, product, page, or blog slug automatically logs a `308` permanent redirect in `slug_redirects`.
