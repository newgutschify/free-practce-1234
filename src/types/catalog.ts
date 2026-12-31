export type StoreId =
  | 'bol'
  | 'coolblue'
  | 'praxis'
  | 'hornbach'
  | 'gamma'
  | 'karwei'
  | 'fonq'
  | 'leenbakker';

export type ParentCategorySlug = 'binnen' | 'buiten' | 'keuken-eten' | 'indoor' | 'outdoor' | 'dining-kitchen';

export type CategoryId = 'all' | ParentCategorySlug | (string & {});

export interface CategoryFaqItem {
  question: string;
  answer: string;
}

export interface ComparisonCategory {
  id: string;
  name_nl: string;
  slug: string;
  parent_id: string | null;
  description_nl: string;
  bottom_content_nl?: string;
  faqs?: CategoryFaqItem[];
  icon_name: string;
  meta_title?: string;
  meta_description?: string;
  canonical_url?: string;
  robots_index?: boolean;
  sort_order: number;
  is_active: boolean;
  product_count?: number;
}

export interface StoreOffer {
  storeId: StoreId;
  storeName: string;
  price: number;
  shippingCost: number;
  deliveryText: string;
  inStock: boolean;
  rating: number;
  url: string;
}

export interface Product {
  id: string;
  brand: string;
  title: string;
  shortDesc: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  primaryCategoryId?: string;
  categoryIds?: string[];
  image: string;
  rating: number;
  reviewCount: number;
  lowestPrice: number;
  originalPrice: number;
  averagePrice: number;
  savingsAmount: number;
  dropPercent: number;
  dropLabel: string;
  storeCount: number;
  featuredStoresText: string;
  offers: StoreOffer[];
  priceHistory: number[];
  specs: string[];
}

export interface Coupon {
  id: string;
  storeId: StoreId;
  storeName: string;
  title: string;
  description: string;
  discountBadge: string;
  verificationText: string;
  validUntil: string;
  code?: string;
  actionType: 'code' | 'deal';
  category: Exclude<CategoryId, 'all'>;
  minSpend?: string;
  usedCount: number;
  successRate: number;
  terms: string[];
}

export interface CategoryItem {
  id: Exclude<CategoryId, 'all'>;
  label: string;
  count: string;
  iconBg: string;
  iconColor: string;
}

export interface PartnerStore {
  id: StoreId;
  name: string;
  brandColor: string;
  offerCount: number;
  rating: number;
}
