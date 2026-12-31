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
  isCouponDealExpired,
  loadDb,
  MAX_RECENT_EXPIRED_PER_BRAND,
  newId,
  pruneExpiredDeals,
  recalculateProductPrice,
  recordPathRedirect,
  saveDb,
  UPLOADS_DIR,
} from './server/store.ts';
import type {
  AdminRole,
  AvailabilityStatus,
  CmpProductOfferRecord,
  CmpProductRecord,
  ImportErrorRow,
  RedirectModule,
} from './server/types.ts';
import {
  adminUserCreateSchema,
  adminUserUpdateSchema,
  bootstrapSchema,
  changePasswordSchema,
  cmpBlogPostSchema,
  cmpCategorySchema,
  cmpCmsPageSchema,
  cmpCsvImportCommitSchema,
  cmpMerchantSchema,
  cmpProductSchema,
  cpnBannerReorderSchema,
  cpnBannerSchema,
  cpnBrandSchema,
  cpnCategorySchema,
  cpnCsvImportCommitSchema,
  cpnDealSchema,
  cpnNewsletterSchema,
  cpnPageSchema,
  loginSchema,
} from './server/validation.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction =
  process.env.NODE_ENV === 'production' ||
  import.meta.url.includes('/dist-server/') ||
  import.meta.url.includes('\\dist-server\\');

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

function xmlEscape(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getBaseOrigin(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = typeof protoHeader === 'string' ? protoHeader.split(',')[0].trim() : req.protocol;
  const hostHeader = req.headers['x-forwarded-host'] ?? req.headers.host ?? `localhost:${PORT}`;
  const host = String(hostHeader).split(',')[0].trim();
  return `${proto}://${host}`;
}

function buildSitemapXml(entries: { loc: string; lastmod?: string; priority?: string }[]): string {
  const body = entries
    .map((entry) => {
      const lastmod = entry.lastmod ? `<lastmod>${xmlEscape(entry.lastmod.slice(0, 10))}</lastmod>` : '';
      const priority = entry.priority ? `<priority>${xmlEscape(entry.priority)}</priority>` : '';
      return `<url><loc>${xmlEscape(entry.loc)}</loc>${lastmod}${priority}</url>`;
    })
    .join('\n  ');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  ${body}\n</urlset>\n`;
}

function buildSitemapIndexXml(entries: { loc: string; lastmod?: string }[]): string {
  const body = entries
    .map((entry) => {
      const lastmod = entry.lastmod ? `<lastmod>${xmlEscape(entry.lastmod.slice(0, 10))}</lastmod>` : '';
      return `<sitemap><loc>${xmlEscape(entry.loc)}</loc>${lastmod}</sitemap>`;
    })
    .join('\n  ');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  ${body}\n</sitemapindex>\n`;
}

function latestIso(dates: (string | null | undefined)[]): string {
  let max = '';
  for (const d of dates) {
    if (d && d > max) max = d;
  }
  return max || new Date().toISOString();
}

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

function detectCouponMapping(headers: string[]): Record<string, string> {
  const lower = new Map(headers.map((h) => [h.trim().toLowerCase(), h]));
  const pick = (...candidates: string[]) => {
    for (const c of candidates) {
      const match = lower.get(c.toLowerCase());
      if (match) return match;
    }
    return '';
  };
  return {
    brand_slug: pick('brand_slug', 'brand', 'merchant_slug', 'shop', 'store', 'marke'),
    category_slug: pick('category_slug', 'category', 'kategorie', 'categorie'),
    deal_type: pick('deal_type', 'type', 'art'),
    title: pick('title', 'titel', 'headline', 'offer_title'),
    description: pick('description', 'beschreibung', 'terms_short', 'desc'),
    code: pick('code', 'coupon_code', 'voucher_code', 'gutscheincode'),
    discount_badge: pick('discount_badge', 'discount', 'badge', 'rabatt', 'korting'),
    min_spend_eur: pick('min_spend_eur', 'min_spend', 'mindestbestellwert'),
    affiliate_url: pick('affiliate_url', 'url', 'link', 'deep_link'),
    expires_at: pick('expires_at', 'expiry', 'valid_until', 'ablaufdatum'),
    is_exclusive: pick('is_exclusive', 'exclusive', 'exklusiv'),
    is_featured: pick('is_featured', 'featured'),
  };
}

function parseEuroNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^\d,.-]/g, '').trim();
  if (!cleaned) return null;
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized =
      cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')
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

function parseBool(raw: string | undefined): boolean {
  const v = (raw ?? '').trim().toLowerCase();
  return v === 'true' || v === '1' || v === 'yes' || v === 'ja';
}

function enrichComparisonProducts(db: ReturnType<typeof loadDb>) {
  return db.cmp_products.map((product) => {
    const offers = db.cmp_product_offers
      .filter((o) => o.product_id === product.id)
      .sort((a, b) => a.price_eur + a.shipping_cost_eur - (b.price_eur + b.shipping_cost_eur))
      .map((o) => {
        const merchant = db.cmp_merchants.find((m) => m.id === o.merchant_id);
        return {
          ...o,
          merchant_name: merchant?.name ?? 'Winkel',
          merchant_slug: merchant?.slug ?? 'bol',
          merchant_rating: merchant?.rating ?? 4.5,
        };
      });

    const history = db.cmp_price_history
      .filter((h) => h.product_id === product.id)
      .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at))
      .map((h) => ({ price_eur: h.price_eur, recorded_at: h.recorded_at }));

    const primaryCategory = db.cmp_categories.find((c) => c.id === product.primary_category_id);
    const parentCategory = primaryCategory?.parent_id
      ? db.cmp_categories.find((c) => c.id === primaryCategory.parent_id)
      : null;

    const savingsAmount = Math.max(0, Math.round(product.original_price_eur - product.lowest_price_eur));
    const dropPercent =
      product.original_price_eur > 0
        ? Math.max(0, Math.round((savingsAmount / product.original_price_eur) * 100))
        : 0;

    return {
      ...product,
      category_label: primaryCategory?.name_nl ?? 'Huis & Tuin',
      category_slug: primaryCategory?.slug ?? 'huis-tuin',
      parent_category_slug: parentCategory?.slug ?? null,
      offers,
      price_history: history.length > 0
        ? history.map((h) => h.price_eur)
        : [product.original_price_eur, product.lowest_price_eur],
      price_history_points: history,
      savings_amount: savingsAmount,
      drop_percent: dropPercent,
      store_count: offers.length,
    };
  });
}

function enrichCouponDeals(db: ReturnType<typeof loadDb>) {
  return [...db.cpn_deals]
    .sort((a, b) => a.priority - b.priority || b.click_count - a.click_count)
    .map((deal) => {
      const brand = db.cpn_brands.find((b) => b.id === deal.brand_id);
      const cats = deal.category_ids
        .map((cid) => db.cpn_categories.find((c) => c.id === cid))
        .filter((c): c is NonNullable<typeof c> => Boolean(c));
      return {
        ...deal,
        is_expired: isCouponDealExpired(deal.expires_at),
        brand_name: brand?.name ?? 'Shop',
        brand_slug: brand?.slug ?? 'shop',
        brand_logo_url: brand?.logo_url ?? null,
        categories: cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug })),
      };
    });
}

function normalizeRole(role: string | undefined): AdminRole {
  if (role === 'part1_admin' || role === 'part2_admin' || role === 'super_admin') return role;
  return 'super_admin';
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
  (req as Request & { adminSession?: typeof session }).adminSession = {
    ...session,
    role: normalizeRole(session.role),
  };
  next();
}

function requireRole(...allowedRoles: AdminRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    requireAdmin(req, res, () => {
      const session = (req as Request & { adminSession?: { role: string } }).adminSession;
      const role = normalizeRole(session?.role);
      if (!allowedRoles.includes(role)) {
        res.status(403).json({ error: 'Je hebt geen toegang tot dit onderdeel.' });
        return;
      }
      next();
    });
  };
}

const requireSuperAdmin = requireRole('super_admin');
const requirePart1 = requireRole('super_admin', 'part1_admin');
const requirePart2 = requireRole('super_admin', 'part2_admin');

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.socket.remoteAddress ?? 'unknown';
}

function formatZodError(err: { issues: { path: PropertyKey[]; message: string }[] }): string {
  return err.issues.map((i) => `${i.path.join('.') || 'veld'}: ${i.message}`).join(' · ');
}

