# Dealyx.nl

Dual-module Dutch platform combining **Price Comparison** (`/`) and **Coupon Codes & Deals** (`/kortingscode`) with a unified protected **Admin Panel** (`/admin`) and **Firebase Firestore** cloud database.

## Architecture

- **Part 1 — Price Comparison (`/`)**: Independent layout, header, footer, sitemap (`/sitemap-comparison.xml`), and Firestore collections (`cmp_*`).
- **Part 2 — Coupons & Deals (`/kortingscode`)**: Independent layout, header, footer, sitemap (`/kortingscode/sitemap.xml`), and Firestore collections (`cpn_*`).
- **Admin Panel (`/admin`)**: Manages products, merchants, categories, CSV imports, brands, deals, banners, CMS pages, blogs, 308 redirects, and one-click Firebase cloud sync/restore (`/admin/settings`).
- **Strict Separation**: Zero cross-links or shared foreign keys between `cmp_*` and `cpn_*`.

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

## Production Build & Deploy (Hostinger / GitHub)

```bash
npm install
npm run build
npm start
```

- **Build command**: `npm run build`
- **Start command**: `npm start`
- **Health check**: `GET /api/health`
- **Node.js version**: `>= 18.18.0` (recommended `20 LTS` or `22 LTS`)

### Required Environment Variables (Production)

- `NODE_ENV=production`
- `PORT=3000`
- `APP_URL=https://dealyx.nl`
- `ADMIN_USERNAME=shahzaib`
- `ADMIN_PASSWORD=<your-strong-password>`
- `SESSION_SECRET=<random-64-char-hex-string>`

Firebase uses the public client config in `firebase-applet-config.json` (no extra database secrets required). After connecting your domain, add it to **Firebase Console → Authentication → Settings → Authorized domains**.
