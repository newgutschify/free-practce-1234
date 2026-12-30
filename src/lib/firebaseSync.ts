import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export interface FirebaseSnapshot {
  slug_redirects: Array<{
    id: string;
    module: 'comparison' | 'coupons';
    old_path: string;
    new_path: string;
    created_at: string;
  }>;
  // Part 1: Price Comparison (cmp_*)
  cmp_categories: Record<string, unknown>[];
  cmp_merchants: Record<string, unknown>[];
  cmp_products: Record<string, unknown>[];
  cmp_product_offers: Record<string, unknown>[];
  cmp_cms_pages: Record<string, unknown>[];
  cmp_blog_posts: Record<string, unknown>[];
  // Part 2: Dealyx Coupons (cpn_*)
  cpn_brands: Record<string, unknown>[];
  cpn_categories: Record<string, unknown>[];
  cpn_deals: Record<string, unknown>[];
  cpn_sponsored_offers: Record<string, unknown>[];
  cpn_blog_posts: Record<string, unknown>[];
  cpn_pages: Record<string, unknown>[];
  cpn_newsletter_subscribers: Array<{
    id: string;
    email: string;
    consent_accepted: boolean;
    subscribed_at: string;
  }>;
}

export interface FirestoreSyncMeta {
  lastSyncAt: string;
  syncedByEmail?: string;
  totalDocs: number;
  part1Count: number;
  part2Count: number;
}

export interface FirestoreOverview {
  counts: {
    cmp_categories: number;
    cmp_merchants: number;
    cmp_products: number;
    cmp_product_offers: number;
    cpn_brands: number;
    cpn_categories: number;
    cpn_deals: number;
    cpn_sponsored_offers: number;
    cpn_blog_posts: number;
    cpn_pages: number;
  };
  part1Total: number;
  part2Total: number;
  syncMeta: FirestoreSyncMeta | null;
}

const SLUG_REGEX = /^[a-z0-9-]+$/;

function sanitizeDocId(rawId: unknown, fallbackPrefix: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function sanitizeSlug(rawSlug: unknown, fallback: string): string {
  const cleaned = String(rawSlug || fallback)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200);
  return SLUG_REGEX.test(cleaned) ? cleaned : fallback;
}

function str(val: unknown, maxLen: number, fallback = ''): string {
  const s = val == null ? fallback : String(val);
  return s.slice(0, maxLen);
}

function optStr(val: unknown, maxLen: number): string | null {
  if (val == null || val === '') return null;
  return String(val).slice(0, maxLen);
}

function num(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function optNum(val: unknown): number | null {
  if (val == null || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function strList(val: unknown, maxItems: number, maxItemLen = 500): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string' && item.length > 0)
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxItemLen));
}