function getCategoryPath(db: ReturnType<typeof loadDb>, catId: string): string {
  const cat = db.cmp_categories.find((c) => c.id === catId);
  if (!cat) return '/';
  return `/categorie/${cat.slug}`;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'on');
    if (isProduction && req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });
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
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  // ==========================================
  // SEPARATE AFFILIATE REDIRECTS
  // ==========================================
  // Part 1: Price comparison offer redirect
  const handleOfferRedirect = (req: Request, res: Response) => {
    const db = loadDb();
    const offer = db.cmp_product_offers.find((o) => o.id === req.params.offerId);
    if (!offer || !isSafeHttpUrl(offer.affiliate_url)) {
      res.status(404).send('Aanbieding niet gevonden.');
      return;
    }
    const merchant = db.cmp_merchants.find((m) => m.id === offer.merchant_id);
    db.cmp_affiliate_clicks.push({
      id: newId('clk'),
      offer_id: offer.id,
      merchant_id: offer.merchant_id,
      referrer: String(req.headers.referer ?? '').slice(0, 500),
      clicked_at: new Date().toISOString(),
    });
    if (db.cmp_affiliate_clicks.length > 5000) {
      db.cmp_affiliate_clicks = db.cmp_affiliate_clicks.slice(-5000);
    }
    saveDb(db);

    let target = offer.affiliate_url;
    if (merchant?.default_tracking_params && /^https?:\/\//i.test(target)) {
      const separator = target.includes('?') ? '&' : '?';
      target = `${target}${separator}${merchant.default_tracking_params}`;
    }
    res.redirect(302, target);
  };
  app.get('/go/offer/:offerId', handleOfferRedirect);
  app.get('/go/:offerId', handleOfferRedirect);

  // Part 2: Standalone Dealyx coupon tracking redirect
  const handleCouponRedirect = (req: Request, res: Response) => {
    const db = loadDb();
    const deal = db.cpn_deals.find((d) => d.id === req.params.couponId && d.is_active);
    if (!deal || !isSafeHttpUrl(deal.affiliate_url)) {
      res.status(404).send('Kortingscode of deal niet gevonden.');
      return;
    }
    deal.click_count = (deal.click_count || 0) + 1;
    saveDb(db);
    res.redirect(302, deal.affiliate_url);
  };
  app.get('/kortingscode/go/:couponId', handleCouponRedirect);
  app.get('/gutscheine/go/:couponId', handleCouponRedirect);

  // ==========================================
  // SEPARATE XML SITEMAPS (ZERO CROSS-LINKS)
  // ==========================================
  // DYNAMIC MODULAR XML SITEMAP INDEX (/sitemap.xml)
  // Auto-updates whenever any category, subcategory, product,
  // blog post, page, shop, or coupon category is created/updated.
  // ==========================================
  const sendXml = (res: Response, xml: string) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(xml);
  };

  app.get('/robots.txt', (req, res) => {
    const base = getBaseOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        'Disallow: /go/',
        'Disallow: /kortingscode/go/',
        '',
        `Sitemap: ${base}/sitemap.xml`,
        '',
      ].join('\n'),
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const db = loadDb();
    const base = getBaseOrigin(req);
    const parentCats = db.cmp_categories.filter((c) => !c.parent_id && c.is_active && c.robots_index !== false);
    const subCats = db.cmp_categories.filter((c) => Boolean(c.parent_id) && c.is_active && c.robots_index !== false);
    const products = db.cmp_products.filter((p) => p.status === 'published');
    const blogs = db.cmp_blog_posts.filter((b) => b.status === 'published');
    const sharedPages = db.cmp_cms_pages.filter((p) => p.is_published);
    const cpnBrands = db.cpn_brands.filter((b) => b.is_active);
    const cpnCats = db.cpn_categories.filter((c) => c.is_active);
    const cpnDeals = db.cpn_deals.filter((d) => d.is_active);
    const cpnPages = db.cpn_pages.filter((p) => p.is_published);

    sendXml(
      res,
      buildSitemapIndexXml([
        { loc: `${base}/sitemap-paginas.xml`, lastmod: latestIso(sharedPages.map((p) => p.updated_at)) },
        { loc: `${base}/sitemap-hoofdcategorieen.xml`, lastmod: latestIso(parentCats.map((c) => c.created_at)) },
        { loc: `${base}/sitemap-subcategorieen.xml`, lastmod: latestIso(subCats.map((c) => c.created_at)) },
        { loc: `${base}/sitemap-producten.xml`, lastmod: latestIso(products.map((p) => p.updated_at)) },
        { loc: `${base}/sitemap-blog.xml`, lastmod: latestIso(blogs.map((b) => b.updated_at)) },
        { loc: `${base}/sitemap-kortingscode-paginas.xml`, lastmod: latestIso([...cpnPages.map((p) => p.updated_at), ...cpnDeals.map((d) => d.updated_at)]) },
        { loc: `${base}/sitemap-kortingscode-winkels.xml`, lastmod: latestIso([...cpnBrands.map((b) => b.updated_at), ...cpnDeals.map((d) => d.updated_at)]) },
        { loc: `${base}/sitemap-kortingscode-categorieen.xml`, lastmod: latestIso([...cpnCats.map((c) => c.created_at), ...cpnDeals.map((d) => d.updated_at)]) },
      ]),
    );
  });

  // 1. Deel 1 — Hoofdcategorieën
  app.get('/sitemap-hoofdcategorieen.xml', (req, res) => {
    const db = loadDb();
    const base = getBaseOrigin(req);
    const urls = db.cmp_categories
      .filter((c) => !c.parent_id && c.is_active && c.robots_index !== false)
      .map((cat) => ({
        loc: `${base}/categorie/${cat.slug}`,
        lastmod: cat.created_at,
        priority: '0.9',
      }));
    sendXml(res, buildSitemapXml(urls));
  });

  // 2. Deel 1 — Subcategorieën (flat /categorie/{slug})
  app.get('/sitemap-subcategorieen.xml', (req, res) => {
    const db = loadDb();
    const base = getBaseOrigin(req);
    const urls = db.cmp_categories
      .filter((c) => Boolean(c.parent_id) && c.is_active && c.robots_index !== false)
      .map((cat) => ({
        loc: `${base}/categorie/${cat.slug}`,
        lastmod: cat.created_at,
        priority: '0.8',
      }));
    sendXml(res, buildSitemapXml(urls));
  });

  // 3. Deel 1 — Producten (/producten/{slug})
  app.get('/sitemap-producten.xml', (req, res) => {
    const db = loadDb();
    const base = getBaseOrigin(req);
    const urls = db.cmp_products
      .filter((p) => p.status === 'published')
      .map((prod) => ({
        loc: `${base}/producten/${prod.slug}`,
        lastmod: prod.updated_at,
        priority: '0.9',
      }));
    sendXml(res, buildSitemapXml(urls));
  });

  // 4. Gedeeld — Blog & Bespaartips (/blog/{slug})
  app.get('/sitemap-blog.xml', (req, res) => {
    const db = loadDb();
    const base = getBaseOrigin(req);
    const blogs = db.cmp_blog_posts.filter((b) => b.status === 'published');
    const urls = [
      { loc: `${base}/blog`, lastmod: latestIso(blogs.map((b) => b.updated_at)), priority: '0.7' },
      ...blogs.map((post) => ({
        loc: `${base}/blog/${post.slug}`,
        lastmod: post.updated_at,
        priority: '0.7',
      })),
    ];
    sendXml(res, buildSitemapXml(urls));
  });

  // 5. Gedeeld — Home, Over ons, Contact & Juridische pagina's
  app.get('/sitemap-paginas.xml', (req, res) => {
    const db = loadDb();
    const base = getBaseOrigin(req);
    const sharedPages = db.cmp_cms_pages.filter((p) => p.is_published);
    const urls = [
      { loc: `${base}/`, lastmod: latestIso(db.cmp_products.map((p) => p.updated_at)), priority: '1.0' },
      ...sharedPages.map((page) => ({
        loc: `${base}/${page.slug}`,
        lastmod: page.updated_at,
        priority: '0.5',
      })),
    ];
    sendXml(res, buildSitemapXml(urls));
  });

  // 6. Deel 2 — Kortingscode Hub-pagina's
  app.get('/sitemap-kortingscode-paginas.xml', (req, res) => {
    const db = loadDb();
    const base = getBaseOrigin(req);
    const lastmod = latestIso([...db.cpn_deals.map((d) => d.updated_at), ...db.cpn_pages.map((p) => p.updated_at)]);
    const hubSlugs = new Set(['bedrijven', 'merken', 'speciale-aanbiedingen', 'categorieen', 'deals', 'aanbiedingen', 'bespaartips']);
    const urls: { loc: string; lastmod?: string; priority?: string }[] = [
      { loc: `${base}/kortingscode`, lastmod, priority: '1.0' },
      { loc: `${base}/kortingscode/aanbiedingen`, lastmod, priority: '0.9' },
      { loc: `${base}/kortingscode/bedrijven`, lastmod, priority: '0.9' },
      { loc: `${base}/kortingscode/speciale-aanbiedingen`, lastmod, priority: '0.9' },
      { loc: `${base}/kortingscode/categorieen`, lastmod, priority: '0.9' },
      ...db.cpn_pages
        .filter((p) => p.is_published && !hubSlugs.has(p.slug))
        .map((page) => ({
          loc: `${base}/kortingscode/${page.slug}`,
          lastmod: page.updated_at,
          priority: '0.6',
        })),
    ];
    sendXml(res, buildSitemapXml(urls));
  });

  // 7. Deel 2 — Kortingscode Winkels / Bedrijven
  app.get('/sitemap-kortingscode-winkels.xml', (req, res) => {
    const db = loadDb();
    const base = getBaseOrigin(req);
    const urls = db.cpn_brands
      .filter((b) => b.is_active)
      .map((brand) => {
        const latestDeal = latestIso(
          db.cpn_deals
            .filter((d) => d.is_active && d.brand_id === brand.id)
            .map((d) => d.updated_at),
        );
        return {
          loc: `${base}/kortingscode/${brand.slug}`,
          lastmod: brand.updated_at > latestDeal ? brand.updated_at : latestDeal,
          priority: '0.9',
        };
      });
    sendXml(res, buildSitemapXml(urls));
  });

  // 8. Deel 2 — Kortingscode Categorieën
  app.get('/sitemap-kortingscode-categorieen.xml', (req, res) => {
    const db = loadDb();
    const base = getBaseOrigin(req);
    const urls = db.cpn_categories
      .filter((c) => c.is_active)
      .map((cat) => {
        const latestDeal = latestIso(
          db.cpn_deals
            .filter((d) => d.is_active && d.category_ids.includes(cat.id))
            .map((d) => d.updated_at),
        );
        return {
          loc: `${base}/kortingscode/${cat.slug}`,
          lastmod: latestDeal || cat.created_at,
          priority: '0.8',
        };
      });
    sendXml(res, buildSitemapXml(urls));
  });

  // Backward-compatible module sitemap indexes
  app.get('/sitemap-comparison.xml', (req, res) => {
    const base = getBaseOrigin(req);
    sendXml(
      res,
      buildSitemapIndexXml([
        { loc: `${base}/sitemap-paginas.xml` },
        { loc: `${base}/sitemap-hoofdcategorieen.xml` },
        { loc: `${base}/sitemap-subcategorieen.xml` },
        { loc: `${base}/sitemap-producten.xml` },
        { loc: `${base}/sitemap-blog.xml` },
      ]),
    );
  });

  const sendCouponsSitemapIndex = (req: Request, res: Response) => {
    const base = getBaseOrigin(req);
    sendXml(
      res,
      buildSitemapIndexXml([
        { loc: `${base}/sitemap-kortingscode-paginas.xml` },
        { loc: `${base}/sitemap-kortingscode-winkels.xml` },
        { loc: `${base}/sitemap-kortingscode-categorieen.xml` },
      ]),
    );
  };
  app.get('/kortingscode/sitemap.xml', sendCouponsSitemapIndex);
  app.get('/gutscheine/sitemap.xml', sendCouponsSitemapIndex);

  // ==========================================
  // SEPARATE PUBLIC READ APIs
  // ==========================================
  // Part 1: ONLY cmp_* data (zero coupons!)
  app.get('/api/public/comparison', (_req, res) => {
    const db = loadDb();
    const enrichedProducts = enrichComparisonProducts(db).filter((p) => p.status === 'published');
    const publishedCategories = [...db.cmp_categories]
      .filter((c) => c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((cat) => {
        const childIds = db.cmp_categories
          .filter((sub) => sub.parent_id === cat.id)
          .map((sub) => sub.id);
        const matchIds = new Set([cat.id, ...childIds]);
        const product_count = enrichedProducts.filter(
          (p) =>
            matchIds.has(p.primary_category_id) ||
            (p.category_ids ?? []).some((cid) => matchIds.has(cid)),
        ).length;
        return {
          ...cat,
          product_count,
        };
      });

    const publishedPages = db.cmp_cms_pages.filter((p) => p.is_published);
    const publishedBlogs = db.cmp_blog_posts
      .filter((b) => b.status === 'published')
      .map((post) => {
        const category = db.cmp_categories.find((c) => c.id === post.category_id);
        const linkedProducts = post.product_ids
          .map((pid) => enrichedProducts.find((p) => p.id === pid))
          .filter(Boolean);
        return {
          ...post,
          category_label: post.category_label?.trim() || category?.name_nl || 'Bespaartips',
          category_slug: category?.slug ?? null,
          products: linkedProducts,
        };
      });

    res.json({
      categories: publishedCategories,
      merchants: db.cmp_merchants.map((m) => ({
        ...m,
        offer_count: db.cmp_product_offers.filter((o) => o.merchant_id === m.id).length,
      })),
      products: enrichedProducts,
      cms_pages: publishedPages,
      blog_posts: publishedBlogs,
    });
  });

  // Part 2: ONLY cpn_* data (zero products/merchants!)
  app.get('/api/public/coupons', (_req, res) => {
    const db = loadDb();
    const { removedCount } = pruneExpiredDeals(db);
    if (removedCount > 0) {
      saveDb(db);
    }

    const allEnriched = enrichCouponDeals(db).filter((d) => d.is_active);
    const activeDeals = allEnriched.filter((d) => !d.is_expired);

    // Recently expired deals (within 5 days, max 4 per brand, newest expiry first)
    const expiredByBrand = new Map<string, typeof allEnriched>();
    for (const deal of allEnriched) {
      if (!deal.is_expired) continue;
      const list = expiredByBrand.get(deal.brand_id) ?? [];
      list.push(deal);
      expiredByBrand.set(deal.brand_id, list);
    }
    const recentExpiredDeals: typeof allEnriched = [];
    for (const list of expiredByBrand.values()) {
      list
        .sort((a, b) => (b.expires_at ?? '').localeCompare(a.expires_at ?? ''))
        .slice(0, MAX_RECENT_EXPIRED_PER_BRAND)
        .forEach((d) => recentExpiredDeals.push(d));
    }

    const activeBrands = db.cpn_brands
      .filter((b) => b.is_active)
      .map((b) => ({
        ...b,
        active_deal_count: activeDeals.filter((d) => d.brand_id === b.id).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const activeCategories = [...db.cpn_categories]
      .filter((c) => c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({
        ...c,
        active_deal_count: activeDeals.filter((d) => d.category_ids.includes(c.id)).length,
      }));

    const hubPages = db.cpn_pages.filter((p) => p.is_published);
    const sharedPagesMapped = db.cmp_cms_pages
      .filter((p) => p.is_published && !hubPages.some((h) => h.slug === p.slug))
      .map((p) => ({
        id: p.id,
        title: p.title_nl,
        slug: p.slug,
        content_mdx_or_html: p.content_mdx_or_html,
        meta_title: p.meta_title,
        meta_description: p.meta_description,
        is_published: p.is_published,
        updated_at: p.updated_at,
        is_shared: true,
      }));
    const sponsoredOffers = db.cpn_sponsored_offers.filter((o) => o.is_active);
    // Unified blogs from single cmp_blog_posts source (zero duplicate blog storage!)
    const blogPosts = [...db.cmp_blog_posts]
      .filter((p) => p.status === 'published')
      .map((p) => ({
        id: p.id,
        title: p.title_nl,
        slug: p.slug,
        category_label:
          p.category_label ||
          db.cmp_categories.find((c) => c.id === p.category_id)?.name_nl?.toUpperCase() ||
          'BESPAARTIPS',
        excerpt: p.excerpt_nl,
        content_mdx_or_html: p.content_mdx_or_html,
        cover_image_url: p.cover_image_url || '/src/assets/images/hero_dutch_garden_1798561859604.jpg',
        published_at: (p.published_at || p.updated_at).slice(0, 10),
        meta_title: p.meta_title,
        meta_description: p.meta_description,
        canonical_url: p.canonical_url || `https://dealyx.nl/blog/${p.slug}`,
        is_published: true,
      }))
      .sort((a, b) => b.published_at.localeCompare(a.published_at));

    res.json({
      brands: activeBrands,
      categories: activeCategories,
      deals: activeDeals,
      expired_deals: recentExpiredDeals,
      pages: [...hubPages, ...sharedPagesMapped],
      sponsored_offers: sponsoredOffers,
      blog_posts: blogPosts,
    });
  });

  // Public Newsletter signup strictly for Dealyx (Part 2)
  app.post('/api/public/coupons/newsletter', (req, res) => {
    if (!verifyCsrf(req)) {
      res.status(403).json({ error: 'Ongeldige aanvraag-herkomst.' });
      return;
    }
    const parsed = cpnNewsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Controleer je gegevens.' });
      return;
    }
    const db = loadDb();
    const email = parsed.data.email.toLowerCase();
    const existing = db.cpn_newsletter_subscribers.find((s) => s.email.toLowerCase() === email);
    if (existing) {
      res.status(200).json({
        ok: true,
        alreadySubscribed: true,
        message: 'Dit e-mailadres is al ingeschreven voor de Dealyx nieuwsbrief.',
      });
      return;
    }
    db.cpn_newsletter_subscribers.push({
      id: newId('sub'),
      email,
      consent_accepted: true,
      subscribed_at: new Date().toISOString(),
    });
    saveDb(db);
    res.status(201).json({
      ok: true,
      message: 'Bedankt! Je ontvangt voortaan de beste Dealyx deals in je inbox.',
    });
  });

  // Public click/vote feedback strictly on cpn_deals
  app.post('/api/public/coupons/:id/vote', (req, res) => {
    const db = loadDb();
    const deal = db.cpn_deals.find((d) => d.id === req.params.id && d.is_active);
    if (!deal) {
      res.status(404).json({ error: 'Deal niet gevonden.' });
      return;
    }
    const worked = Boolean(req.body?.worked);
    deal.click_count = (deal.click_count || 0) + 1;
    deal.success_rate = worked
      ? Math.min(100, deal.success_rate || 96)
      : Math.max(70, (deal.success_rate || 96) - 1);
    saveDb(db);
    res.json({ ok: true, click_count: deal.click_count, success_rate: deal.success_rate });
  });

  // ==========================================
  // SHARED ADMIN AUTH & SESSION
  // ==========================================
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
      user: { username: session.username, role: normalizeRole(session.role) },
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
    const normalizedRole = normalizeRole(admin.role);
    const token = signSessionToken({ sub: admin.id, username: admin.username, role: normalizedRole });
    setSessionCookie(req, res, token);
    res.json({
      authenticated: true,
      token,
      user: { username: admin.username, display_name: admin.display_name || admin.username, role: normalizedRole },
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

  // Admin Users & Roles Management (super_admin ONLY)
  app.get('/api/admin/users', requireSuperAdmin, (_req, res) => {
    const db = loadDb();
    const safeUsers = db.admin_users.map((u) => ({
      id: u.id,
      username: u.username,
      display_name: u.display_name || u.username,
      role: normalizeRole(u.role),
      created_at: u.created_at,
      updated_at: u.updated_at,
    }));
    res.json({ users: safeUsers });
  });

  app.post('/api/admin/users', requireSuperAdmin, (req, res) => {
    const parsed = adminUserCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const lower = parsed.data.username.toLowerCase();
    if (db.admin_users.some((u) => u.username.toLowerCase() === lower)) {
      res.status(409).json({ error: `Gebruikersnaam "${parsed.data.username}" bestaat al.` });
      return;
    }
    const now = new Date().toISOString();
    const created = {
      id: newId('usr'),
      username: parsed.data.username,
      display_name: parsed.data.display_name || parsed.data.username,
      password_hash: hashPassword(parsed.data.password),
      role: parsed.data.role,
      created_at: now,
      updated_at: now,
    };
    db.admin_users.push(created);
    saveDb(db);
    res.status(201).json({
      user: {
        id: created.id,
        username: created.username,
        display_name: created.display_name,
        role: created.role,
        created_at: created.created_at,
        updated_at: created.updated_at,
      },
    });
  });

  app.put('/api/admin/users/:id', requireSuperAdmin, (req, res) => {
    const parsed = adminUserUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const target = db.admin_users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Gebruiker niet gevonden.' });
      return;
    }
    const session = (req as Request & { adminSession: { sub: string; username: string } }).adminSession;
    const isSelf = target.id === session.sub || target.username === session.username;
    if (isSelf && parsed.data.role !== 'super_admin') {
      res.status(400).json({ error: 'Je kunt je eigen volledige adminrol niet verlagen.' });
      return;
    }
    if (normalizeRole(target.role) === 'super_admin' && parsed.data.role !== 'super_admin') {
      const superCount = db.admin_users.filter((u) => normalizeRole(u.role) === 'super_admin').length;
      if (superCount <= 1) {
        res.status(400).json({ error: 'Er moet minimaal één volledige admin blijven bestaan.' });
        return;
      }
    }
    if (typeof parsed.data.display_name === 'string') {
      target.display_name = parsed.data.display_name.trim() || target.username;
    }
    target.role = parsed.data.role;
    if (parsed.data.password && parsed.data.password.length >= 8) {
      target.password_hash = hashPassword(parsed.data.password);
    }
    target.updated_at = new Date().toISOString();
    saveDb(db);
    res.json({
      user: {
        id: target.id,
        username: target.username,
        display_name: target.display_name || target.username,
        role: normalizeRole(target.role),
        created_at: target.created_at,
        updated_at: target.updated_at,
      },
    });
  });

  app.delete('/api/admin/users/:id', requireSuperAdmin, (req, res) => {
    const db = loadDb();
    const target = db.admin_users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Gebruiker niet gevonden.' });
      return;
    }
    const session = (req as Request & { adminSession: { sub: string; username: string } }).adminSession;
    if (target.id === session.sub || target.username === session.username) {
      res.status(400).json({ error: 'Je kunt je eigen account niet verwijderen.' });
      return;
    }
    if (normalizeRole(target.role) === 'super_admin') {
      const superCount = db.admin_users.filter((u) => normalizeRole(u.role) === 'super_admin').length;
      if (superCount <= 1) {
        res.status(400).json({ error: 'De laatste volledige admin kan niet worden verwijderd.' });
        return;
      }
    }
    db.admin_users = db.admin_users.filter((u) => u.id !== target.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Shared Redirects (scoped by module: 'comparison' | 'coupons')
  app.get('/api/admin/redirects', requireAdmin, (req, res) => {
    const db = loadDb();
    const session = (req as Request & { adminSession: { role: string } }).adminSession;
    const role = normalizeRole(session.role);
    const mod = req.query.module as RedirectModule | undefined;
    if (mod === 'comparison' && role === 'part2_admin') {
      res.status(403).json({ error: 'Geen toegang tot Deel 1 redirects.' });
      return;
    }
    if (mod === 'coupons' && role === 'part1_admin') {
      res.status(403).json({ error: 'Geen toegang tot Deel 2 redirects.' });
      return;
    }
    const filtered = mod === 'comparison' || mod === 'coupons'
      ? db.slug_redirects.filter((r) => r.module === mod)
      : role === 'part1_admin'
        ? db.slug_redirects.filter((r) => r.module === 'comparison')
        : role === 'part2_admin'
          ? db.slug_redirects.filter((r) => r.module === 'coupons')
          : db.slug_redirects;
    res.json({ redirects: filtered });
  });

  app.delete('/api/admin/redirects/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    const session = (req as Request & { adminSession: { role: string } }).adminSession;
    const role = normalizeRole(session.role);
    const redir = db.slug_redirects.find((r) => r.id === req.params.id);
    if (!redir) {
      res.status(404).json({ error: 'Redirect niet gevonden.' });
      return;
    }
    if (
      (redir.module === 'comparison' && role === 'part2_admin') ||
      (redir.module === 'coupons' && role === 'part1_admin')
    ) {
      res.status(403).json({ error: 'Geen toegang tot deze redirect.' });
      return;
    }
    db.slug_redirects = db.slug_redirects.filter((r) => r.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // ==========================================
  // ADMIN WORKSPACE 1: PRICE COMPARISON (cmp_*)
  // ==========================================
  app.get('/api/admin/comparison/dashboard', requirePart1, (_req, res) => {
    const db = loadDb();
    const enriched = enrichComparisonProducts(db);
    const topDrops = [...enriched].sort((a, b) => b.drop_percent - a.drop_percent).slice(0, 5);

    res.json({
      kpis: {
        totalProducts: db.cmp_products.length,
        publishedProducts: db.cmp_products.filter((p) => p.status === 'published').length,
        activeOffers: db.cmp_product_offers.filter((o) => o.availability_status !== 'out_of_stock').length,
        totalCategories: db.cmp_categories.length,
        draftBlogs: db.cmp_blog_posts.filter((b) => b.status === 'draft').length,
        draftPages: db.cmp_cms_pages.filter((p) => !p.is_published).length,
        totalClicks: db.cmp_affiliate_clicks.length,
        slugRedirects: db.slug_redirects.filter((r) => r.module === 'comparison').length,
      },
      recentImports: db.cmp_import_jobs.slice(0, 5),
      topDrops,
      recentClicks: db.cmp_affiliate_clicks.slice(-10).reverse(),
    });
  });

  // cmp_categories (Part 1 + full SEO fields)
  app.get('/api/admin/comparison/categories', requirePart1, (_req, res) => {
    const db = loadDb();
    const categories = [...db.cmp_categories]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((cat) => {
        const childIds = db.cmp_categories
          .filter((sub) => sub.parent_id === cat.id)
          .map((sub) => sub.id);
        const matchIds = new Set([cat.id, ...childIds]);
        const product_count = db.cmp_products.filter(
          (p) =>
            matchIds.has(p.primary_category_id) ||
            (p.category_ids ?? []).some((cid) => matchIds.has(cid)),
        ).length;
        return {
          ...cat,
          bottom_content_nl: cat.bottom_content_nl ?? '',
          faqs: Array.isArray(cat.faqs) ? cat.faqs : [],
          canonical_url: cat.canonical_url ?? '',
          robots_index: cat.robots_index !== false,
          product_count,
          subcategory_count: childIds.length,
        };
      });
    res.json({ categories });
  });

  app.post('/api/admin/comparison/categories', requirePart1, (req, res) => {
    const parsed = cmpCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.cmp_categories.map((c) => c.slug)), parsed.data.slug ?? '', parsed.data.name_nl);
    const created = {
      id: newId('cat'),
      name_nl: parsed.data.name_nl,
      slug,
      parent_id: parsed.data.parent_id || null,
      description_nl: parsed.data.description_nl,
      bottom_content_nl: parsed.data.bottom_content_nl,
      faqs: parsed.data.faqs,
      icon_name: parsed.data.icon_name,
      meta_title: parsed.data.meta_title,
      meta_description: parsed.data.meta_description,
      canonical_url: parsed.data.canonical_url,
      robots_index: parsed.data.robots_index,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active,
      created_at: new Date().toISOString(),
    };
    db.cmp_categories.push(created);
    saveDb(db);
    res.status(201).json({ category: created });
  });

  app.put('/api/admin/comparison/categories/:id', requirePart1, (req, res) => {
    const parsed = cmpCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const cat = db.cmp_categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Categorie niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.cmp_categories.filter((c) => c.id !== cat.id).map((c) => c.slug));
    const nextSlug = parsed.data.slug ? slugifyNl(parsed.data.slug) : cat.slug;
    if (otherSlugs.has(nextSlug)) {
      res.status(409).json({ error: `Slug "${nextSlug}" is al in gebruik.` });
      return;
    }
    const oldPath = getCategoryPath(db, cat.id);
    cat.name_nl = parsed.data.name_nl;
    cat.slug = nextSlug;
    cat.parent_id = parsed.data.parent_id === cat.id ? null : parsed.data.parent_id || null;
    cat.description_nl = parsed.data.description_nl;
    cat.bottom_content_nl = parsed.data.bottom_content_nl;
    cat.faqs = parsed.data.faqs;
    cat.icon_name = parsed.data.icon_name;
    cat.meta_title = parsed.data.meta_title;
    cat.meta_description = parsed.data.meta_description;
    cat.canonical_url = parsed.data.canonical_url;
    cat.robots_index = parsed.data.robots_index;
    cat.sort_order = parsed.data.sort_order;
    cat.is_active = parsed.data.is_active;
    const newPath = getCategoryPath(db, cat.id);
    if (oldPath !== newPath) {
      recordPathRedirect(db, 'comparison', oldPath, newPath);
    }
    saveDb(db);
    res.json({ category: cat, redirectedFrom: oldPath !== newPath ? oldPath : null });
  });

  app.delete('/api/admin/comparison/categories/:id', requirePart1, (req, res) => {
    const db = loadDb();
    const id = req.params.id;
    if (db.cmp_products.some((p) => p.primary_category_id === id)) {
      res.status(409).json({ error: 'Categorie bevat nog producten. Verplaats eerst de producten.' });
      return;
    }
    db.cmp_categories = db.cmp_categories.filter((c) => c.id !== id);
    for (const c of db.cmp_categories) {
      if (c.parent_id === id) c.parent_id = null;
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // cmp_merchants
  app.get('/api/admin/comparison/merchants', requirePart1, (_req, res) => {
    const db = loadDb();
    res.json({ merchants: db.cmp_merchants });
  });

  app.post('/api/admin/comparison/merchants', requirePart1, (req, res) => {
    const parsed = cmpMerchantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.cmp_merchants.map((m) => m.slug)), parsed.data.slug ?? '', parsed.data.name);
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
    db.cmp_merchants.push(created);
    saveDb(db);
    res.status(201).json({ merchant: created });
  });

  // cmp_products
  app.get('/api/admin/comparison/products', requirePart1, (_req, res) => {
    const db = loadDb();
    res.json({ products: enrichComparisonProducts(db) });
  });

  app.post('/api/admin/comparison/products', requirePart1, (req, res) => {
    const parsed = cmpProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.cmp_products.map((p) => p.slug)), parsed.data.slug ?? '', parsed.data.title_nl);
    const now = new Date().toISOString();
    const productId = newId('prod');
    const created: CmpProductRecord = {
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
      category_ids: Array.from(new Set([parsed.data.primary_category_id, ...parsed.data.category_ids])),
      lowest_price_eur: parsed.data.original_price_eur ?? 0,
      original_price_eur: parsed.data.original_price_eur ?? 0,
      rating_avg: parsed.data.rating_avg,
      review_count: parsed.data.review_count,
      is_featured: parsed.data.is_featured,
      status: parsed.data.status,
      created_at: now,
      updated_at: now,
    };
    db.cmp_products.unshift(created);
    if (parsed.data.offers?.length) {
      for (const off of parsed.data.offers) {
        const offer: CmpProductOfferRecord = {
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
        db.cmp_product_offers.push(offer);
        db.cmp_price_history.push({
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
    res.status(201).json({ product: enrichComparisonProducts(db).find((p) => p.id === productId) });
  });

  app.put('/api/admin/comparison/products/:id', requirePart1, (req, res) => {
    const parsed = cmpProductSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const product = db.cmp_products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.cmp_products.filter((p) => p.id !== product.id).map((p) => p.slug));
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
    product.category_ids = Array.from(new Set([parsed.data.primary_category_id, ...parsed.data.category_ids]));
    if (typeof parsed.data.original_price_eur === 'number') {
      product.original_price_eur = parsed.data.original_price_eur;
    }
    product.rating_avg = parsed.data.rating_avg;
    product.review_count = parsed.data.review_count;
    product.is_featured = parsed.data.is_featured;
    product.status = parsed.data.status;
    product.updated_at = now;

    if (oldSlug !== product.slug) {
      recordPathRedirect(db, 'comparison', `/producten/${oldSlug}`, `/producten/${product.slug}`);
    }

    if (parsed.data.offers) {
      const existingOffers = db.cmp_product_offers.filter((o) => o.product_id === product.id);
      const remaining = db.cmp_product_offers.filter((o) => o.product_id !== product.id);
      const nextOffers: CmpProductOfferRecord[] = parsed.data.offers.map((off) => {
        const prev = existingOffers.find((e) => e.id === off.id);
        if (!prev || prev.price_eur !== off.price_eur) {
          db.cmp_price_history.push({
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
      db.cmp_product_offers = [...remaining, ...nextOffers];
      recalculateProductPrice(db, product.id);
    }

    saveDb(db);
    res.json({
      product: enrichComparisonProducts(db).find((p) => p.id === product.id),
      redirectedFrom: oldSlug !== product.slug ? `/producten/${oldSlug}` : null,
    });
  });

  app.delete('/api/admin/comparison/products/:id', requirePart1, (req, res) => {
    const db = loadDb();
    const id = req.params.id;
    db.cmp_products = db.cmp_products.filter((p) => p.id !== id);
    db.cmp_product_offers = db.cmp_product_offers.filter((o) => o.product_id !== id);
    db.cmp_price_history = db.cmp_price_history.filter((h) => h.product_id !== id);
    for (const post of db.cmp_blog_posts) {
      post.product_ids = post.product_ids.filter((pid) => pid !== id);
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // cmp_cms_pages
  app.get('/api/admin/comparison/cms-pages', requireAdmin, (_req, res) => {
    res.json({ pages: loadDb().cmp_cms_pages });
  });

  app.post('/api/admin/comparison/cms-pages', requireAdmin, (req, res) => {
    const parsed = cmpCmsPageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.cmp_cms_pages.map((p) => p.slug)), parsed.data.slug ?? '', parsed.data.title_nl);
    const created = {
      id: newId('page'),
      title_nl: parsed.data.title_nl,
      slug,
      content_mdx_or_html: parsed.data.content_mdx_or_html,
      meta_title: parsed.data.meta_title,
      meta_description: parsed.data.meta_description,
      canonical_url: parsed.data.canonical_url,
      is_published: parsed.data.is_published,
      updated_at: new Date().toISOString(),
    };
    db.cmp_cms_pages.push(created);
    saveDb(db);
    res.status(201).json({ page: created });
  });

  app.put('/api/admin/comparison/cms-pages/:id', requireAdmin, (req, res) => {
    const parsed = cmpCmsPageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const page = db.cmp_cms_pages.find((p) => p.id === req.params.id);
    if (!page) {
      res.status(404).json({ error: 'Pagina niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.cmp_cms_pages.filter((p) => p.id !== page.id).map((p) => p.slug));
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
    page.canonical_url = parsed.data.canonical_url;
    page.is_published = parsed.data.is_published;
    page.updated_at = new Date().toISOString();
    if (oldSlug !== page.slug) {
      recordPathRedirect(db, 'comparison', `/${oldSlug}`, `/${page.slug}`);
    }
    saveDb(db);
    res.json({ page, redirectedFrom: oldSlug !== page.slug ? `/${oldSlug}` : null });
  });

  app.delete('/api/admin/comparison/cms-pages/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.cmp_cms_pages = db.cmp_cms_pages.filter((p) => p.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // cmp_blog_posts
  app.get('/api/admin/comparison/blog-posts', requireAdmin, (_req, res) => {
    res.json({ posts: loadDb().cmp_blog_posts });
  });

  app.post('/api/admin/comparison/blog-posts', requireAdmin, (req, res) => {
    const parsed = cmpBlogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.cmp_blog_posts.map((b) => b.slug)), parsed.data.slug ?? '', parsed.data.title_nl);
    const now = new Date().toISOString();
    const created = {
      id: newId('blog'),
      title_nl: parsed.data.title_nl,
      slug,
      excerpt_nl: parsed.data.excerpt_nl,
      content_mdx_or_html: parsed.data.content_mdx_or_html,
      cover_image_url: parsed.data.cover_image_url ?? null,
      category_id: parsed.data.category_id || null,
      category_label: parsed.data.category_label || '',
      product_ids: parsed.data.product_ids,
      meta_title: parsed.data.meta_title,
      meta_description: parsed.data.meta_description,
      canonical_url: parsed.data.canonical_url,
      status: parsed.data.status,
      published_at: parsed.data.status === 'published' ? now : null,
      updated_at: now,
    };
    db.cmp_blog_posts.unshift(created);
    saveDb(db);
    res.status(201).json({ post: created });
  });

  app.put('/api/admin/comparison/blog-posts/:id', requireAdmin, (req, res) => {
    const parsed = cmpBlogPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const post = db.cmp_blog_posts.find((b) => b.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Blogartikel niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.cmp_blog_posts.filter((b) => b.id !== post.id).map((b) => b.slug));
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
    post.category_label = parsed.data.category_label || '';
    post.product_ids = parsed.data.product_ids;
    post.meta_title = parsed.data.meta_title;
    post.meta_description = parsed.data.meta_description;
    post.canonical_url = parsed.data.canonical_url;
    if (parsed.data.status === 'published' && !post.published_at) post.published_at = now;
    post.status = parsed.data.status;
    post.updated_at = now;
    if (oldSlug !== post.slug) {
      recordPathRedirect(db, 'comparison', `/blog/${oldSlug}`, `/blog/${post.slug}`);
    }
    saveDb(db);
    res.json({ post, redirectedFrom: oldSlug !== post.slug ? `/blog/${oldSlug}` : null });
  });

  app.delete('/api/admin/comparison/blog-posts/:id', requireAdmin, (req, res) => {
    const db = loadDb();
    db.cmp_blog_posts = db.cmp_blog_posts.filter((b) => b.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // cmp_import_jobs (Awin / custom CSV)
  app.get('/api/admin/comparison/import-jobs', requirePart1, (_req, res) => {
    res.json({ jobs: loadDb().cmp_import_jobs });
  });

  app.get('/api/admin/comparison/import-jobs/:id/errors.csv', requirePart1, (req, res) => {
    const job = loadDb().cmp_import_jobs.find((j) => j.id === req.params.id);
    if (!job) {
      res.status(404).send('Importjob niet gevonden.');
      return;
    }
    const lines = [
      'Rij,Reden,Voorbeeld',
      ...job.errors.map((e) => `${csvEscape(e.row)},${csvEscape(e.reason)},${csvEscape(e.raw_preview)}`),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cmp-fouten-${slugifyNl(job.file_name)}.csv"`);
    res.send(lines.join('\n'));
  });

  app.post('/api/admin/comparison/csv/preview', requirePart1, csvUpload.single('file'), (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Selecteer een .csv of .tsv bestand.' });
      return;
    }
    const parsed = Papa.parse<Record<string, string>>(file.buffer.toString('utf8'), {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
    });
    const headers = parsed.meta.fields ?? [];
    const rows = parsed.data.slice(0, 10_000);
    const isAwin = headers.some((h) => h.toLowerCase().startsWith('aw_'));
    res.json({
      file_name: file.originalname,
      network_name: isAwin ? 'awin' : 'custom_csv',
      headers,
      total_rows: rows.length,
      preview_rows: rows.slice(0, 20),
      all_rows: rows,
      suggested_mapping: detectAwinMapping(headers),
    });
  });

  app.post('/api/admin/comparison/csv/commit', requirePart1, (req, res) => {
    const parsed = cmpCsvImportCommitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const { network_name, file_name, target_category_id, conflict_mode, mapping, rows } = parsed.data;
    const targetCategory = db.cmp_categories.find((c) => c.id === target_category_id);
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
      const rowNum = index + 2;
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
      if (rawUrl && !isSafeHttpUrl(rawUrl)) {
        errors.push({ row: rowNum, reason: 'Onveilige affiliate URL', raw_preview: rawUrl.slice(0, 120) });
        return;
      }
      const safeUrl = rawUrl || 'https://www.bol.com';

      const mSlug = slugifyNl(merchantName) || 'partnerwinkel';
      let merchant = db.cmp_merchants.find(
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
        db.cmp_merchants.push(merchant);
      }

      let product = ean ? db.cmp_products.find((p) => p.ean_gtin && p.ean_gtin === ean) : undefined;
      if (!product && externalId) {
        const matchedOffer = db.cmp_product_offers.find((o) => o.external_product_id === externalId);
        if (matchedOffer) product = db.cmp_products.find((p) => p.id === matchedOffer.product_id);
      }

      if (product) {
        if (conflict_mode === 'skip') {
          skipped += 1;
          return;
        }
        updated += 1;
        if (imageUrl && !product.image_url && isSafeHttpUrl(imageUrl)) product.image_url = imageUrl;
        if (brand && !product.brand) product.brand = brand.toUpperCase();
        product.updated_at = now;
      } else {
        inserted += 1;
        const slug = ensureUniqueSlug(new Set(db.cmp_products.map((p) => p.slug)), title, 'product');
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
        db.cmp_products.unshift(product);
      }

      const existingOffer = db.cmp_product_offers.find(
        (o) => o.product_id === product.id && (o.merchant_id === merchant.id || (externalId && o.external_product_id === externalId)),
      );
      if (existingOffer) {
        existingOffer.price_eur = price;
        existingOffer.old_price_eur = oldPrice ?? existingOffer.old_price_eur;
        existingOffer.shipping_cost_eur = shipping;
        existingOffer.availability_status = availability;
        existingOffer.affiliate_url = safeUrl;
        existingOffer.last_synced_at = now;
      } else {
        db.cmp_product_offers.push({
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
      db.cmp_price_history.push({ id: newId('ph'), product_id: product.id, merchant_id: merchant.id, price_eur: price, recorded_at: now });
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
    db.cmp_import_jobs.unshift(job);
    saveDb(db);
    res.status(201).json({ job });
  });

  // ==========================================
  // ADMIN WORKSPACE 2: GUTSCHEINE / COUPONS (cpn_*)
  // ==========================================
  app.get('/api/admin/gutscheine/dashboard', requirePart2, (_req, res) => {
    const db = loadDb();
    const totalClicks = db.cpn_deals.reduce((sum, d) => sum + (d.click_count || 0), 0);
    const topDeals = enrichCouponDeals(db)
      .sort((a, b) => b.click_count - a.click_count)
      .slice(0, 5);
    res.json({
      kpis: {
        totalBrands: db.cpn_brands.length,
        activeBrands: db.cpn_brands.filter((b) => b.is_active).length,
        totalCategories: db.cpn_categories.length,
        totalDeals: db.cpn_deals.length,
        activeCodes: db.cpn_deals.filter((d) => d.is_active && d.deal_type === 'code').length,
        verifiedDeals: db.cpn_deals.filter((d) => d.is_active && Boolean(d.verified_at)).length,
        totalClicks,
        slugRedirects: db.slug_redirects.filter((r) => r.module === 'coupons').length,
      },
      topDeals,
      recentImports: db.cpn_import_jobs.slice(0, 5),
    });
  });

  // cpn_brands
  app.get('/api/admin/gutscheine/brands', requirePart2, (_req, res) => {
    const db = loadDb();
    res.json({
      brands: db.cpn_brands.map((b) => ({
        ...b,
        deal_count: db.cpn_deals.filter((d) => d.brand_id === b.id).length,
      })),
    });
  });

  app.post('/api/admin/gutscheine/brands', requirePart2, (req, res) => {
    const parsed = cpnBrandSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.cpn_brands.map((b) => b.slug)), parsed.data.slug ?? '', parsed.data.name);
    const now = new Date().toISOString();
    const created = {
      id: newId('cb'),
      name: parsed.data.name,
      slug,
      logo_url: parsed.data.logo_url ?? null,
      website_url: parsed.data.website_url,
      affiliate_url: parsed.data.affiliate_url,
      description: parsed.data.description,
      meta_title: parsed.data.meta_title,
      meta_description: parsed.data.meta_description,
      is_featured: parsed.data.is_featured,
      is_active: parsed.data.is_active,
      created_at: now,
      updated_at: now,
    };
    db.cpn_brands.unshift(created);
    saveDb(db);
    res.status(201).json({ brand: created });
  });

  app.put('/api/admin/gutscheine/brands/:id', requirePart2, (req, res) => {
    const parsed = cpnBrandSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const brand = db.cpn_brands.find((b) => b.id === req.params.id);
    if (!brand) {
      res.status(404).json({ error: 'Merk niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.cpn_brands.filter((b) => b.id !== brand.id).map((b) => b.slug));
    const nextSlug = parsed.data.slug ? slugifyNl(parsed.data.slug) : brand.slug;
    if (otherSlugs.has(nextSlug)) {
      res.status(409).json({ error: `Slug "${nextSlug}" is al in gebruik.` });
      return;
    }
    const oldSlug = brand.slug;
    brand.name = parsed.data.name;
    brand.slug = nextSlug;
    brand.logo_url = parsed.data.logo_url ?? null;
    brand.website_url = parsed.data.website_url;
    brand.affiliate_url = parsed.data.affiliate_url;
    brand.description = parsed.data.description;
    brand.meta_title = parsed.data.meta_title;
    brand.meta_description = parsed.data.meta_description;
    brand.is_featured = parsed.data.is_featured;
    brand.is_active = parsed.data.is_active;
    brand.updated_at = new Date().toISOString();
    if (oldSlug !== brand.slug) {
      recordPathRedirect(db, 'coupons', `/gutscheine/brands/${oldSlug}`, `/gutscheine/brands/${brand.slug}`);
    }
    saveDb(db);
    res.json({ brand, redirectedFrom: oldSlug !== brand.slug ? `/gutscheine/brands/${oldSlug}` : null });
  });

  app.delete('/api/admin/gutscheine/brands/:id', requirePart2, (req, res) => {
    const db = loadDb();
    if (db.cpn_deals.some((d) => d.brand_id === req.params.id)) {
      res.status(409).json({ error: 'Merk heeft nog gekoppelde deals. Verwijder of verplaats die eerst.' });
      return;
    }
    db.cpn_brands = db.cpn_brands.filter((b) => b.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // cpn_categories
  app.get('/api/admin/gutscheine/categories', requirePart2, (_req, res) => {
    res.json({ categories: [...loadDb().cpn_categories].sort((a, b) => a.sort_order - b.sort_order) });
  });

  app.post('/api/admin/gutscheine/categories', requirePart2, (req, res) => {
    const parsed = cpnCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.cpn_categories.map((c) => c.slug)), parsed.data.slug ?? '', parsed.data.name);
    const created = {
      id: newId('cc'),
      name: parsed.data.name,
      slug,
      parent_id: parsed.data.parent_id || null,
      description: parsed.data.description,
      meta_title: parsed.data.meta_title,
      meta_description: parsed.data.meta_description,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active,
      created_at: new Date().toISOString(),
    };
    db.cpn_categories.push(created);
    saveDb(db);
    res.status(201).json({ category: created });
  });

  app.put('/api/admin/gutscheine/categories/:id', requirePart2, (req, res) => {
    const parsed = cpnCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const cat = db.cpn_categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Categorie niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.cpn_categories.filter((c) => c.id !== cat.id).map((c) => c.slug));
    const nextSlug = parsed.data.slug ? slugifyNl(parsed.data.slug) : cat.slug;
    if (otherSlugs.has(nextSlug)) {
      res.status(409).json({ error: `Slug "${nextSlug}" is al in gebruik.` });
      return;
    }
    const oldSlug = cat.slug;
    cat.name = parsed.data.name;
    cat.slug = nextSlug;
    cat.parent_id = parsed.data.parent_id === cat.id ? null : parsed.data.parent_id || null;
    cat.description = parsed.data.description;
    cat.meta_title = parsed.data.meta_title;
    cat.meta_description = parsed.data.meta_description;
    cat.sort_order = parsed.data.sort_order;
    cat.is_active = parsed.data.is_active;
    if (oldSlug !== cat.slug) {
      recordPathRedirect(db, 'coupons', `/gutscheine/category/${oldSlug}`, `/gutscheine/category/${cat.slug}`);
    }
    saveDb(db);
    res.json({ category: cat, redirectedFrom: oldSlug !== cat.slug ? `/gutscheine/category/${oldSlug}` : null });
  });

  app.delete('/api/admin/gutscheine/categories/:id', requirePart2, (req, res) => {
    const db = loadDb();
    const id = req.params.id;
    db.cpn_categories = db.cpn_categories.filter((c) => c.id !== id);
    for (const c of db.cpn_categories) {
      if (c.parent_id === id) c.parent_id = null;
    }
    for (const d of db.cpn_deals) {
      d.category_ids = d.category_ids.filter((cid) => cid !== id);
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // cpn_deals
  app.get('/api/admin/gutscheine/deals', requirePart2, (_req, res) => {
    const db = loadDb();
    const { removedCount } = pruneExpiredDeals(db);
    if (removedCount > 0) {
      saveDb(db);
    }
    res.json({ deals: enrichCouponDeals(db), auto_deleted_expired: removedCount });
  });

  app.post('/api/admin/gutscheine/deals', requirePart2, (req, res) => {
    const parsed = cpnDealSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    if (!db.cpn_brands.some((b) => b.id === parsed.data.brand_id)) {
      res.status(400).json({ error: 'Geselecteerd merk bestaat niet.' });
      return;
    }
    const now = new Date().toISOString();
    const created = {
      id: newId('deal'),
      brand_id: parsed.data.brand_id,
      category_ids: parsed.data.category_ids,
      deal_type: parsed.data.deal_type,
      title: parsed.data.title,
      description: parsed.data.description,
      code: parsed.data.deal_type === 'code' ? parsed.data.code?.trim() || null : null,
      discount_badge: parsed.data.discount_badge,
      min_spend_eur: parsed.data.min_spend_eur ?? null,
      affiliate_url: parsed.data.affiliate_url,
      verified_at: parsed.data.verified === false ? null : now,
      expires_at: parsed.data.expires_at || null,
      is_exclusive: parsed.data.is_exclusive,
      is_featured: parsed.data.is_featured,
      is_active: parsed.data.is_active,
      priority: parsed.data.priority,
      click_count: 0,
      success_rate: 100,
      terms: parsed.data.terms,
      created_at: now,
      updated_at: now,
    };
    db.cpn_deals.unshift(created);
    saveDb(db);
    res.status(201).json({ deal: enrichCouponDeals(db).find((d) => d.id === created.id) });
  });

  app.put('/api/admin/gutscheine/deals/:id', requirePart2, (req, res) => {
    const parsed = cpnDealSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const deal = db.cpn_deals.find((d) => d.id === req.params.id);
    if (!deal) {
      res.status(404).json({ error: 'Deal niet gevonden.' });
      return;
    }
    const now = new Date().toISOString();
    deal.brand_id = parsed.data.brand_id;
    deal.category_ids = parsed.data.category_ids;
    deal.deal_type = parsed.data.deal_type;
    deal.title = parsed.data.title;
    deal.description = parsed.data.description;
    deal.code = parsed.data.deal_type === 'code' ? parsed.data.code?.trim() || null : null;
    deal.discount_badge = parsed.data.discount_badge;
    deal.min_spend_eur = parsed.data.min_spend_eur ?? null;
    deal.affiliate_url = parsed.data.affiliate_url;
    if (typeof parsed.data.verified === 'boolean') {
      deal.verified_at = parsed.data.verified ? now : null;
    }
    deal.expires_at = parsed.data.expires_at || null;
    deal.is_exclusive = parsed.data.is_exclusive;
    deal.is_featured = parsed.data.is_featured;
    deal.is_active = parsed.data.is_active;
    deal.priority = parsed.data.priority;
    deal.terms = parsed.data.terms;
    deal.updated_at = now;
    saveDb(db);
    res.json({ deal: enrichCouponDeals(db).find((d) => d.id === deal.id) });
  });

  app.delete('/api/admin/gutscheine/deals/:id', requirePart2, (req, res) => {
    const db = loadDb();
    db.cpn_deals = db.cpn_deals.filter((d) => d.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // cpn_pages
  app.get('/api/admin/gutscheine/pages', requirePart2, (_req, res) => {
    res.json({ pages: loadDb().cpn_pages });
  });

  app.post('/api/admin/gutscheine/pages', requirePart2, (req, res) => {
    const parsed = cpnPageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const slug = ensureUniqueSlug(new Set(db.cpn_pages.map((p) => p.slug)), parsed.data.slug ?? '', parsed.data.title);
    const created = {
      id: newId('cpn-page'),
      title: parsed.data.title,
      slug,
      content_mdx_or_html: parsed.data.content_mdx_or_html,
      meta_title: parsed.data.meta_title,
      meta_description: parsed.data.meta_description,
      is_published: parsed.data.is_published,
      updated_at: new Date().toISOString(),
    };
    db.cpn_pages.push(created);
    saveDb(db);
    res.status(201).json({ page: created });
  });

  app.put('/api/admin/gutscheine/pages/:id', requirePart2, (req, res) => {
    const parsed = cpnPageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const page = db.cpn_pages.find((p) => p.id === req.params.id);
    if (!page) {
      res.status(404).json({ error: 'Pagina niet gevonden.' });
      return;
    }
    const otherSlugs = new Set(db.cpn_pages.filter((p) => p.id !== page.id).map((p) => p.slug));
    const nextSlug = parsed.data.slug ? slugifyNl(parsed.data.slug) : page.slug;
    if (otherSlugs.has(nextSlug)) {
      res.status(409).json({ error: `Slug "${nextSlug}" bestaat al.` });
      return;
    }
    const oldSlug = page.slug;
    page.title = parsed.data.title;
    page.slug = nextSlug;
    page.content_mdx_or_html = parsed.data.content_mdx_or_html;
    page.meta_title = parsed.data.meta_title;
    page.meta_description = parsed.data.meta_description;
    page.is_published = parsed.data.is_published;
    page.updated_at = new Date().toISOString();
    if (oldSlug !== page.slug) {
      recordPathRedirect(db, 'coupons', `/kortingscode/${oldSlug}`, `/kortingscode/${page.slug}`);
    }
    saveDb(db);
    res.json({ page, redirectedFrom: oldSlug !== page.slug ? `/kortingscode/${oldSlug}` : null });
  });

  app.delete('/api/admin/gutscheine/pages/:id', requirePart2, (req, res) => {
    const db = loadDb();
    db.cpn_pages = db.cpn_pages.filter((p) => p.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // cpn_sponsored_offers (Hero Slider Banners & Sponsored Full Banners)
  app.get('/api/admin/gutscheine/banners', requirePart2, (_req, res) => {
    res.json({ banners: loadDb().cpn_sponsored_offers });
  });

  app.post('/api/admin/gutscheine/banners', requirePart2, (req, res) => {
    const parsed = cpnBannerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const created = {
      id: newId(parsed.data.placement === 'hero' ? 'cpn_home_hero' : 'hl'),
      badge: parsed.data.badge,
      title: parsed.data.title,
      subtitle: parsed.data.subtitle || undefined,
      shop_name: parsed.data.shop_name,
      shop_slug: parsed.data.shop_slug || undefined,
      discount_text: parsed.data.discount_text,
      image_url: parsed.data.image_url,
      affiliate_url: parsed.data.affiliate_url,
      placement: parsed.data.placement,
      is_sponsored: parsed.data.is_sponsored,
      is_active: parsed.data.is_active,
    };
    db.cpn_sponsored_offers.push(created);
    saveDb(db);
    res.status(201).json({ banner: created });
  });

  app.put('/api/admin/gutscheine/banners/:id', requirePart2, (req, res) => {
    const parsed = cpnBannerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const banner = db.cpn_sponsored_offers.find((b) => b.id === req.params.id);
    if (!banner) {
      res.status(404).json({ error: 'Banner niet gevonden.' });
      return;
    }
    banner.badge = parsed.data.badge;
    banner.title = parsed.data.title;
    banner.subtitle = parsed.data.subtitle || undefined;
    banner.shop_name = parsed.data.shop_name;
    banner.shop_slug = parsed.data.shop_slug || undefined;
    banner.discount_text = parsed.data.discount_text;
    banner.image_url = parsed.data.image_url;
    banner.affiliate_url = parsed.data.affiliate_url;
    banner.placement = parsed.data.placement;
    banner.is_sponsored = parsed.data.is_sponsored;
    banner.is_active = parsed.data.is_active;
    saveDb(db);
    res.json({ banner });
  });

  app.post('/api/admin/gutscheine/banners/reorder', requirePart2, (req, res) => {
    const parsed = cpnBannerReorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const byId = new Map(db.cpn_sponsored_offers.map((b) => [b.id, b]));
    const reordered: typeof db.cpn_sponsored_offers = [];
    for (const id of parsed.data.orderedIds) {
      const item = byId.get(id);
      if (item) {
        reordered.push(item);
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      reordered.push(remaining);
    }
    db.cpn_sponsored_offers = reordered;
    saveDb(db);
    res.json({ banners: db.cpn_sponsored_offers });
  });

  app.delete('/api/admin/gutscheine/banners/:id', requirePart2, (req, res) => {
    const db = loadDb();
    db.cpn_sponsored_offers = db.cpn_sponsored_offers.filter((b) => b.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Optional Coupon CSV Import
  app.get('/api/admin/gutscheine/import-jobs', requirePart2, (_req, res) => {
    res.json({ jobs: loadDb().cpn_import_jobs });
  });

  app.post('/api/admin/gutscheine/csv/preview', requirePart2, csvUpload.single('file'), (req, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Selecteer een .csv bestand.' });
      return;
    }
    const parsed = Papa.parse<Record<string, string>>(file.buffer.toString('utf8'), {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
    });
    const headers = parsed.meta.fields ?? [];
    const rows = parsed.data.slice(0, 5_000);
    res.json({
      file_name: file.originalname,
      headers,
      total_rows: rows.length,
      preview_rows: rows.slice(0, 20),
      all_rows: rows,
      suggested_mapping: detectCouponMapping(headers),
    });
  });

  app.post('/api/admin/gutscheine/csv/commit', requirePart2, (req, res) => {
    const parsed = cpnCsvImportCommitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: formatZodError(parsed.error) });
      return;
    }
    const db = loadDb();
    const { file_name, conflict_mode, mapping, rows } = parsed.data;
    const now = new Date().toISOString();
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const errors: ImportErrorRow[] = [];

    const getVal = (row: Record<string, string>, field: string) => {
      const col = mapping[field];
      return col ? String(row[col] ?? '').trim() : '';
    };

    rows.forEach((row, index) => {
      const rowNum = index + 2;
      const brandRaw = getVal(row, 'brand_slug');
      const title = getVal(row, 'title');
      const rawUrl = getVal(row, 'affiliate_url');
      if (!brandRaw || !title) {
        errors.push({ row: rowNum, reason: 'Merk of titel ontbreekt', raw_preview: JSON.stringify(row).slice(0, 120) });
        return;
      }
      if (rawUrl && !isSafeHttpUrl(rawUrl)) {
        errors.push({ row: rowNum, reason: 'Onveilige affiliate URL', raw_preview: rawUrl.slice(0, 120) });
        return;
      }
      const brandSlug = slugifyNl(brandRaw);
      let brand = db.cpn_brands.find(
        (b) => b.slug === brandSlug || b.name.toLowerCase() === brandRaw.toLowerCase(),
      );
      if (!brand) {
        brand = {
          id: newId('cb'),
          name: brandRaw,
          slug: ensureUniqueSlug(new Set(db.cpn_brands.map((b) => b.slug)), brandSlug, 'brand'),
          logo_url: null,
          website_url: rawUrl || 'https://example.com',
          affiliate_url: rawUrl || 'https://example.com',
          description: '',
          meta_title: `${brandRaw} Gutscheine`,
          meta_description: '',
          is_featured: false,
          is_active: true,
          created_at: now,
          updated_at: now,
        };
        db.cpn_brands.push(brand);
      }

      const catRaw = getVal(row, 'category_slug');
      const catSlug = slugifyNl(catRaw);
      const matchedCat = catSlug
        ? db.cpn_categories.find((c) => c.slug === catSlug || c.name.toLowerCase() === catRaw.toLowerCase())
        : undefined;

      const code = getVal(row, 'code') || null;
      const dealTypeRaw = getVal(row, 'deal_type').toLowerCase();
      const dealType: 'code' | 'deal' = dealTypeRaw === 'deal' || (!code && dealTypeRaw !== 'code') ? 'deal' : 'code';
      const badge = getVal(row, 'discount_badge') || (dealType === 'code' ? 'CODE' : 'DEAL');
      const minSpend = parseEuroNumber(getVal(row, 'min_spend_eur'));
      const expiresAt = getVal(row, 'expires_at') || null;

      const existing = db.cpn_deals.find(
        (d) =>
          d.brand_id === brand.id &&
          ((code && d.code === code) || d.title.toLowerCase() === title.toLowerCase()),
      );
      if (existing) {
        if (conflict_mode === 'skip') {
          skipped += 1;
          return;
        }
        updated += 1;
        existing.title = title;
        existing.description = getVal(row, 'description') || existing.description;
        existing.code = dealType === 'code' ? code : null;
        existing.deal_type = dealType;
        existing.discount_badge = badge;
        existing.min_spend_eur = minSpend;
        existing.affiliate_url = rawUrl || brand.affiliate_url;
        existing.expires_at = expiresAt;
        existing.verified_at = now;
        existing.updated_at = now;
        if (matchedCat && !existing.category_ids.includes(matchedCat.id)) {
          existing.category_ids.push(matchedCat.id);
        }
      } else {
        inserted += 1;
        db.cpn_deals.unshift({
          id: newId('deal'),
          brand_id: brand.id,
          category_ids: matchedCat ? [matchedCat.id] : [],
          deal_type: dealType,
          title,
          description: getVal(row, 'description'),
          code: dealType === 'code' ? code : null,
          discount_badge: badge,
          min_spend_eur: minSpend,
          affiliate_url: rawUrl || brand.affiliate_url,
          verified_at: now,
          expires_at: expiresAt,
          is_exclusive: parseBool(getVal(row, 'is_exclusive')),
          is_featured: parseBool(getVal(row, 'is_featured')),
          is_active: true,
          priority: 20,
          click_count: 0,
          success_rate: 98,
          terms: [],
          created_at: now,
          updated_at: now,
        });
      }
    });

    const job = {
      id: newId('cjob'),
      file_name,
      total_rows: rows.length,
      inserted_count: inserted,
      updated_count: updated,
      skipped_count: skipped,
      error_count: errors.length,
      errors: errors.slice(0, 500),
      status: 'completed' as const,
      created_at: now,
    };
    db.cpn_import_jobs.unshift(job);
    saveDb(db);
    res.status(201).json({ job });
  });

  // ==========================================
  // MODULE-SCOPED HTTP 308 SEO REDIRECTS
  // ==========================================
  app.use((req, res, next) => {
    if (
      req.method !== 'GET' ||
      req.path.startsWith('/api/') ||
      req.path.startsWith('/admin') ||
      req.path.startsWith('/src/') ||
      req.path.startsWith('/assets/') ||
      req.path.startsWith('/uploads/') ||
      req.path === '/sitemap-comparison.xml' ||
      req.path === '/kortingscode/sitemap.xml' ||
      req.path === '/gutscheine/sitemap.xml'
    ) {
      next();
      return;
    }
    // Allow all XML sitemap endpoints and robots.txt straight through
    if (req.path === '/robots.txt' || /^\/sitemap[a-z0-9-]*\.xml$/i.test(req.path)) {
      next();
      return;
    }

    // Permanent 308 SEO redirects: English URLs -> 100% Dutch flat URLs
    const dutchParentRedirectMap: Record<string, string> = {
      indoor: 'binnen',
      outdoor: 'buiten',
      'dining-kitchen': 'keuken-eten',
    };
    const nestedCatMatch = req.path.match(/^\/(?:category|categorie)\/[^/]+\/([a-z0-9-]+)\/?$/i);
    if (nestedCatMatch) {
      const targetSlug = dutchParentRedirectMap[nestedCatMatch[1].toLowerCase()] || nestedCatMatch[1];
      res.redirect(308, `/categorie/${targetSlug}`);
      return;
    }
    const englishCatMatch = req.path.match(/^\/category\/([a-z0-9-]+)\/?$/i);
    if (englishCatMatch) {
      const targetSlug = dutchParentRedirectMap[englishCatMatch[1].toLowerCase()] || englishCatMatch[1];
      res.redirect(308, `/categorie/${targetSlug}`);
      return;
    }
    const dutchOldParentMatch = req.path.match(/^\/categorie\/(indoor|outdoor|dining-kitchen)\/?$/i);
    if (dutchOldParentMatch) {
      res.redirect(308, `/categorie/${dutchParentRedirectMap[dutchOldParentMatch[1].toLowerCase()]}`);
      return;
    }
    const legacyProdMatch = req.path.match(/^\/products?\/([a-z0-9-]+)\/?$/i);
    if (legacyProdMatch) {
      res.redirect(308, `/producten/${legacyProdMatch[1]}`);
      return;
    }
    if (/^\/kortingscode\/deals\/?$/i.test(req.path) || /^\/gutscheine\/deals\/?$/i.test(req.path)) {
      res.redirect(308, '/kortingscode/aanbiedingen');
      return;
    }

    const db = loadDb();
    const isCouponPath =
      req.path === '/kortingscode' ||
      req.path.startsWith('/kortingscode/') ||
      req.path === '/gutscheine' ||
      req.path.startsWith('/gutscheine/');
    const targetModule: RedirectModule = isCouponPath ? 'coupons' : 'comparison';
    const match = db.slug_redirects.find(
      (item) => item.module === targetModule && item.old_path === req.path,
    );
    if (match) {
      res.redirect(308, match.new_path);
      return;
    }
    next();
  });

  // Protected Firebase Firestore snapshot export & restore endpoints
  // Excludes admin_users password hashes and internal click logs for security.
  app.get('/api/admin/firebase/export', requireSuperAdmin, (_req, res) => {
    const db = loadDb();
    res.json({
      slug_redirects: db.slug_redirects,
      cmp_categories: db.cmp_categories,
      cmp_merchants: db.cmp_merchants,
      cmp_products: db.cmp_products,
      cmp_product_offers: db.cmp_product_offers,
      cmp_cms_pages: db.cmp_cms_pages,
      cmp_blog_posts: db.cmp_blog_posts,
      cpn_brands: db.cpn_brands,
      cpn_categories: db.cpn_categories,
      cpn_deals: db.cpn_deals,
      cpn_sponsored_offers: db.cpn_sponsored_offers,
      cpn_blog_posts: db.cpn_blog_posts,
      cpn_pages: db.cpn_pages,
      cpn_newsletter_subscribers: db.cpn_newsletter_subscribers,
    });
  });

  app.post('/api/admin/firebase/import', requireSuperAdmin, (req, res) => {
    const payload = req.body as Record<string, unknown>;
    if (!payload || typeof payload !== 'object') {
      res.status(400).json({ error: 'Ongeldige Firebase snapshot.' });
      return;
    }
    const db = loadDb();
    const listKeys = [
      'slug_redirects',
      'cmp_categories',
      'cmp_merchants',
      'cmp_products',
      'cmp_product_offers',
      'cmp_cms_pages',
      'cmp_blog_posts',
      'cpn_brands',
      'cpn_categories',
      'cpn_deals',
      'cpn_sponsored_offers',
      'cpn_blog_posts',
      'cpn_pages',
      'cpn_newsletter_subscribers',
    ] as const;

    let restoredCollections = 0;
    for (const key of listKeys) {
      const incomingRows = payload[key];
      if (Array.isArray(incomingRows) && incomingRows.length > 0) {
        (db[key] as unknown[]) = incomingRows;
        restoredCollections += 1;
      }
    }
    saveDb(db);
    res.json({
      ok: true,
      restoredCollections,
      message: `${restoredCollections} collecties hersteld vanuit Firebase Firestore.`,
    });
  });

  // Health check endpoint for Hostinger / PM2 / uptime monitoring
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: 'firebase_firestore',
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
    app.use('/assets', express.static(path.resolve(distDir, 'assets'), { maxAge: '1y', immutable: true }));
    app.use('/src/assets', express.static(path.resolve(distDir, 'src/assets'), { maxAge: '30d' }));
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Dealyx.nl server actief (${isProduction ? 'productie' : 'ontwikkeling'}) op poort ${PORT}`,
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
