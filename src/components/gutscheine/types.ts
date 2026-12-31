export interface GutscheinBrand {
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
  active_deal_count?: number;
}

export interface GutscheinCategory {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  description: string;
  meta_title: string;
  meta_description: string;
  sort_order: number;
  is_active: boolean;
  active_deal_count?: number;
}

export interface GutscheinDeal {
  id: string;
  brand_id: string;
  brand_name: string;
  brand_slug: string;
  brand_logo_url: string | null;
  category_ids: string[];
  categories: { id: string; name: string; slug: string }[];
  deal_type: 'code' | 'deal';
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
  is_expired?: boolean;
  priority: number;
  click_count: number;
  success_rate: number;
  terms: string[];
}

export interface GutscheinPage {
  id: string;
  title: string;
  slug: string;
  content_mdx_or_html: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
}

export interface GutscheinSponsoredOffer {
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

export interface GutscheinBlogPost {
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

