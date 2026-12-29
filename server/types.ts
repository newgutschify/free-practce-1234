export type AffiliateNetwork = 'awin' | 'tradetracker' | 'daisycon' | 'manual' | 'other';
export type AvailabilityStatus = 'in_stock' | 'limited' | 'out_of_stock' | 'preorder';
export type ProductStatus = 'draft' | 'published' | 'archived';
export type BlogStatus = 'draft' | 'published';
export type RedirectEntityType = 'category' | 'product' | 'page' | 'blog';

export interface AdminUserRecord {
  id: string;
  username: string;
  password_hash: string;
  role: 'super_admin' | 'admin' | 'editor';
  created_at: string;
  updated_at: string;
}

export interface CategoryRecord {
  id: string;
  name_nl: string;
  slug: string;
  parent_id: string | null;
  description_nl: string;
  icon_name: string;
  meta_title: string;
  meta_description: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface MerchantRecord {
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

export interface ProductRecord {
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

export interface ProductOfferRecord {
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

export interface PriceHistoryRecord {
  id: string;
  product_id: string;
  merchant_id: string;
  price_eur: number;
  recorded_at: string;
}

export interface CouponRecord {
  id: string;
  merchant_id: string;
  title_nl: string;
  description_nl: string;
  code: string | null;
  discount_label: string;
  min_spend_eur: number | null;
  affiliate_url: string;
  category_id: string | null;
  verified_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  used_count: number;
  success_rate: number;
  terms: string[];
  created_at: string;
}

export interface ImportErrorRow {
  row: number;
  reason: string;
  raw_preview: string;
}

export interface ImportJobRecord {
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

export interface CmsPageRecord {
  id: string;
  title_nl: string;
  slug: string;
  content_mdx_or_html: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
  updated_at: string;
}

export interface BlogPostRecord {
  id: string;
  title_nl: string;
  slug: string;
  excerpt_nl: string;
  content_mdx_or_html: string;
  cover_image_url: string | null;
  category_id: string | null;
  product_ids: string[];
  meta_title: string;
  meta_description: string;
  status: BlogStatus;
  published_at: string | null;
  updated_at: string;
}

export interface SlugRedirectRecord {
  id: string;
  entity_type: RedirectEntityType;
  old_slug: string;
  new_slug: string;
  created_at: string;
}

export interface AffiliateClickRecord {
  id: string;
  offer_id: string;
  merchant_id: string;
  referrer: string;
  clicked_at: string;
}

export interface DatabaseSchema {
  admin_users: AdminUserRecord[];
  categories: CategoryRecord[];
  merchants: MerchantRecord[];
  products: ProductRecord[];
  product_offers: ProductOfferRecord[];
  price_history: PriceHistoryRecord[];
  coupons: CouponRecord[];
  import_jobs: ImportJobRecord[];
  cms_pages: CmsPageRecord[];
  blog_posts: BlogPostRecord[];
  slug_redirects: SlugRedirectRecord[];
  affiliate_clicks: AffiliateClickRecord[];
}