function normalizeCollectionDocs(collectionName: string, rows: Record<string, unknown>[]) {
  return rows.map((row, idx) => {
    const id = sanitizeDocId(row.id, `${collectionName}-${idx}`);
    let data: Record<string, unknown>;

    switch (collectionName) {
      case 'slug_redirects':
        data = {
          module: row.module === 'coupons' ? 'coupons' : 'comparison',
          old_path: str(row.old_path, 300, '/'),
          new_path: str(row.new_path, 300, '/'),
          created_at: str(row.created_at, 64, new Date().toISOString()),
        };
        break;
      case 'cmp_categories':
        data = {
          name_nl: str(row.name_nl, 140, 'Categorie'),
          slug: sanitizeSlug(row.slug, `cat-${idx}`),
          parent_id: optStr(row.parent_id, 128),
          description_nl: str(row.description_nl, 2000),
          icon_name: str(row.icon_name, 64, 'Folder'),
          meta_title: str(row.meta_title, 200),
          meta_description: str(row.meta_description, 400),
          sort_order: num(row.sort_order, idx),
          is_active: Boolean(row.is_active ?? true),
          created_at: str(row.created_at, 64, new Date().toISOString()),
        };
        break;
      case 'cmp_merchants': {
        const allowedNetworks = ['awin', 'tradetracker', 'daisycon', 'manual', 'other'];
        const net = allowedNetworks.includes(String(row.affiliate_network))
          ? String(row.affiliate_network)
          : 'manual';
        data = {
          name: str(row.name, 140, 'Winkel'),
          slug: sanitizeSlug(row.slug, `merchant-${idx}`),
          logo_url: optStr(row.logo_url, 1000),
          affiliate_network: net,
          default_tracking_params: str(row.default_tracking_params, 500),
          is_trusted_nl: Boolean(row.is_trusted_nl ?? true),
          rating: num(row.rating, 4.5),
          created_at: str(row.created_at, 64, new Date().toISOString()),
        };
        break;
      }
      case 'cmp_products': {
        const allowedStatus = ['draft', 'published', 'archived'];
        const status = allowedStatus.includes(String(row.status)) ? String(row.status) : 'published';
        data = {
          title_nl: str(row.title_nl, 260, 'Product'),
          slug: sanitizeSlug(row.slug, `prod-${idx}`),
          brand: str(row.brand, 120),
          sku: optStr(row.sku, 120),
          ean_gtin: optStr(row.ean_gtin, 64),
          description_nl: str(row.description_nl, 10000),
          image_url: str(row.image_url, 1500),
          gallery_urls: strList(row.gallery_urls, 20, 1000),
          specs: strList(row.specs, 50, 300),
          primary_category_id: str(row.primary_category_id, 128, 'cat-default'),
          category_ids: strList(row.category_ids, 20, 128),
          lowest_price_eur: num(row.lowest_price_eur, 0),
          original_price_eur: num(row.original_price_eur, 0),
          rating_avg: num(row.rating_avg, 4.5),
          review_count: num(row.review_count, 0),
          is_featured: Boolean(row.is_featured ?? false),
          status,
          created_at: str(row.created_at, 64, new Date().toISOString()),
          updated_at: str(row.updated_at, 64, new Date().toISOString()),
        };
        break;
      }
      case 'cmp_product_offers': {
        const allowedAvail = ['in_stock', 'limited', 'out_of_stock', 'preorder'];
        const avail = allowedAvail.includes(String(row.availability_status))
          ? String(row.availability_status)
          : 'in_stock';
        data = {
          product_id: str(row.product_id, 128, 'prod'),
          merchant_id: str(row.merchant_id, 128, 'merchant'),
          external_product_id: optStr(row.external_product_id, 160),
          price_eur: Math.max(0, num(row.price_eur, 0)),
          old_price_eur: optNum(row.old_price_eur),
          shipping_cost_eur: Math.max(0, num(row.shipping_cost_eur, 0)),
          availability_status: avail,
          delivery_text: str(row.delivery_text, 200, '1-2 werkdagen'),
          affiliate_url: str(row.affiliate_url, 2000, 'https://example.nl'),
          last_synced_at: str(row.last_synced_at, 64, new Date().toISOString()),
        };
        break;
      }
      case 'cmp_cms_pages':
        data = {
          title_nl: str(row.title_nl, 200, 'Pagina'),
          slug: sanitizeSlug(row.slug, `page-${idx}`),
          content_mdx_or_html: str(row.content_mdx_or_html, 50000),
          meta_title: str(row.meta_title, 200),
          meta_description: str(row.meta_description, 400),
          is_published: Boolean(row.is_published ?? true),
          updated_at: str(row.updated_at, 64, new Date().toISOString()),
        };
        break;
      case 'cmp_blog_posts':
        data = {
          title_nl: str(row.title_nl, 240, 'Artikel'),
          slug: sanitizeSlug(row.slug, `blog-${idx}`),
          excerpt_nl: str(row.excerpt_nl, 1000),
          content_mdx_or_html: str(row.content_mdx_or_html, 60000),
          cover_image_url: optStr(row.cover_image_url, 1500),
          category_id: optStr(row.category_id, 128),
          product_ids: strList(row.product_ids, 30, 128),
          meta_title: str(row.meta_title, 200),
          meta_description: str(row.meta_description, 400),
          status: row.status === 'draft' ? 'draft' : 'published',
          published_at: optStr(row.published_at, 64),
          updated_at: str(row.updated_at, 64, new Date().toISOString()),
        };
        break;
      case 'cpn_brands':
        data = {
          name: str(row.name, 160, 'Merk'),
          slug: sanitizeSlug(row.slug, `brand-${idx}`),
          logo_url: optStr(row.logo_url, 1500),
          website_url: str(row.website_url, 1500, 'https://example.nl'),
          affiliate_url: str(row.affiliate_url, 2000, 'https://example.nl'),
          description: str(row.description, 10000),
          meta_title: str(row.meta_title, 200),
          meta_description: str(row.meta_description, 400),
          is_featured: Boolean(row.is_featured ?? false),
          is_active: Boolean(row.is_active ?? true),
          created_at: str(row.created_at, 64, new Date().toISOString()),
          updated_at: str(row.updated_at, 64, new Date().toISOString()),
        };
        break;
      case 'cpn_categories':
        data = {
          name: str(row.name, 140, 'Categorie'),
          slug: sanitizeSlug(row.slug, `cpncat-${idx}`),
          parent_id: optStr(row.parent_id, 128),
          description: str(row.description, 2000),
          meta_title: str(row.meta_title, 200),
          meta_description: str(row.meta_description, 400),
          sort_order: num(row.sort_order, idx),
          is_active: Boolean(row.is_active ?? true),
          created_at: str(row.created_at, 64, new Date().toISOString()),
        };
        break;
      case 'cpn_deals':
        data = {
          brand_id: str(row.brand_id, 128, 'brand'),
          category_ids: strList(row.category_ids, 20, 128),
          deal_type: row.deal_type === 'deal' ? 'deal' : 'code',
          title: str(row.title, 260, 'Aanbieding'),
          description: str(row.description, 3000),
          code: optStr(row.code, 80),
          discount_badge: str(row.discount_badge, 80, 'Deal'),
          min_spend_eur: optNum(row.min_spend_eur),
          affiliate_url: str(row.affiliate_url, 2000, 'https://example.nl'),
          verified_at: optStr(row.verified_at, 64),
          expires_at: optStr(row.expires_at, 64),
          is_exclusive: Boolean(row.is_exclusive ?? false),
          is_featured: Boolean(row.is_featured ?? false),
          is_active: Boolean(row.is_active ?? true),
          priority: num(row.priority, 10),
          click_count: num(row.click_count, 0),
          success_rate: Math.min(100, Math.max(0, num(row.success_rate, 98))),
          terms: strList(row.terms, 20, 400),
          created_at: str(row.created_at, 64, new Date().toISOString()),
          updated_at: str(row.updated_at, 64, new Date().toISOString()),
        };
        break;
      case 'cpn_sponsored_offers': {
        const allowedBadges = ['Gesponsord', 'HOT DEAL', 'GESPONSERT', 'HOT OFFER'];
        const badge = allowedBadges.includes(String(row.badge)) ? String(row.badge) : 'Gesponsord';
        data = {
          badge,
          title: str(row.title, 240, 'Banner'),
          subtitle: str(row.subtitle, 500),
          shop_name: str(row.shop_name, 120, 'Dealyx'),
          shop_slug: str(row.shop_slug, 120),
          discount_text: str(row.discount_text, 80, 'Deal'),
          image_url: str(row.image_url, 1500),
          affiliate_url: str(row.affiliate_url, 2000, 'https://example.nl'),
          placement: row.placement === 'highlight' ? 'highlight' : 'hero',
          is_sponsored: Boolean(row.is_sponsored ?? true),
          sort_order: num(row.sort_order, idx),
          is_active: Boolean(row.is_active ?? true),
        };
        break;
      }
      case 'cpn_blog_posts':
        data = {
          title: str(row.title, 240, 'Bespaartip'),
          slug: sanitizeSlug(row.slug, `cpnblog-${idx}`),
          category_label: str(row.category_label, 80, 'BESPAARTIPS'),
          excerpt: str(row.excerpt, 1000),
          content_mdx_or_html: str(row.content_mdx_or_html, 60000),
          cover_image_url: str(row.cover_image_url, 1500),
          published_at: str(row.published_at, 64, new Date().toISOString().slice(0, 10)),
          meta_title: str(row.meta_title, 200),
          meta_description: str(row.meta_description, 400),
          is_published: Boolean(row.is_published ?? true),
        };
        break;
      case 'cpn_pages':
        data = {
          title: str(row.title, 200, 'Pagina'),
          slug: sanitizeSlug(row.slug, `cpnpage-${idx}`),
          content_mdx_or_html: str(row.content_mdx_or_html, 50000),
          meta_title: str(row.meta_title, 200),
          meta_description: str(row.meta_description, 400),
          is_published: Boolean(row.is_published ?? true),
          updated_at: str(row.updated_at, 64, new Date().toISOString()),
        };
        break;
      default:
        data = {
          email: str(row.email, 200),
          consent_accepted: Boolean(row.consent_accepted ?? true),
          subscribed_at: str(row.subscribed_at, 64, new Date().toISOString()),
        };
        break;
    }

    return { id, data };
  });
}

