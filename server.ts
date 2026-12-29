import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import Papa from 'papaparse';
import {
  checkLoginRateLimit,
  clearSessionCookie,
  csvEscape,
  getSessionFromRequest,
  hashPassword,
  isSafeHttpUrl,
  resetLoginRateLimit,
  setSessionCookie,
  signSessionToken,
  slugifyNl,
  verifyCsrf,
  verifyPassword,
} from './server/security.ts';
import {
  ensureUniqueSlug,
  loadDb,
  newId,
  recalculateProductPrice,
  recordSlugRedirect,
  saveDb,
  UPLOADS_DIR,
} from './server/store.ts';
import type {
  AvailabilityStatus,
  ImportErrorRow,
  ProductOfferRecord,
  ProductRecord,
} from './server/types.ts';
import {
  blogPostSchema,
  bootstrapSchema,
  categorySchema,
  changePasswordSchema,
  cmsPageSchema,
  couponSchema,
  csvImportCommitSchema,
  loginSchema,
  merchantSchema,
  productSchema,
} from './server/validation.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction =
  process.env.NODE_ENV === 'production' ||
  import.meta.url.includes('/dist-server/') ||
  import.meta.url.includes('\\dist-server\\');

// Safe upload handlers (memory only, validated strictly before saving)
const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const ALLOWED_IMAGE_EXT = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

function detectAwinMapping(headers: string[]): Record<string, string> {
  const lower = new Map(headers.map((h) => [h.trim().toLowerCase(), h]));
  const pick = (...candidates: string[]) => {
    for (const c of candidates) {
      const match = lower.get(c.toLowerCase());
      if (match) return match;
    }
    return '';
  };
  return {
    external_product_id: pick('aw_product_id', 'merchant_product_id', 'sku', 'product_id', 'id'),
    title_nl: pick('product_name', 'title', 'title_nl', 'name', 'naam'),
    brand: pick('brand_name', 'brand', 'merk'),
    merchant_name: pick('merchant_name', 'advertiser_name', 'merchant', 'winkel', 'store'),
    price_eur: pick('search_price', 'store_price', 'price', 'price_eur', 'prijs'),
    old_price_eur: pick('rrp_price', 'product_price_old', 'old_price', 'adviesprijs'),
    shipping_cost_eur: pick('delivery_cost', 'shipping_cost', 'verzendkosten'),
    affiliate_url: pick('aw_deep_link', 'merchant_deep_link', 'affiliate_url', 'deep_link', 'url'),
    image_url: pick('aw_image_url', 'merchant_image_url', 'image_url', 'afbeelding'),
    ean_gtin: pick('ean', 'gtin', 'ean_gtin', 'barcode'),
    description_nl: pick('description', 'product_short_description', 'beschrijving'),
    availability_status: pick('stock_status', 'in_stock', 'voorraad'),
    category_name: pick('category_name', 'merchant_category', 'categorie'),
  };
}

function parseEuroNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/[^\d,.-]/g, '')
    .trim();
  if (!cleaned) return null;
  // Handle European decimals (1.299,00 or 29,95)
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')
      ? cleaned.replace(/\./g, '').replace(',', '.')
      : cleaned.replace(/,/g, '');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100) / 100;
}

function normalizeAvailability(raw: string | undefined): AvailabilityStatus {
  const val = (raw ?? '').toLowerCase();
  if (val.includes('out') || val.includes('niet') || val === '0' || val === 'false') return 'out_of_stock';
  if (val.includes('pre') || val.includes('bestel')) return 'preorder';
  if (val.includes('limit') || val.includes('beperkt')) return 'limited';
  return 'in_stock';
}

function enrichProducts(db: ReturnType<typeof loadDb>) {
  return db.products.map((product) => {
    const offers = db.product_offers
      .filter((o) => o.product_id === product.id)
      .sort((a, b) => a.price_eur + a.shipping_cost_eur - (b.price_eur + b.shipping_cost_eur))
      .map((o) => {
        const merchant = db.merchants.find((m) => m.id === o.merchant_id);
        return {
          ...o,
          merchant_name: merchant?.name ?? 'Winkel',
          merchant_slug: merchant?.slug ?? 'bol',
          merchant_rating: merchant?.rating ?? 4.5,
        };
      });

    const history = db.price_history
      .filter((h) => h.product_id === product.id)
      .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at))
      .map((h) => h.price_eur);

    const primaryCategory = db.categories.find((c) => c.id === product.primary_category_id);
    const savingsAmount = Math.max(0, Math.round(product.original_price_eur - product.lowest_price_eur));
    const dropPercent =
      product.original_price_eur > 0
        ? Math.max(0, Math.round((savingsAmount / product.original_price_eur) * 100))
        : 0;

    return {
      ...product,
      category_label: primaryCategory?.name_nl ?? 'Huis & Tuin',
      category_slug: primaryCategory?.slug ?? 'huis-tuin',
      offers,
      price_history: history.length > 0 ? history : [product.original_price_eur, product.lowest_price_eur],
      savings_amount: savingsAmount,
      drop_percent: dropPercent,
      store_count: offers.length,
    };
  });
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const session = getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: 'Niet geautoriseerd. Log opnieuw in.' });
    return;
  }
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (isMutation && !verifyCsrf(req)) {
    res.status(403).json({ error: 'Ongeldige CSRF-validatie.' });
    return;
  }
  (req as Request & { adminSession?: typeof session }).adminSession = session;
  next();
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.socket.remoteAddress ?? 'unknown';
}

