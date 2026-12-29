export type StoreId =
  | 'bol'
  | 'coolblue'
  | 'praxis'
  | 'hornbach'
  | 'gamma'
  | 'karwei'
  | 'fonq'
  | 'leenbakker';

export type CategoryId =
  | 'all'
  | 'tuinmeubelen'
  | 'grasmaaiers'
  | 'barbecues'
  | 'wonen'
  | 'verlichting'
  | 'smarthome'
  | 'keuken'
  | 'klus';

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