async function writeInBatches(
  collectionName: string,
  items: Array<{ id: string; data: Record<string, unknown> }>,
): Promise<number> {
  const CHUNK_SIZE = 350;
  let written = 0;
  for (let i = 0; i < items.length; i += CHUNK_SIZE) {
    const chunk = items.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const item of chunk) {
      batch.set(doc(db, collectionName, item.id), item.data);
    }
    try {
      await batch.commit();
      written += chunk.length;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, collectionName);
    }
  }
  return written;
}

export async function pushFullSnapshotToFirestore(
  snapshot: FirebaseSnapshot,
  syncedByEmail?: string | null,
): Promise<FirestoreSyncMeta> {
  const part1Collections: Array<[keyof FirebaseSnapshot, string]> = [
    ['cmp_categories', 'cmp_categories'],
    ['cmp_merchants', 'cmp_merchants'],
    ['cmp_products', 'cmp_products'],
    ['cmp_product_offers', 'cmp_product_offers'],
    ['cmp_cms_pages', 'cmp_cms_pages'],
    ['cmp_blog_posts', 'cmp_blog_posts'],
  ];
  const part2Collections: Array<[keyof FirebaseSnapshot, string]> = [
    ['cpn_brands', 'cpn_brands'],
    ['cpn_categories', 'cpn_categories'],
    ['cpn_deals', 'cpn_deals'],
    ['cpn_sponsored_offers', 'cpn_sponsored_offers'],
    ['cpn_blog_posts', 'cpn_blog_posts'],
    ['cpn_pages', 'cpn_pages'],
    ['cpn_newsletter_subscribers', 'cpn_newsletter_subscribers'],
  ];

  let part1Count = 0;
  for (const [key, colName] of part1Collections) {
    const rows = snapshot[key] as Record<string, unknown>[];
    if (Array.isArray(rows) && rows.length > 0) {
      part1Count += await writeInBatches(colName, normalizeCollectionDocs(colName, rows));
    }
  }

  let part2Count = 0;
  for (const [key, colName] of part2Collections) {
    const rows = snapshot[key] as Record<string, unknown>[];
    if (Array.isArray(rows) && rows.length > 0) {
      const validRows =
        key === 'cpn_newsletter_subscribers'
          ? rows.filter((r) => Boolean(r.consent_accepted) && typeof r.email === 'string' && r.email.includes('@'))
          : rows;
      if (validRows.length > 0) {
        part2Count += await writeInBatches(colName, normalizeCollectionDocs(colName, validRows));
      }
    }
  }

  if (Array.isArray(snapshot.slug_redirects) && snapshot.slug_redirects.length > 0) {
    await writeInBatches(
      'slug_redirects',
      normalizeCollectionDocs('slug_redirects', snapshot.slug_redirects as unknown as Record<string, unknown>[]),
    );
  }

  const meta: FirestoreSyncMeta = {
    lastSyncAt: new Date().toISOString(),
    syncedByEmail: syncedByEmail ? syncedByEmail.slice(0, 200) : undefined,
    totalDocs: part1Count + part2Count,
    part1Count,
    part2Count,
  };

  try {
    await setDoc(doc(db, 'sync_meta', 'latest'), meta);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'sync_meta/latest');
  }

  return meta;
}

