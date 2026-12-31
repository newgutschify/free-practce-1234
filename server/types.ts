export type AffiliateNetwork = 'awin' | 'tradetracker' | 'daisycon' | 'manual' | 'other';
export type AvailabilityStatus = 'in_stock' | 'limited' | 'out_of_stock' | 'preorder';
export type ProductStatus = 'draft' | 'published' | 'archived';
export type BlogStatus = 'draft' | 'published';
export type RedirectModule = 'comparison' | 'coupons';
export type CouponDealType = 'code' | 'deal';

// ==========================================
// SHARED INFRASTRUCTURE (ADMIN + REDIRECTS)
// ==========================================
export type AdminRole = 'super_admin' | 'part1_admin' | 'part2_admin';

export interface AdminUserRecord {
  id: string;
  username: string;
  display_name?: string;
  password_hash: string;
  role: AdminRole | 'admin' | 'editor';
  created_at: string;
  updated_at: string;
}

export interface SlugRedirectRecord {
  id: string;
  module: RedirectModule;
  old_path: string;
  new_path: string;
  created_at: string;
}

// ==========================================
// PART 1: PRICE COMPARISON (cmp_*)
// Strictly NO links or FKs to cpn_* tables
// ==========================================
export interface CategoryFaqItem {
  question: string;
  answer: string;
}

export interface CmpCategoryRecord {
  id: string;
  name_nl: string;
  slug: string;
  parent_id: string | null;
  description_nl: string;
  bottom_content_nl?: string;
  faqs?: CategoryFaqItem[];
  icon_name: string;
  meta_title: string;
  meta_description: string;
  canonical_url?: string;
  robots_index?: boolean;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface CmpMerchantRecord {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  affiliate_network: AffiliateNetwork;
  default_tracking_params: string;
  is_trusted_nl: boolean;
  rating: number;
  created_at: string;
}

export interface CmpProductRecord {
  id: string;
  title_nl: string;
  slug: string;
  brand: string;
  sku: string | null;
  ean_gtin: string | null;
  description_nl: string;
  image_url: string;
  gallery_urls: string[];
  specs: string[];
  primary_category_id: string;
  category_ids: string[];
  lowest_price_eur: number;
  original_price_eur: number;
  rating_avg: number;
  review_count: number;
  is_featured: boolean;
  status: ProductStatus;
  created_at: string;
  updated_at: string;
}

export interface CmpProductOfferRecord {
  id: string;
  product_id: string;
  merchant_id: string;
  external_product_id: string | null;
  price_eur: number;
  old_price_eur: number | null;
  shipping_cost_eur: number;
  availability_status: AvailabilityStatus;
  delivery_text: string;
  affiliate_url: string;
  last_synced_at: string;
}

export interface CmpPriceHistoryRecord {
  id: string;
  product_id: string;
  merchant_id: string;
  price_eur: number;
  recorded_at: string;
}

export interface ImportErrorRow {
  row: number;
  reason: string;
  raw_preview: string;
}

export interface CmpImportJobRecord {
  id: string;
  network_name: 'awin' | 'custom_csv';
  file_name: string;
  total_rows: number;
  inserted_count: number;
  updated_count: number;
  skipped_count: number;
  error_count: number;
  mapping_json: Record<string, string>;
  errors: ImportErrorRow[];
  status: 'completed' | 'failed';
  created_at: string;
}

export interface CmpCmsPageRecord {
  id: string;
  title_nl: string;
  slug: string;
  content_mdx_or_html: string;
  meta_title: string;
  meta_description: string;
  canonical_url?: string;
  is_published: boolean;
  updated_at: string;
}

export interface CmpBlogPostRecord {
  id: string;
  title_nl: string;
  slug: string;
  excerpt_nl: string;
  content_mdx_or_html: string;
  cover_image_url: string | null;
  category_id: string | null;
  category_label?: string;
  product_ids: string[];
  meta_title: string;
  meta_description: string;
  canonical_url?: string;
  status: BlogStatus;
  published_at: string | null;
  updated_at: string;
}

export interface CmpAffiliateClickRecord {
  id: string;
  offer_id: string;
  merchant_id: string;
  referrer: string;
  clicked_at: string;
}

// ==========================================
// PART 2: COUPONS / GUTSCHEINE (cpn_*)
// Strictly NO links or FKs to cmp_* tables
// ==========================================
export interface CpnBrandRecord {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  website_url: string;
  affiliate_url: string;
  description: string;
  meta_title: string;
  meta_description: string;
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CpnCategoryRecord {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  description: string;
  meta_title: string;
  meta_description: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface CpnDealRecord {
  id: string;
  brand_id: string;
  category_ids: string[];
  deal_type: CouponDealType;
  title: string;
  description: string;
  code: string | null;
  discount_badge: string;
  min_spend_eur: number | null;
  affiliate_url: string;
  verified_at: string | null;
  expires_at: string | null;
  is_exclusive: boolean;
  is_featured: boolean;
  is_active: boolean;
  priority: number;
  click_count: number;
  success_rate: number;
  terms: string[];
  created_at: string;
  updated_at: string;
}

export interface CpnPageRecord {
  id: string;
  title: string;
  slug: string;
  content_mdx_or_html: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
  updated_at: string;
}

export interface CpnSponsoredOfferRecord {
  id: string;
  badge: 'Gesponsord' | 'HOT DEAL' | 'GESPONSERT' | 'HOT OFFER';
  title: string;
  subtitle?: string;
  shop_name: string;
  shop_slug?: string;
  discount_text: string;
  image_url: string;
  affiliate_url: string;
  placement?: 'hero' | 'highlight';
  is_sponsored?: boolean;
  is_active: boolean;
}

export interface CpnBlogPostRecord {
  id: string;
  title: string;
  slug: string;
  category_label: string;
  excerpt: string;
  content_mdx_or_html: string;
  cover_image_url: string;
  published_at: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
}

export interface CpnNewsletterSubscriberRecord {
  id: string;
  email: string;
  consent_accepted: boolean;
  subscribed_at: string;
}

export interface CpnImportJobRecord {
  id: string;
  file_name: string;
  total_rows: number;
  inserted_count: number;
  updated_count: number;
  skipped_count: number;
  error_count: number;
  errors: ImportErrorRow[];
  status: 'completed' | 'failed';
  created_at: string;
}

export interface DualDatabaseSchema {
  // Shared
  admin_users: AdminUserRecord[];
  slug_redirects: SlugRedirectRecord[];

  // Module 1: Price Comparison (cmp_*)
  cmp_categories: CmpCategoryRecord[];
  cmp_merchants: CmpMerchantRecord[];
  cmp_products: CmpProductRecord[];
  cmp_product_offers: CmpProductOfferRecord[];
  cmp_price_history: CmpPriceHistoryRecord[];
  cmp_import_jobs: CmpImportJobRecord[];
  cmp_cms_pages: CmpCmsPageRecord[];
  cmp_blog_posts: CmpBlogPostRecord[];
  cmp_affiliate_clicks: CmpAffiliateClickRecord[];

  // Module 2: Dealyx Coupons / Gutscheine (cpn_*)
  cpn_brands: CpnBrandRecord[];
  cpn_categories: CpnCategoryRecord[];
  cpn_deals: CpnDealRecord[];
  cpn_pages: CpnPageRecord[];
  cpn_sponsored_offers: CpnSponsoredOfferRecord[];
  cpn_blog_posts: CpnBlogPostRecord[];
  cpn_newsletter_subscribers: CpnNewsletterSubscriberRecord[];
  cpn_import_jobs: CpnImportJobRecord[];
}