function formatZodError(err: { issues: { path: PropertyKey[]; message: string }[] }): string {
  return err.issues.map((i) => `${i.path.join('.') || 'veld'}: ${i.message}`).join(' · ');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(cookieParser());
  app.use(express.json({ limit: '10mb' }));

  // Serve confined uploaded images strictly from UPLOADS_DIR
  app.get('/uploads/:filename', (req, res) => {
    const filename = path.basename(String(req.params.filename || ''));
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      res.status(400).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.sendFile(resolved);
  });

  // Affiliate click tracking redirect: GET /go/:offerId
  app.get('/go/:offerId', (req, res) => {
    const db = loadDb();
    const offer = db.product_offers.find((o) => o.id === req.params.offerId);
    if (!offer || !isSafeHttpUrl(offer.affiliate_url)) {
      res.status(404).send('Aanbieding niet gevonden.');
      return;
    }
    const merchant = db.merchants.find((m) => m.id === offer.merchant_id);
    db.affiliate_clicks.push({
      id: newId('clk'),
      offer_id: offer.id,
      merchant_id: offer.merchant_id,
      referrer: String(req.headers.referer ?? '').slice(0, 500),
      clicked_at: new Date().toISOString(),
    });
    if (db.affiliate_clicks.length > 5000) {
      db.affiliate_clicks = db.affiliate_clicks.slice(-5000);
    }
    saveDb(db);

    let target = offer.affiliate_url;
    if (merchant?.default_tracking_params && /^https?:\/\//i.test(target)) {
      const separator = target.includes('?') ? '&' : '?';
      target = `${target}${separator}${merchant.default_tracking_params}`;
    }
    res.redirect(302, target);
  });

  // ==========================
  // PUBLIC READ APIs
  // ==========================
  app.get('/api/public/catalog', (_req, res) => {
    const db = loadDb();
    const enrichedProducts = enrichProducts(db).filter((p) => p.status === 'published');
    const publishedCategories = [...db.categories]
      .filter((c) => c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);

    const activeCoupons = db.coupons
      .filter((c) => c.is_active)
      .map((c) => {
        const merchant = db.merchants.find((m) => m.id === c.merchant_id);
        return {
          ...c,
          merchant_name: merchant?.name ?? 'Winkel',
          merchant_slug: merchant?.slug ?? 'bol',
        };
      });

    const publishedPages = db.cms_pages.filter((p) => p.is_published);
    const publishedBlogs = db.blog_posts
      .filter((b) => b.status === 'published')
      .map((post) => {
        const category = db.categories.find((c) => c.id === post.category_id);
        const linkedProducts = post.product_ids
          .map((pid) => enrichedProducts.find((p) => p.id === pid))
          .filter(Boolean);
        return {
          ...post,
          category_label: category?.name_nl ?? 'Huis & Tuin',
          category_slug: category?.slug ?? null,
          products: linkedProducts,
        };
      });

    res.json({
      categories: publishedCategories,
      merchants: db.merchants.map((m) => ({
        ...m,
        offer_count: db.product_offers.filter((o) => o.merchant_id === m.id).length,
      })),
      products: enrichedProducts,
      coupons: activeCoupons,
      cms_pages: publishedPages,
      blog_posts: publishedBlogs,
    });
  });

  app.get('/api/public/resolve-slug', (req, res) => {
    const type = String(req.query.type ?? '');
    const slug = String(req.query.slug ?? '');
    const db = loadDb();
    const found = db.slug_redirects.find((r) => r.entity_type === type && r.old_slug === slug);
    if (found) {
      res.json({ redirect: true, status: 308, new_slug: found.new_slug });
      return;
    }
    res.json({ redirect: false });
  });

  // ==========================
  // ADMIN AUTH & SESSION
  // ==========================
  app.get('/api/admin/session', (req, res) => {
    const db = loadDb();
    const needsSetup = db.admin_users.length === 0 && !process.env.ADMIN_PASSWORD;
    const session = getSessionFromRequest(req);
    if (!session) {
      res.json({ authenticated: false, needsSetup, user: null });
      return;
    }
    res.json({
      authenticated: true,
      needsSetup: false,
      user: { username: session.username, role: session.role },
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    if (!verifyCsrf(req)) {
      res.status(403).json({ error: 'Ongeldige CSRF-validatie.' });
      return;
    }
    const db = loadDb();
    if (db.admin_users.length > 0 || process.env.ADMIN_PASSWORD) {
      res.status(409).json({ error: 'Beheeraccount is al geconfigureerd.' });
      return;
    }
    const parsed = bootstrapSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const admin = {
      id: 'admin-root',
      username: parsed.data.username,
      password_hash: hashPassword(parsed.data.password),
      role: 'super_admin' as const,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    db.admin_users.push(admin);
    saveDb(db);

    const token = signSessionToken({ sub: admin.id, username: admin.username, role: admin.role });
    setSessionCookie(req, res, token);
    res.status(201).json({
      authenticated: true,
      token,
      user: { username: admin.username, role: admin.role },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    if (!verifyCsrf(req)) {
      res.status(403).json({ error: 'Ongeldige CSRF-validatie.' });
      return;
    }
    const ip = getClientIp(req);
    const limit = checkLoginRateLimit(ip);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({
        error: `Te veel inlogpogingen. Probeer het over ${limit.retryAfterSec} seconden opnieuw.`,
      });
      return;
    }

    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Vul een geldige gebruikersnaam en wachtwoord in.' });
      return;
    }

    const db = loadDb();
    const { username, password } = parsed.data;
    const envPass = process.env.ADMIN_PASSWORD;
    const envUser = process.env.ADMIN_USERNAME?.trim() || 'shahzaib';

    if (envPass && username === envUser && password === envPass) {
      resetLoginRateLimit(ip);
      const token = signSessionToken({ sub: 'admin-env', username: envUser, role: 'super_admin' });
      setSessionCookie(req, res, token);
      res.json({ authenticated: true, token, user: { username: envUser, role: 'super_admin' } });
      return;
    }

    const admin = db.admin_users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    if (!admin || !verifyPassword(password, admin.password_hash)) {
      res.status(401).json({ error: 'Onjuiste gebruikersnaam of wachtwoord.' });
      return;
    }

    resetLoginRateLimit(ip);
    const token = signSessionToken({ sub: admin.id, username: admin.username, role: admin.role });
    setSessionCookie(req, res, token);
    res.json({
      authenticated: true,
      token,
      user: { username: admin.username, role: admin.role },
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const session = (req as Request & { adminSession: { sub: string; username: string } }).adminSession;
    const db = loadDb();
    const admin = db.admin_users.find((u) => u.id === session.sub || u.username === session.username);
    if (!admin) {
      if (process.env.ADMIN_PASSWORD) {
        res.status(400).json({
          error: 'Wachtwoord wordt beheerd via de serveromgeving (ADMIN_PASSWORD).',
        });
        return;
      }
      res.status(404).json({ error: 'Account niet gevonden.' });
      return;
    }
    if (!verifyPassword(parsed.data.currentPassword, admin.password_hash)) {
      res.status(401).json({ error: 'Huidig wachtwoord is onjuist.' });
      return;
    }
    admin.password_hash = hashPassword(parsed.data.newPassword);
    admin.updated_at = new Date().toISOString();
    saveDb(db);
    res.json({ ok: true });
  });

  // ==========================
  // PROTECTED ADMIN DASHBOARD & CRUD
  // ==========================
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const db = loadDb();
    const enriched = enrichProducts(db);
    const topDrops = [...enriched]
      .sort((a, b) => b.drop_percent - a.drop_percent)
      .slice(0, 5);

    res.json({
      kpis: {
        totalProducts: db.products.length,
        publishedProducts: db.products.filter((p) => p.status === 'published').length,
        activeOffers: db.product_offers.filter((o) => o.availability_status !== 'out_of_stock').length,
        verifiedCoupons: db.coupons.filter((c) => c.is_active && c.verified_at).length,
        totalCategories: db.categories.length,
        draftBlogs: db.blog_posts.filter((b) => b.status === 'draft').length,
        draftPages: db.cms_pages.filter((p) => !p.is_published).length,
        totalClicks: db.affiliate_clicks.length,
        slugRedirects: db.slug_redirects.length,
      },
      recentImports: db.import_jobs.slice(0, 5),
      topDrops,
      recentClicks: db.affiliate_clicks.slice(-10).reverse(),
    });
  });

  app.post('/api/admin/upload-image', requireAdmin, imageUpload.single('image'), (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Geen afbeeldingsbestand ontvangen.' });
      return;
    }
    const ext = ALLOWED_IMAGE_EXT.get(file.mimetype);
    if (!ext) {
      res.status(400).json({ error: 'Alleen JPG, PNG, WEBP of GIF afbeeldingen zijn toegestaan.' });
      return;
    }
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, safeName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Ongeldig bestandspad.' });
      return;
    }
    fs.writeFileSync(targetPath, file.buffer);
    res.status(201).json({ url: `/uploads/${safeName}`, filename: safeName });
  });

  // Categories
  app.get('/api/admin/categories', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ categories: [...db.categories].sort((a, b) => a.sort_order - b.sort_order) });
  });

  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const existingSlugs = new Set(db.categories.map((c) => c.slug));
    const slug = ensureUniqueSlug(existingSlugs, parsed.data.slug ?? '', parsed.data.name_nl);
    const created = {
      id: newId('cat'),
      name_nl: parsed.data.name_nl,
      slug,
      parent_id: parsed.data.parent_id || null,
      description_nl: parsed.data.description_nl,
      icon_name: parsed.data.icon_name,
      meta_title: parsed.data.meta_title,
      meta_description: parsed.data.meta_description,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active,
      created_at: new Date().toISOString(),
    };
    db.categories.push(created);
    saveDb(db);
    res.status(201).json({ category: created });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Categorie niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.categories.filter((c) => c.id !== cat.id).map((c) => c.slug));
    const nextSlugRaw = parsed.data.slug ? slugifyNl(parsed.data.slug) : cat.slug;
    if (otherSlugs.has(nextSlugRaw)) {
      res.status(409).json({ error: `Slug "${nextSlugRaw}" is al in gebruik door een andere categorie.` });
      return;
    }
    const oldSlug = cat.slug;
    cat.name_nl = parsed.data.name_nl;
    cat.slug = nextSlugRaw;
    cat.parent_id = parsed.data.parent_id === cat.id ? null : parsed.data.parent_id || null;
    cat.description_nl = parsed.data.description_nl;
    cat.icon_name = parsed.data.icon_name;
    cat.meta_title = parsed.data.meta_title;
    cat.meta_description = parsed.data.meta_description;
    cat.sort_order = parsed.data.sort_order;
    cat.is_active = parsed.data.is_active;

    if (oldSlug !== cat.slug) {
      recordSlugRedirect(db, 'category', oldSlug, cat.slug);
    }
    saveDb(db);
    res.json({ category: cat, redirectedFrom: oldSlug !== cat.slug ? oldSlug : null });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const id = req.params.id;
    const usedByProducts = db.products.some((p) => p.primary_category_id === id);
    if (usedByProducts) {
      res.status(409).json({ error: 'Categorie bevat nog producten. Verplaats eerst de producten.' });
      return;
    }
    db.categories = db.categories.filter((c) => c.id !== id);
    for (const c of db.categories) {
      if (c.parent_id === id) c.parent_id = null;
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // Merchants
  app.get('/api/admin/merchants', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ merchants: db.merchants });
  });

  app.post('/api/admin/merchants', requireAdmin, (req, res) => {
    const parsed = merchantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.merchants.map((m) => m.slug)), parsed.data.slug ?? '', parsed.data.name);
    const created = {
      id: slug,
      name: parsed.data.name,
      slug,
      logo_url: parsed.data.logo_url ?? null,
      affiliate_network: parsed.data.affiliate_network,
      default_tracking_params: parsed.data.default_tracking_params,
      is_trusted_nl: parsed.data.is_trusted_nl,
      rating: parsed.data.rating,
      created_at: new Date().toISOString(),
    };
    db.merchants.push(created);
    saveDb(db);
    res.status(201).json({ merchant: created });
  });

  // Products & Multi-Merchant Offers
  app.get('/api/admin/products', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ products: enrichProducts(db) });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(
      new Set(db.products.map((p) => p.slug)),
      parsed.data.slug ?? '',
      parsed.data.title_nl,
    );
    const now = new Date().toISOString();
    const productId = newId('prod');
    const categoryIds = Array.from(
      new Set([parsed.data.primary_category_id, ...parsed.data.category_ids]),
    );
    const created: ProductRecord = {
      id: productId,
      title_nl: parsed.data.title_nl,
      slug,
      brand: parsed.data.brand,
      sku: parsed.data.sku ?? null,
      ean_gtin: parsed.data.ean_gtin ?? null,
      description_nl: parsed.data.description_nl,
      image_url: parsed.data.image_url,
      gallery_urls: parsed.data.gallery_urls,
      specs: parsed.data.specs,
      primary_category_id: parsed.data.primary_category_id,
      category_ids: categoryIds,
      lowest_price_eur: parsed.data.original_price_eur ?? 0,
      original_price_eur: parsed.data.original_price_eur ?? 0,
      rating_avg: parsed.data.rating_avg,
      review_count: parsed.data.review_count,
      is_featured: parsed.data.is_featured,
      status: parsed.data.status,
      created_at: now,
      updated_at: now,
    };
    db.products.unshift(created);

    if (parsed.data.offers && parsed.data.offers.length > 0) {
      for (const off of parsed.data.offers) {
        const offer: ProductOfferRecord = {
          id: off.id || newId('off'),
          product_id: productId,
          merchant_id: off.merchant_id,
          external_product_id: off.external_product_id ?? null,
          price_eur: off.price_eur,
          old_price_eur: off.old_price_eur ?? null,
          shipping_cost_eur: off.shipping_cost_eur,
          availability_status: off.availability_status,
          delivery_text: off.delivery_text,
          affiliate_url: off.affiliate_url,
          last_synced_at: now,
        };
        db.product_offers.push(offer);
        db.price_history.push({
          id: newId('ph'),
          product_id: productId,
          merchant_id: off.merchant_id,
          price_eur: off.price_eur,
          recorded_at: now,
        });
      }
      recalculateProductPrice(db, productId);
    }

    saveDb(db);
    const enriched = enrichProducts(db).find((p) => p.id === productId);
    res.status(201).json({ product: enriched });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.products.filter((p) => p.id !== product.id).map((p) => p.slug));
    const nextSlug = parsed.data.slug ? slugifyNl(parsed.data.slug) : product.slug;
    if (otherSlugs.has(nextSlug)) {
      res.status(409).json({ error: `Slug "${nextSlug}" is al in gebruik.` });
      return;
    }
    const oldSlug = product.slug;
    const now = new Date().toISOString();

    product.title_nl = parsed.data.title_nl;
    product.slug = nextSlug;
    product.brand = parsed.data.brand;
    product.sku = parsed.data.sku ?? null;
    product.ean_gtin = parsed.data.ean_gtin ?? null;
    product.description_nl = parsed.data.description_nl;
    product.image_url = parsed.data.image_url;
    product.gallery_urls = parsed.data.gallery_urls;
    product.specs = parsed.data.specs;
    product.primary_category_id = parsed.data.primary_category_id;
    product.category_ids = Array.from(
      new Set([parsed.data.primary_category_id, ...parsed.data.category_ids]),
    );
    if (typeof parsed.data.original_price_eur === 'number') {
      product.original_price_eur = parsed.data.original_price_eur;
    }
    product.rating_avg = parsed.data.rating_avg;
    product.review_count = parsed.data.review_count;
    product.is_featured = parsed.data.is_featured;
    product.status = parsed.data.status;
    product.updated_at = now;

    if (oldSlug !== product.slug) {
      recordSlugRedirect(db, 'product', oldSlug, product.slug);
    }

    if (parsed.data.offers) {
      const existingOffers = db.product_offers.filter((o) => o.product_id === product.id);
      const remaining = db.product_offers.filter((o) => o.product_id !== product.id);
      const nextOffers: ProductOfferRecord[] = parsed.data.offers.map((off) => {
        const prev = existingOffers.find((e) => e.id === off.id);
        if (!prev || prev.price_eur !== off.price_eur) {
          db.price_history.push({
            id: newId('ph'),
            product_id: product.id,
            merchant_id: off.merchant_id,
            price_eur: off.price_eur,
            recorded_at: now,
          });
        }
        return {
          id: off.id || newId('off'),
          product_id: product.id,
          merchant_id: off.merchant_id,
          external_product_id: off.external_product_id ?? null,
          price_eur: off.price_eur,
          old_price_eur: off.old_price_eur ?? null,
          shipping_cost_eur: off.shipping_cost_eur,
          availability_status: off.availability_status,
          delivery_text: off.delivery_text,
          affiliate_url: off.affiliate_url,
          last_synced_at: now,
        };
      });
      db.product_offers = [...remaining, ...nextOffers];
      recalculateProductPrice(db, product.id);
    }

    saveDb(db);
    const enriched = enrichProducts(db).find((p) => p.id === product.id);
    res.json({ product: enriched, redirectedFrom: oldSlug !== product.slug ? oldSlug : null });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const id = req.params.id;
    db.products = db.products.filter((p) => p.id !== id);
    db.product_offers = db.product_offers.filter((o) => o.product_id !== id);
    db.price_history = db.price_history.filter((h) => h.product_id !== id);
    for (const post of db.blog_posts) {
      post.product_ids = post.product_ids.filter((pid) => pid !== id);
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // Coupons CRUD
  app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ coupons: db.coupons });
  });

  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const parsed = couponSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const now = new Date().toISOString();
    const created = {
      id: newId('cpn'),
      merchant_id: parsed.data.merchant_id,
      title_nl: parsed.data.title_nl,
      description_nl: parsed.data.description_nl,
      code: parsed.data.code?.trim() || null,
      discount_label: parsed.data.discount_label,
      min_spend_eur: parsed.data.min_spend_eur ?? null,
      affiliate_url: parsed.data.affiliate_url,
      category_id: parsed.data.category_id || null,
      verified_at: now,
      expires_at: parsed.data.expires_at || null,
      is_active: parsed.data.is_active,
      used_count: 0,
      success_rate: 100,
      terms: parsed.data.terms,
      created_at: now,
    };
    db.coupons.unshift(created);
    saveDb(db);
    res.status(201).json({ coupon: created });
  });

  app.put('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const parsed = couponSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const coupon = db.coupons.find((c) => c.id === req.params.id);
    if (!coupon) {
      res.status(404).json({ error: 'Kortingscode niet gevonden.' });
      return;
    }
    coupon.merchant_id = parsed.data.merchant_id;
    coupon.title_nl = parsed.data.title_nl;
    coupon.description_nl = parsed.data.description_nl;
    coupon.code = parsed.data.code?.trim() || null;
    coupon.discount_label = parsed.data.discount_label;
    coupon.min_spend_eur = parsed.data.min_spend_eur ?? null;
    coupon.affiliate_url = parsed.data.affiliate_url;
    coupon.category_id = parsed.data.category_id || null;
    coupon.expires_at = parsed.data.expires_at || null;
    coupon.is_active = parsed.data.is_active;
    coupon.terms = parsed.data.terms;
    coupon.verified_at = new Date().toISOString();
    saveDb(db);
    res.json({ coupon });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // CMS Pages CRUD
  app.get('/api/admin/cms-pages', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ pages: db.cms_pages });
  });

  app.post('/api/admin/cms-pages', requireAdmin, (req, res) => {
    const parsed = cmsPageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.cms_pages.map((p) => p.slug)), parsed.data.slug ?? '', parsed.data.title_nl);
    const created = {
      id: newId('page'),
      title_nl: parsed.data.title_nl,
      slug,
      content_mdx_or_html: parsed.data.content_mdx_or_html,
      meta_title: parsed.data.meta_title,
      meta_description: parsed.data.meta_description,
      is_published: parsed.data.is_published,
      updated_at: new Date().toISOString(),
    };
    db.cms_pages.push(created);
    saveDb(db);
    res.status(201).json({ page: created });
  });

  app.put('/api/admin/cms-pages/:id', requireAdmin, (req, res) => {
    const parsed = cmsPageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const page = db.cms_pages.find((p) => p.id === req.params.id);
    if (!page) {
      res.status(404).json({ error: 'Pagina niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.cms_pages.filter((p) => p.id !== page.id).map((p) => p.slug));
    const nextSlug = parsed.data.slug ? slugifyNl(parsed.data.slug) : page.slug;
    if (otherSlugs.has(nextSlug)) {
      res.status(409).json({ error: `Slug "${nextSlug}" bestaat al.` });
      return;
    }
    const oldSlug = page.slug;
    page.title_nl = parsed.data.title_nl;
    page.slug = nextSlug;
    page.content_mdx_or_html = parsed.data.content_mdx_or_html;
    page.meta_title = parsed.data.meta_title;
    page.meta_description = parsed.data.meta_description;
    page.is_published = parsed.data.is_published;
    page.updated_at = new Date().toISOString();

    if (oldSlug !== page.slug) {
      recordSlugRedirect(db, 'page', oldSlug, page.slug);
    }
    saveDb(db);
    res.json({ page, redirectedFrom: oldSlug !== page.slug ? oldSlug : null });
  });

  app.delete('/api/admin/cms-pages/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.cms_pages = db.cms_pages.filter((p) => p.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Blog Posts CRUD (Category + Product linking)
  app.get('/api/admin/blog-posts', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ posts: db.blog_posts });
  });

  app.post('/api/admin/blog-posts', requireAdmin, (req, res) => {
    const parsed = blogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.blog_posts.map((b) => b.slug)), parsed.data.slug ?? '', parsed.data.title_nl);
    const now = new Date().toISOString();
    const created = {
      id: newId('blog'),
      title_nl: parsed.data.title_nl,
      slug,
      excerpt_nl: parsed.data.excerpt_nl,
      content_mdx_or_html: parsed.data.content_mdx_or_html,
      cover_image_url: parsed.data.cover_image_url ?? null,
      category_id: parsed.data.category_id || null,
      product_ids: parsed.data.product_ids,
      meta_title: parsed.data.meta_title,
      meta_description: parsed.data.meta_description,
      status: parsed.data.status,
      published_at: parsed.data.status === 'published' ? now : null,
      updated_at: now,
    };
    db.blog_posts.unshift(created);
    saveDb(db);
    res.status(201).json({ post: created });
  });

  app.put('/api/admin/blog-posts/:id', requireAdmin, (req, res) => {
    const parsed = blogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const post = db.blog_posts.find((b) => b.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Blogartikel niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.blog_posts.filter((b) => b.id !== post.id).map((b) => b.slug));
    const nextSlug = parsed.data.slug ? slugifyNl(parsed.data.slug) : post.slug;
    if (otherSlugs.has(nextSlug)) {
      res.status(409).json({ error: `Slug "${nextSlug}" is al in gebruik.` });
      return;
    }
    const oldSlug = post.slug;
    const now = new Date().toISOString();
    post.title_nl = parsed.data.title_nl;
    post.slug = nextSlug;
    post.excerpt_nl = parsed.data.excerpt_nl;
    post.content_mdx_or_html = parsed.data.content_mdx_or_html;
    post.cover_image_url = parsed.data.cover_image_url ?? null;
    post.category_id = parsed.data.category_id || null;
    post.product_ids = parsed.data.product_ids;
    post.meta_title = parsed.data.meta_title;
    post.meta_description = parsed.data.meta_description;
    if (parsed.data.status === 'published' && !post.published_at) {
      post.published_at = now;
    }
    post.status = parsed.data.status;
    post.updated_at = now;

    if (oldSlug !== post.slug) {
      recordSlugRedirect(db, 'blog', oldSlug, post.slug);
    }
    saveDb(db);
    res.json({ post, redirectedFrom: oldSlug !== post.slug ? oldSlug : null });
  });

  app.delete('/api/admin/blog-posts/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.blog_posts = db.blog_posts.filter((b) => b.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Redirects management
  app.get('/api/admin/redirects', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ redirects: db.slug_redirects });
  });

  app.delete('/api/admin/redirects/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.slug_redirects = db.slug_redirects.filter((r) => r.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // ==========================
  // AWIN & MULTI-PLATFORM CSV IMPORT ENGINE
  // ==========================
  app.get('/api/admin/import-jobs', requireAdmin, (_req, res) => {
    const db = loadDb();
    res.json({ jobs: db.import_jobs });
  });

  app.get('/api/admin/import-jobs/:id/errors.csv', requireAdmin, (req, res) => {
    const db = loadDb();
    const job = db.import_jobs.find((j) => j.id === req.params.id);
    if (!job) {
      res.status(404).send('Importjob niet gevonden.');
      return;
    }
    const header = 'Rij,Reden,Voorbeeld';
    const lines = job.errors.map(
      (e) => `${csvEscape(e.row)},${csvEscape(e.reason)},${csvEscape(e.raw_preview)}`,
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="fouten-${slugifyNl(job.file_name)}.csv"`);
    res.send([header, ...lines].join('\n'));
  });

  app.post('/api/admin/csv/preview', requireAdmin, csvUpload.single('file'), (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Selecteer een .csv of .tsv bestand.' });
      return;
    }
    const text = file.buffer.toString('utf8');
    const parsed = Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
    });
    const headers = parsed.meta.fields ?? [];
    const rows = parsed.data.slice(0, 10_000);
    const detectedMapping = detectAwinMapping(headers);
    const isAwin = headers.some((h) => h.toLowerCase().startsWith('aw_'));

    res.json({
      file_name: file.originalname,
      network_name: isAwin ? 'awin' : 'custom_csv',
      headers,
      total_rows: rows.length,
      preview_rows: rows.slice(0, 20),
      all_rows: rows,
      suggested_mapping: detectedMapping,
    });
  });

  app.post('/api/admin/csv/commit', requireAdmin, (req, res) => {
    const parsed = csvImportCommitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }

    const db = loadDb();
    const { network_name, file_name, target_category_id, conflict_mode, mapping, rows } = parsed.data;
    const targetCategory = db.categories.find((c) => c.id === target_category_id);
    if (!targetCategory) {
      res.status(400).json({ error: 'Doelcategorie bestaat niet.' });
      return;
    }

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const errors: ImportErrorRow[] = [];
    const now = new Date().toISOString();

    const getVal = (row: Record<string, string>, field: string) => {
      const col = mapping[field];
      return col ? String(row[col] ?? '').trim() : '';
    };

    rows.forEach((row, index) => {
      const rowNum = index + 2; // +1 header, +1 1-indexed
      const title = getVal(row, 'title_nl');
      const price = parseEuroNumber(getVal(row, 'price_eur'));
      const rawUrl = getVal(row, 'affiliate_url');
      const merchantName = getVal(row, 'merchant_name') || 'Partnerwinkel';
      const externalId = getVal(row, 'external_product_id') || null;
      const ean = getVal(row, 'ean_gtin') || null;
      const oldPrice = parseEuroNumber(getVal(row, 'old_price_eur'));
      const shipping = parseEuroNumber(getVal(row, 'shipping_cost_eur')) ?? 0;
      const imageUrl = getVal(row, 'image_url');
      const brand = getVal(row, 'brand');
      const description = getVal(row, 'description_nl');
      const availability = normalizeAvailability(getVal(row, 'availability_status'));

      if (!title) {
        errors.push({ row: rowNum, reason: 'Ontbrekende productnaam', raw_preview: JSON.stringify(row).slice(0, 140) });
        return;
      }
      if (price === null || price <= 0) {
        errors.push({ row: rowNum, reason: 'Ongeldige prijswaarde', raw_preview: `${title} (${getVal(row, 'price_eur')})` });
        return;
      }
      const safeUrl = rawUrl && isSafeHttpUrl(rawUrl) ? rawUrl : 'https://www.bol.com';
      if (rawUrl && !isSafeHttpUrl(rawUrl)) {
        errors.push({ row: rowNum, reason: 'Onveilige affiliate URL', raw_preview: rawUrl.slice(0, 120) });
        return;
      }

      // Ensure merchant exists
      const mSlug = slugifyNl(merchantName) || 'partnerwinkel';
      let merchant = db.merchants.find(
        (m) => m.slug === mSlug || m.name.toLowerCase() === merchantName.toLowerCase(),
      );
      if (!merchant) {
        merchant = {
          id: mSlug,
          name: merchantName,
          slug: mSlug,
          logo_url: null,
          affiliate_network: network_name === 'awin' ? 'awin' : 'other',
          default_tracking_params: '',
          is_trusted_nl: true,
          rating: 4.5,
          created_at: now,
        };
        db.merchants.push(merchant);
      }

      // Match existing product by EAN/GTIN or external ID
      let product = ean
        ? db.products.find((p) => p.ean_gtin && p.ean_gtin === ean)
        : undefined;
      if (!product && externalId) {
        const matchedOffer = db.product_offers.find((o) => o.external_product_id === externalId);
        if (matchedOffer) {
          product = db.products.find((p) => p.id === matchedOffer.product_id);
        }
      }

      if (product) {
        if (conflict_mode === 'skip') {
          skipped += 1;
          return;
        }
        updated += 1;
        if (imageUrl && !product.image_url && isSafeHttpUrl(imageUrl)) {
          product.image_url = imageUrl;
        }
        if (brand && !product.brand) product.brand = brand.toUpperCase();
        product.updated_at = now;
      } else {
        inserted += 1;
        const slug = ensureUniqueSlug(new Set(db.products.map((p) => p.slug)), title, 'product');
        product = {
          id: newId('prod'),
          title_nl: title,
          slug,
          brand: (brand || merchantName).toUpperCase(),
          sku: externalId,
          ean_gtin: ean,
          description_nl: description || `${title} geïmporteerd via ${merchantName}.`,
          image_url: imageUrl && isSafeHttpUrl(imageUrl) ? imageUrl : '',
          gallery_urls: [],
          specs: [],
          primary_category_id: targetCategory.id,
          category_ids: [targetCategory.id],
          lowest_price_eur: price + shipping,
          original_price_eur: oldPrice && oldPrice > price ? oldPrice : price,
          rating_avg: 4.6,
          review_count: 12,
          is_featured: false,
          status: 'published',
          created_at: now,
          updated_at: now,
        };
        db.products.unshift(product);
      }

      // Upsert offer for this merchant + product
      const existingOffer = db.product_offers.find(
        (o) =>
          o.product_id === product.id &&
          (o.merchant_id === merchant.id || (externalId && o.external_product_id === externalId)),
      );
      if (existingOffer) {
        existingOffer.price_eur = price;
        existingOffer.old_price_eur = oldPrice ?? existingOffer.old_price_eur;
        existingOffer.shipping_cost_eur = shipping;
        existingOffer.availability_status = availability;
        existingOffer.affiliate_url = safeUrl;
        existingOffer.last_synced_at = now;
      } else {
        db.product_offers.push({
          id: newId('off'),
          product_id: product.id,
          merchant_id: merchant.id,
          external_product_id: externalId,
          price_eur: price,
          old_price_eur: oldPrice,
          shipping_cost_eur: shipping,
          availability_status: availability,
          delivery_text: shipping === 0 ? 'Gratis verzending' : 'Levertijd 1–3 werkdagen',
          affiliate_url: safeUrl,
          last_synced_at: now,
        });
      }

      db.price_history.push({
        id: newId('ph'),
        product_id: product.id,
        merchant_id: merchant.id,
        price_eur: price,
        recorded_at: now,
      });

      recalculateProductPrice(db, product.id);
    });

    const job = {
      id: newId('job'),
      network_name,
      file_name,
      total_rows: rows.length,
      inserted_count: inserted,
      updated_count: updated,
      skipped_count: skipped,
      error_count: errors.length,
      mapping_json: mapping,
      errors: errors.slice(0, 500),
      status: 'completed' as const,
      created_at: now,
    };
    db.import_jobs.unshift(job);
    saveDb(db);

    res.status(201).json({ job });
  });

  // HTTP 308 Permanent Redirects for changed SEO slugs
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.startsWith('/admin') || req.path.startsWith('/src/') || req.path.startsWith('/assets/') || req.path.startsWith('/uploads/')) {
      next();
      return;
    }
    const db = loadDb();
    const catMatch = req.path.match(/^\/categorie\/([^/]+)$/);
    if (catMatch) {
      const r = db.slug_redirects.find((item) => item.entity_type === 'category' && item.old_slug === catMatch[1]);
      if (r) {
        res.redirect(308, `/categorie/${r.new_slug}`);
        return;
      }
    }
    const blogMatch = req.path.match(/^\/blog\/([^/]+)$/);
    if (blogMatch) {
      const r = db.slug_redirects.find((item) => item.entity_type === 'blog' && item.old_slug === blogMatch[1]);
      if (r) {
        res.redirect(308, `/blog/${r.new_slug}`);
        return;
      }
    }
    const pageMatch = req.path.match(/^\/([a-z0-9-]+)$/);
    if (pageMatch) {
      const r = db.slug_redirects.find((item) => item.entity_type === 'page' && item.old_slug === pageMatch[1]);
      if (r) {
        res.redirect(308, `/${r.new_slug}`);
        return;
      }
    }
    next();
  });

  // Health check endpoint for Hostinger / PM2 / uptime monitoring
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      uptime_seconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // Frontend Vite middleware (dev) or static dist serving (prod)
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      '/assets',
      express.static(path.resolve(distDir, 'assets'), {
        maxAge: '30d',
        immutable: true,
      }),
    );
    app.use(
      '/src/assets',
      express.static(path.resolve(distDir, 'src/assets'), {
        maxAge: '7d',
      }),
    );
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
      }),
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `HuisTuinVergelijk.nl server actief (${isProduction ? 'productie' : 'ontwikkeling'}) op poort ${PORT}`,
    );
  });

  const shutdown = (signal: string) => {
    console.log(`Ontvangen ${signal}, server wordt netjes afgesloten...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