async function readCollection(collectionName: string, maxDocs = 500): Promise<Record<string, unknown>[]> {
  try {
    const snap = await getDocs(query(collection(db, collectionName), limit(maxDocs)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, collectionName);
  }
}

export async function pullFullSnapshotFromFirestore(): Promise<FirebaseSnapshot> {
  const [
    slug_redirects,
    cmp_categories,
    cmp_merchants,
    cmp_products,
    cmp_product_offers,
    cmp_cms_pages,
    cmp_blog_posts,
    cpn_brands,
    cpn_categories,
    cpn_deals,
    cpn_sponsored_offers,
    cpn_blog_posts,
    cpn_pages,
    cpn_newsletter_subscribers,
  ] = await Promise.all([
    readCollection('slug_redirects', 500),
    readCollection('cmp_categories', 200),
    readCollection('cmp_merchants', 200),
    readCollection('cmp_products', 500),
    readCollection('cmp_product_offers', 500),
    readCollection('cmp_cms_pages', 100),
    readCollection('cmp_blog_posts', 200),
    readCollection('cpn_brands', 300),
    readCollection('cpn_categories', 200),
    readCollection('cpn_deals', 500),
    readCollection('cpn_sponsored_offers', 100),
    readCollection('cpn_blog_posts', 200),
    readCollection('cpn_pages', 100),
    readCollection('cpn_newsletter_subscribers', 500),
  ]);

  return {
    slug_redirects: slug_redirects as FirebaseSnapshot['slug_redirects'],
    cmp_categories,
    cmp_merchants,
    cmp_products,
    cmp_product_offers,
    cmp_cms_pages,
    cmp_blog_posts,
    cpn_brands,
    cpn_categories,
    cpn_deals,
    cpn_sponsored_offers,
    cpn_blog_posts,
    cpn_pages,
    cpn_newsletter_subscribers: cpn_newsletter_subscribers as FirebaseSnapshot['cpn_newsletter_subscribers'],
  };
}

async function safeCount(colName: string): Promise<number> {
  try {
    const snap = await getCountFromServer(collection(db, colName));
    return snap.data().count;
  } catch {
    return 0;
  }
}

export async function getFirestoreOverview(isSignedInAdmin: boolean): Promise<FirestoreOverview> {
  const [
    cmp_categories,
    cmp_merchants,
    cmp_products,
    cmp_product_offers,
    cpn_brands,
    cpn_categories,
    cpn_deals,
    cpn_sponsored_offers,
    cpn_blog_posts,
    cpn_pages,
  ] = await Promise.all([
    safeCount('cmp_categories'),
    safeCount('cmp_merchants'),
    safeCount('cmp_products'),
    safeCount('cmp_product_offers'),
    safeCount('cpn_brands'),
    safeCount('cpn_categories'),
    safeCount('cpn_deals'),
    safeCount('cpn_sponsored_offers'),
    safeCount('cpn_blog_posts'),
    safeCount('cpn_pages'),
  ]);

  let syncMeta: FirestoreSyncMeta | null = null;
  if (isSignedInAdmin) {
    try {
      const metaSnap = await getDoc(doc(db, 'sync_meta', 'latest'));
      if (metaSnap.exists()) {
        syncMeta = metaSnap.data() as FirestoreSyncMeta;
      }
    } catch {
      syncMeta = null;
    }
  }

  return {
    counts: {
      cmp_categories,
      cmp_merchants,
      cmp_products,
      cmp_product_offers,
      cpn_brands,
      cpn_categories,
      cpn_deals,
      cpn_sponsored_offers,
      cpn_blog_posts,
      cpn_pages,
    },
    part1Total: cmp_categories + cmp_merchants + cmp_products + cmp_product_offers,
    part2Total: cpn_brands + cpn_categories + cpn_deals + cpn_sponsored_offers + cpn_blog_posts + cpn_pages,
    syncMeta,
  };
}

export async function saveNewsletterSubscriberToFirestore(email: string, consentAccepted: boolean): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (!consentAccepted || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) return;
  const docId = sanitizeDocId(`sub-${normalized.replace(/[^a-z0-9]/g, '-')}`, 'sub');
  try {
    await setDoc(doc(db, 'cpn_newsletter_subscribers', docId), {
      email: normalized.slice(0, 200),
      consent_accepted: true,
      subscribed_at: new Date().toISOString(),
    });
  } catch (err) {
    // Non-fatal fallback log if offline; structured error logged via handleFirestoreError format
    console.warn('Firestore newsletter save warning:', err);
  }
}
