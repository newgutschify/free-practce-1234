import { z } from 'zod';
import { isSafeHttpUrl } from './security.ts';

const safeUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((val) => isSafeHttpUrl(val), {
    message: 'Ongeldige URL (gebruik https:// of relatief pad).',
  });

const optionalSafeUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .nullable()
  .refine((val) => !val || isSafeHttpUrl(val), { message: 'Ongeldige URL.' });

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(180)
  .regex(/^[a-z0-9-]+$/, 'Slug mag alleen kleine letters, cijfers en streepjes bevatten.');

// ==========================================
// SHARED AUTH SCHEMAS
// ==========================================
export const loginSchema = z.object({
  username: z.string().trim().min(2).max(64),
  password: z.string().min(4).max(200),
});

export const bootstrapSchema = z.object({
  username: z.string().trim().min(2).max(64).regex(/^[a-zA-Z0-9._-]+$/),
  password: z.string().min(6, 'Wachtwoord moet minimaal 6 tekens zijn.').max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8, 'Nieuw wachtwoord moet minimaal 8 tekens zijn.').max(200),
});

export const adminRoleSchema = z.enum(['super_admin', 'part1_admin', 'part2_admin']);

export const adminUserCreateSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Gebruikersnaam moet minimaal 3 tekens zijn.')
    .max(64)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Gebruik alleen letters, cijfers, punten of streepjes.'),
  display_name: z.string().trim().max(100).optional().default(''),
  password: z.string().min(8, 'Wachtwoord moet minimaal 8 tekens zijn.').max(200),
  role: adminRoleSchema,
});

export const adminUserUpdateSchema = z.object({
  display_name: z.string().trim().max(100).optional(),
  role: adminRoleSchema,
  password: z
    .string()
    .max(200)
    .optional()
    .refine((val) => !val || val.length >= 8, {
      message: 'Nieuw wachtwoord moet minimaal 8 tekens zijn.',
    }),
});

export const categoryFaqSchema = z.object({
  question: z.string().trim().min(2, 'Vraag is verplicht.').max(260),
  answer: z.string().trim().min(2, 'Antwoord is verplicht.').max(2000),
});

// ==========================================
// PART 1: PRICE COMPARISON (cmp_*)
// ==========================================
export const cmpCategorySchema = z.object({
  name_nl: z.string().trim().min(2).max(120),
  slug: slugSchema.optional(),
  parent_id: z.string().trim().max(128).nullable().optional(),
  description_nl: z.string().trim().max(1000).default(''),
  bottom_content_nl: z.string().max(40_000).default(''),
  faqs: z.array(categoryFaqSchema).max(20).default([]),
  icon_name: z.string().trim().max(64).default('Folder'),
  meta_title: z.string().trim().max(160).default(''),
  meta_description: z.string().trim().max(320).default(''),
  canonical_url: optionalSafeUrlSchema.transform((v) => v ?? ''),
  robots_index: z.boolean().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.boolean().default(true),
});

export const cmpOfferInputSchema = z.object({
  id: z.string().trim().max(128).optional(),
  merchant_id: z.string().trim().min(1).max(128),
  external_product_id: z.string().trim().max(128).nullable().optional(),
  price_eur: z.coerce.number().min(0).max(1_000_000),
  old_price_eur: z.coerce.number().min(0).max(1_000_000).nullable().optional(),
  shipping_cost_eur: z.coerce.number().min(0).max(10_000).default(0),
  availability_status: z.enum(['in_stock', 'limited', 'out_of_stock', 'preorder']).default('in_stock'),
  delivery_text: z.string().trim().max(160).default('1–2 werkdagen'),
  affiliate_url: safeUrlSchema,
});

export const cmpProductSchema = z.object({
  title_nl: z.string().trim().min(2).max(240),
  slug: slugSchema.optional(),
  brand: z.string().trim().max(100).default(''),
  sku: z.string().trim().max(100).nullable().optional(),
  ean_gtin: z.string().trim().max(32).nullable().optional(),
  description_nl: z.string().trim().max(4000).default(''),
  image_url: optionalSafeUrlSchema.transform((v) => v ?? ''),
  gallery_urls: z.array(safeUrlSchema).max(10).default([]),
  specs: z.array(z.string().trim().max(200)).max(20).default([]),
  primary_category_id: z.string().trim().min(1).max(128),
  category_ids: z.array(z.string().trim().min(1).max(128)).max(10).default([]),
  original_price_eur: z.coerce.number().min(0).max(1_000_000).optional(),
  rating_avg: z.coerce.number().min(0).max(5).default(4.6),
  review_count: z.coerce.number().int().min(0).max(1_000_000).default(0),
  is_featured: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
  offers: z.array(cmpOfferInputSchema).max(50).optional(),
});

export const cmpMerchantSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: slugSchema.optional(),
  logo_url: optionalSafeUrlSchema,
  affiliate_network: z.enum(['awin', 'tradetracker', 'daisycon', 'manual', 'other']).default('manual'),
  default_tracking_params: z.string().trim().max(500).default(''),
  is_trusted_nl: z.boolean().default(true),
  rating: z.coerce.number().min(0).max(5).default(4.5),
});

export const cmpCmsPageSchema = z.object({
  title_nl: z.string().trim().min(2).max(200),
  slug: slugSchema.optional(),
  content_mdx_or_html: z.string().max(60_000).default(''),
  meta_title: z.string().trim().max(160).default(''),
  meta_description: z.string().trim().max(320).default(''),
  canonical_url: optionalSafeUrlSchema.transform((v) => v ?? ''),
  is_published: z.boolean().default(true),
});

export const cmpBlogPostSchema = z.object({
  title_nl: z.string().trim().min(2).max(240),
  slug: slugSchema.optional(),
  excerpt_nl: z.string().trim().max(600).default(''),
  content_mdx_or_html: z.string().max(60_000).default(''),
  cover_image_url: optionalSafeUrlSchema,
  category_id: z.string().trim().max(128).nullable().optional(),
  category_label: z.string().trim().max(80).optional().default(''),
  product_ids: z.array(z.string().trim().min(1).max(128)).max(24).default([]),
  meta_title: z.string().trim().max(160).default(''),
  meta_description: z.string().trim().max(320).default(''),
  canonical_url: optionalSafeUrlSchema.transform((v) => v ?? ''),
  status: z.enum(['draft', 'published']).default('draft'),
});

export const cmpCsvImportCommitSchema = z.object({
  network_name: z.enum(['awin', 'custom_csv']).default('awin'),
  file_name: z.string().trim().min(1).max(255),
  target_category_id: z.string().trim().min(1).max(128),
  conflict_mode: z.enum(['update', 'skip']).default('update'),
  mapping: z.record(z.string(), z.string()),
  rows: z.array(z.record(z.string(), z.string())).min(1).max(10_000),
});

// ==========================================
// PART 2: COUPONS / GUTSCHEINE (cpn_*)
// ==========================================
export const cpnBrandSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: slugSchema.optional(),
  logo_url: optionalSafeUrlSchema,
  website_url: safeUrlSchema,
  affiliate_url: safeUrlSchema,
  description: z.string().trim().max(1200).default(''),
  meta_title: z.string().trim().max(160).default(''),
  meta_description: z.string().trim().max(320).default(''),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

export const cpnCategorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema.optional(),
  parent_id: z.string().trim().max(128).nullable().optional(),
  description: z.string().trim().max(1000).default(''),
  meta_title: z.string().trim().max(160).default(''),
  meta_description: z.string().trim().max(320).default(''),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.boolean().default(true),
});

export const cpnDealSchema = z.object({
  brand_id: z.string().trim().min(1).max(128),
  category_ids: z.array(z.string().trim().min(1).max(128)).max(10).default([]),
  deal_type: z.enum(['code', 'deal']).default('code'),
  title: z.string().trim().min(2).max(240),
  description: z.string().trim().max(800).default(''),
  code: z.string().trim().max(64).nullable().optional(),
  discount_badge: z.string().trim().min(1).max(64),
  min_spend_eur: z.coerce.number().min(0).max(100_000).nullable().optional(),
  affiliate_url: safeUrlSchema,
  verified: z.boolean().optional(),
  expires_at: z.string().trim().max(64).nullable().optional(),
  is_exclusive: z.boolean().default(false),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  priority: z.coerce.number().int().min(0).max(9999).default(10),
  terms: z.array(z.string().trim().max(300)).max(10).default([]),
});

export const cpnPageSchema = z.object({
  title: z.string().trim().min(2).max(200),
  slug: slugSchema.optional(),
  content_mdx_or_html: z.string().max(60_000).default(''),
  meta_title: z.string().trim().max(160).default(''),
  meta_description: z.string().trim().max(320).default(''),
  is_published: z.boolean().default(true),
});

export const cpnCsvImportCommitSchema = z.object({
  file_name: z.string().trim().min(1).max(255),
  conflict_mode: z.enum(['update', 'skip']).default('update'),
  mapping: z.record(z.string(), z.string()),
  rows: z.array(z.record(z.string(), z.string())).min(1).max(5_000),
});

export const cpnNewsletterSchema = z.object({
  email: z.string().trim().email('Vul een geldig e-mailadres in.').max(200),
  consent: z.literal(true, {
    message: 'Ga akkoord met het privacybeleid om je in te schrijven.',
  }),
});

export const cpnBannerSchema = z.object({
  badge: z.enum(['Gesponsord', 'HOT DEAL', 'GESPONSERT', 'HOT OFFER']).default('Gesponsord'),
  title: z.string().trim().min(2, 'Titel is verplicht.').max(180),
  subtitle: z.string().trim().max(320).optional().default(''),
  shop_name: z.string().trim().min(1, 'Winkelnaam is verplicht.').max(100),
  shop_slug: z
    .string()
    .trim()
    .max(120)
    .optional()
    .default('')
    .refine((val) => !val || /^[a-z0-9-]+$/.test(val), {
      message: 'Winkelslug mag alleen kleine letters, cijfers en streepjes bevatten.',
    }),
  discount_text: z.string().trim().min(1, 'Kortingstekst is verplicht.').max(40),
  image_url: safeUrlSchema,
  affiliate_url: safeUrlSchema,
  placement: z.enum(['hero', 'highlight']).default('hero'),
  is_sponsored: z.boolean().default(true),
  is_active: z.boolean().default(true),
});

export const cpnBannerReorderSchema = z.object({
  orderedIds: z.array(z.string().trim().min(1).max(128)).min(1).max(100),
});

