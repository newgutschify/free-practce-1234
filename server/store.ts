import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hashPassword, slugifyNl } from './security.ts';
import type { DualDatabaseSchema, RedirectModule } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.resolve(DATA_DIR, 'htv-dual-v2-store.json');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function nowIso(): string {
  return new Date().toISOString();
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400_000).toISOString();
}

function createInitialSeed(): DualDatabaseSchema {
  const adminUsers = [];
  if (process.env.ADMIN_PASSWORD) {
    adminUsers.push({
      id: 'admin-root',
      username: process.env.ADMIN_USERNAME?.trim() || 'shahzaib',
      password_hash: hashPassword(process.env.ADMIN_PASSWORD),
      role: 'super_admin' as const,
      created_at: nowIso(),
      updated_at: nowIso(),
    });
  }

  return {
    admin_users: adminUsers,
    slug_redirects: [
      {
        id: 'redir-cmp-1',
        module: 'comparison',
        old_path: '/category/tuin-loungesets',
        new_path: '/category/tuinmeubelen-loungesets',
        created_at: daysAgoIso(14),
      },
      {
        id: 'redir-cpn-1',
        module: 'coupons',
        old_path: '/kortingscode/bol',
        new_path: '/kortingscode/bol-com',
        created_at: daysAgoIso(10),
      },
    ],

    // ==========================================
    // MODULE 1: PRICE COMPARISON (cmp_*)
    // ==========================================
    cmp_categories: [
      // 1. PARENT: INDOOR
      {
        id: 'cat-indoor',
        name_nl: 'Indoor',
        slug: 'indoor',
        parent_id: null,
        description_nl: 'Alles voor een stijlvol interieur: meubels, binnenverlichting, decoratie, opbergen en smart home.',
        icon_name: 'Sofa',
        meta_title: 'Indoor wonen & interieur vergelijken | Dealyx.nl',
        meta_description: 'Vergelijk prijzen voor binnenmeubels, verlichting, woondecoratie, kasten en smart home bij Nederlandse topwinkels.',
        sort_order: 1,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cat-indoor-meubels',
        name_nl: 'Meubels & Banken',
        slug: 'meubels-banken',
        parent_id: 'cat-indoor',
        description_nl: 'Banken, fauteuils, salontafels, tv-meubels en kasten voor de woonkamer.',
        icon_name: 'Armchair',
        meta_title: 'Meubels & Banken vergelijken | Dealyx.nl',
        meta_description: 'Vind de laagste prijs op banken, stoelen en woonkamermeubels.',
        sort_order: 1,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-indoor-verlichting',
        name_nl: 'Binnenverlichting',
        slug: 'binnenverlichting',
        parent_id: 'cat-indoor',
        description_nl: 'Hanglampen, vloerlampen, tafellampen en slimme LED-verlichting voor binnen.',
        icon_name: 'Lamp',
        meta_title: 'Binnenverlichting vergelijken | Dealyx.nl',
        meta_description: 'Vergelijk sfeerverlichting en slimme lampen bij betrouwbare webshops.',
        sort_order: 2,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-indoor-decoratie',
        name_nl: 'Woondecoratie & Vloerkleden',
        slug: 'woondecoratie-vloerkleden',
        parent_id: 'cat-indoor',
        description_nl: 'Vloerkleden, sierkussens, spiegels, wanddecoratie en plaids.',
        icon_name: 'Sparkles',
        meta_title: 'Woondecoratie & Vloerkleden | Dealyx.nl',
        meta_description: 'Bespaar op stijlvolle woonaccessoires en vloerkleden.',
        sort_order: 3,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-indoor-opbergen',
        name_nl: 'Opbergen & Kasten',
        slug: 'opbergen-kasten',
        parent_id: 'cat-indoor',
        description_nl: 'Kledingkasten, boekenkasten, dressoirs en slimme opbergsystemen.',
        icon_name: 'Box',
        meta_title: 'Opbergen & Kasten vergelijken | Dealyx.nl',
        meta_description: 'Vergelijk kasten en opbergoplossingen tegen de laagste totaalprijs.',
        sort_order: 4,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-indoor-smarthome',
        name_nl: 'Smart Home & Klimaat',
        slug: 'smart-home-klimaat',
        parent_id: 'cat-indoor',
        description_nl: 'Slimme thermostaten, luchtreinigers, sensoren en energiebesparing in huis.',
        icon_name: 'Cpu',
        meta_title: 'Smart Home & Klimaat | Dealyx.nl',
        meta_description: 'Vergelijk slimme thermostaten, Hue bridges en klimaatoplossingen.',
        sort_order: 5,
        is_active: true,
        created_at: daysAgoIso(55),
      },

      // 2. PARENT: OUTDOOR
      {
        id: 'cat-outdoor',
        name_nl: 'Outdoor',
        slug: 'outdoor',
        parent_id: null,
        description_nl: 'Complete tuin & buitenleven: tuinmeubelen, robotmaaiers, barbecues, gereedschap en overkappingen.',
        icon_name: 'Trees',
        meta_title: 'Outdoor & Tuin vergelijken | Dealyx.nl',
        meta_description: 'Vergelijk prijzen van tuinmeubelen, barbecues, grasmaaiers, buitenverlichting en tuingereedschap.',
        sort_order: 2,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cat-outdoor-tuinmeubelen',
        name_nl: 'Tuinmeubelen & Loungesets',
        slug: 'tuinmeubelen-loungesets',
        parent_id: 'cat-outdoor',
        description_nl: 'Loungesets, tuinstoelen, parasols en tuintafels voor elk Nederlands terras.',
        icon_name: 'Armchair',
        meta_title: 'Tuinmeubelen & Loungesets vergelijken | Dealyx.nl',
        meta_description: 'Vind direct de laagste prijs op 4-delige en hoek loungesets.',
        sort_order: 1,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-outdoor-grasmaaiers',
        name_nl: 'Grasmaaiers & Robotmaaiers',
        slug: 'grasmaaiers-robotmaaiers',
        parent_id: 'cat-outdoor',
        description_nl: 'Robotmaaiers, accumaaier en grasmaaiers van Bosch, Gardena en Worx.',
        icon_name: 'Scissors',
        meta_title: 'Grasmaaiers & Robotmaaiers | Dealyx.nl',
        meta_description: 'Bespaar tot €180,- op robotmaaiers bij Bol.com, Coolblue en Praxis.',
        sort_order: 2,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-outdoor-barbecues',
        name_nl: 'Barbecues & Buitenkeukens',
        slug: 'barbecues-buitenkeukens',
        parent_id: 'cat-outdoor',
        description_nl: 'Houtskoolbarbecues, gasbarbecues, kamado grills en buitenkeukens.',
        icon_name: 'Flame',
        meta_title: 'Barbecues & Buitenkeukens | Dealyx.nl',
        meta_description: 'Vergelijk Weber en kamado barbecues voor het beste buitenseizoen.',
        sort_order: 3,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-outdoor-gereedschap',
        name_nl: 'Tuingereedschap & Reiniging',
        slug: 'tuingereedschap-reiniging',
        parent_id: 'cat-outdoor',
        description_nl: 'Hogedrukreinigers, heggenscharen, bladblazers en accugereedschap.',
        icon_name: 'Hammer',
        meta_title: 'Tuingereedschap & Reiniging | Dealyx.nl',
        meta_description: 'Vergelijk Kärcher, Bosch en bouwmarktprijzen op totaalprijs.',
        sort_order: 4,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-outdoor-buitenverlichting',
        name_nl: 'Buitenverlichting',
        slug: 'buitenverlichting',
        parent_id: 'cat-outdoor',
        description_nl: 'Slimme tuinverlichting, IP65 wandlampen, solar lampen en grondspots.',
        icon_name: 'Lamp',
        meta_title: 'Buitenverlichting vergelijken | Dealyx.nl',
        meta_description: 'Vergelijk Philips Hue en energiezuinige LED buitenlampen.',
        sort_order: 5,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-outdoor-overkappingen',
        name_nl: 'Overkappingen & Tuinhuisjes',
        slug: 'overkappingen-tuinhuisjes',
        parent_id: 'cat-outdoor',
        description_nl: 'Pergola’s, veranda’s, tuinhuisjes en opbergboxen voor de tuin.',
        icon_name: 'Home',
        meta_title: 'Overkappingen & Tuinhuisjes | Dealyx.nl',
        meta_description: 'Bespaar op houten en aluminium overkappingen en tuinhuisjes.',
        sort_order: 6,
        is_active: true,
        created_at: daysAgoIso(55),
      },

      // 3. PARENT: DINING & KITCHEN
      {
        id: 'cat-dining-kitchen',
        name_nl: 'Dining & Kitchen',
        slug: 'dining-kitchen',
        parent_id: null,
        description_nl: 'Alles voor eten, koken en tafelen: eettafels, keukenapparatuur, koffie, pannen en servies.',
        icon_name: 'UtensilsCrossed',
        meta_title: 'Dining & Kitchen vergelijken | Dealyx.nl',
        meta_description: 'Vergelijk eettafels, eetkamerstoelen, keukenapparatuur, pannen en servies bij Nederlandse webshops.',
        sort_order: 3,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cat-dk-eettafels',
        name_nl: 'Eettafels & Eetkamerstoelen',
        slug: 'eettafels-eetkamerstoelen',
        parent_id: 'cat-dining-kitchen',
        description_nl: 'Houten en moderne eettafels, eetkamerstoelen, barkrukken en eethoeken.',
        icon_name: 'Armchair',
        meta_title: 'Eettafels & Eetkamerstoelen | Dealyx.nl',
        meta_description: 'Vergelijk eettafels en comfortabele eetkamerstoelen van topmerken.',
        sort_order: 1,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-dk-apparatuur',
        name_nl: 'Keukenapparatuur',
        slug: 'keukenapparatuur',
        parent_id: 'cat-dining-kitchen',
        description_nl: 'Airfryers, keukenmachines, blenders, ovens en magnetrons.',
        icon_name: 'ChefHat',
        meta_title: 'Keukenapparatuur vergelijken | Dealyx.nl',
        meta_description: 'Vind de scherpste aanbiedingen op airfryers, keukenmachines en blenders.',
        sort_order: 2,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-dk-koffie',
        name_nl: 'Koffie & Thee',
        slug: 'koffie-thee',
        parent_id: 'cat-dining-kitchen',
        description_nl: 'Espressomachines, koffiezetapparaten, waterkokers en melkopschuimers.',
        icon_name: 'Coffee',
        meta_title: 'Koffie & Thee apparatuur | Dealyx.nl',
        meta_description: 'Vergelijk prijzen van volautomatische koffiemachines en waterkokers.',
        sort_order: 3,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-dk-pannen',
        name_nl: 'Pannen & Keukengerei',
        slug: 'pannen-keukengerei',
        parent_id: 'cat-dining-kitchen',
        description_nl: 'Pannensets, koekenpannen, braadpannen, keukenmessen en bakvormen.',
        icon_name: 'UtensilsCrossed',
        meta_title: 'Pannen & Keukengerei vergelijken | Dealyx.nl',
        meta_description: 'Bespaar op inductiepannen, messensets en professioneel keukengerei.',
        sort_order: 4,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-dk-servies',
        name_nl: 'Servies & Tafelen',
        slug: 'servies-tafelen',
        parent_id: 'cat-dining-kitchen',
        description_nl: 'Serviessets, besteksets, glazen, tafelkleden en tafelaankleding.',
        icon_name: 'Sparkles',
        meta_title: 'Servies & Tafelen vergelijken | Dealyx.nl',
        meta_description: 'Vergelijk prijzen van stijlvol servies, glazen en besteksets.',
        sort_order: 5,
        is_active: true,
        created_at: daysAgoIso(55),
      },
    ],
    cmp_merchants: [
      { id: 'bol', name: 'Bol.com', slug: 'bol', logo_url: null, affiliate_network: 'awin', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.8, created_at: daysAgoIso(90) },
      { id: 'coolblue', name: 'Coolblue', slug: 'coolblue', logo_url: null, affiliate_network: 'awin', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.9, created_at: daysAgoIso(90) },
      { id: 'praxis', name: 'Praxis', slug: 'praxis', logo_url: null, affiliate_network: 'tradetracker', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.5, created_at: daysAgoIso(90) },
      { id: 'hornbach', name: 'Hornbach', slug: 'hornbach', logo_url: null, affiliate_network: 'awin', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.7, created_at: daysAgoIso(90) },
      { id: 'gamma', name: 'Gamma', slug: 'gamma', logo_url: null, affiliate_network: 'daisycon', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.4, created_at: daysAgoIso(90) },
      { id: 'karwei', name: 'Karwei', slug: 'karwei', logo_url: null, affiliate_network: 'daisycon', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.5, created_at: daysAgoIso(90) },
      { id: 'fonq', name: 'FonQ', slug: 'fonq', logo_url: null, affiliate_network: 'awin', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.6, created_at: daysAgoIso(90) },
      { id: 'leenbakker', name: 'Leen Bakker', slug: 'leenbakker', logo_url: null, affiliate_network: 'tradetracker', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.3, created_at: daysAgoIso(90) },
    ],
    cmp_products: [
      {
        id: 'bosch-indego-s500',
        title_nl: 'Bosch Indego S+ 500 Robotmaaier',
        slug: 'bosch-indego-s500-robotmaaier',
        brand: 'BOSCH',
        sku: '06008B0302',
        ean_gtin: '4059952546599',
        description_nl: 'Slimme robotmaaier met LogiCut-navigatie voor gazons tot 500 m², inclusief app-bediening en weersvoorspelling.',
        image_url: '/src/assets/images/product_bosch_mower_1798561859810.jpg',
        gallery_urls: [],
        specs: ['Gazongrootte tot 500 m²', 'App-bediening & SmartMowing', 'Maaibreedte 19 cm', 'Geluidsniveau 61 dB'],
        primary_category_id: 'cat-outdoor-grasmaaiers',
        category_ids: ['cat-outdoor', 'cat-outdoor-grasmaaiers'],
        lowest_price_eur: 549,
        original_price_eur: 729,
        rating_avg: 4.8,
        review_count: 124,
        is_featured: true,
        status: 'published',
        created_at: daysAgoIso(30),
        updated_at: nowIso(),
      },
      {
        id: 'weber-master-touch-e5750',
        title_nl: 'Weber Master-Touch GBS E-5750 Barbecue',
        slug: 'weber-master-touch-gbs-e5750',
        brand: 'WEBER',
        sku: '14701004',
        ean_gtin: '0077924098642',
        description_nl: 'Iconische houtskoolbarbecue Ø 57 cm met GBS-grillrooster, One-Touch reinigingssysteem en dekselthermometer.',
        image_url: '/src/assets/images/product_weber_bbq_1798561861388.jpg',
        gallery_urls: [],
        specs: ['Grilloppervlak Ø 57 cm', 'Gourmet BBQ System rooster', 'Geïntegreerde dekselthermometer', '10 jaar garantie op ketel'],
        primary_category_id: 'cat-outdoor-barbecues',
        category_ids: ['cat-outdoor', 'cat-outdoor-barbecues'],
        lowest_price_eur: 279,
        original_price_eur: 369,
        rating_avg: 4.9,
        review_count: 318,
        is_featured: true,
        status: 'published',
        created_at: daysAgoIso(30),
        updated_at: nowIso(),
      },
      {
        id: 'hartman-sophie-loungeset',
        title_nl: 'Hartman Sophie Loungeset 4-delig',
        slug: 'hartman-sophie-loungeset-4-delig',
        brand: 'HARTMAN',
        sku: 'HT-SOPH-4D',
        ean_gtin: '8711268712345',
        description_nl: 'Weerbestendige loungeset van gepoedercoat aluminium met waterafstotende all-weather kussens en teakhouten tafel.',
        image_url: '/src/assets/images/product_hartman_lounge_1798561860432.jpg',
        gallery_urls: [],
        specs: ['3-zits bank + 2 fauteuils + tafel', 'FSC-gecertificeerd teakhout', 'All-weather taupe kussens', 'Roestvrij aluminium frame'],
        primary_category_id: 'cat-outdoor-tuinmeubelen',
        category_ids: ['cat-outdoor', 'cat-outdoor-tuinmeubelen'],
        lowest_price_eur: 1199,
        original_price_eur: 1549,
        rating_avg: 4.8,
        review_count: 86,
        is_featured: true,
        status: 'published',
        created_at: daysAgoIso(30),
        updated_at: nowIso(),
      },
      {
        id: 'karcher-k5-power-control',
        title_nl: 'Kärcher K5 Power Control Hogedrukreiniger',
        slug: 'karcher-k5-power-control-hogedrukreiniger',
        brand: 'KÄRCHER',
        sku: '1.324-550.0',
        ean_gtin: '4054278605166',
        description_nl: 'Krachtige hogedrukreiniger (145 bar) met slanghaspel, Home & Garden app-advies en watergekoelde motor.',
        image_url: '/src/assets/images/product_karcher_washer_1798561860887.jpg',
        gallery_urls: [],
        specs: ['Werkdruk tot 145 bar', 'Doorvoercapaciteit 500 l/u', '10 m hogedrukslang met haspel', 'Watergekoelde inductiemotor'],
        primary_category_id: 'cat-outdoor-gereedschap',
        category_ids: ['cat-outdoor', 'cat-outdoor-gereedschap'],
        lowest_price_eur: 289,
        original_price_eur: 389,
        rating_avg: 4.7,
        review_count: 204,
        is_featured: true,
        status: 'published',
        created_at: daysAgoIso(30),
        updated_at: nowIso(),
      },
      {
        id: 'philips-hue-calla-set',
        title_nl: 'Philips Hue Calla & Wandlamp Buitenverlichting Set',
        slug: 'philips-hue-calla-wandlamp-set',
        brand: 'PHILIPS HUE',
        sku: 'PH-CALLA-SET',
        ean_gtin: '8718696170564',
        description_nl: 'Slimme IP65 tuinverlichting set met 16 miljoen kleuren, warm wit dimlicht en koppeling via Hue Bridge.',
        image_url: '/src/assets/images/product_garden_lamp_1798561861269.jpg',
        gallery_urls: [],
        specs: ['Weerbestendig IP65 aluminium', '2000–6500K + 16 mln kleuren', 'Laagspanning 24V plug & play', 'Werkt met Apple Home & Google'],
        primary_category_id: 'cat-outdoor-buitenverlichting',
        category_ids: ['cat-outdoor', 'cat-outdoor-buitenverlichting', 'cat-indoor-smarthome'],
        lowest_price_eur: 189,
        original_price_eur: 249,
        rating_avg: 4.9,
        review_count: 152,
        is_featured: true,
        status: 'published',
        created_at: daysAgoIso(30),
        updated_at: nowIso(),
      },
    ],
    cmp_product_offers: [
      { id: 'off-bosch-bol', product_id: 'bosch-indego-s500', merchant_id: 'bol', external_product_id: 'AW-B500-BOL', price_eur: 549, old_price_eur: 729, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Morgen in huis', affiliate_url: 'https://www.bol.com', last_synced_at: nowIso() },
      { id: 'off-bosch-cb', product_id: 'bosch-indego-s500', merchant_id: 'coolblue', external_product_id: 'AW-B500-CB', price_eur: 559, old_price_eur: 729, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Voor 23:59 besteld, morgen gratis bezorgd', affiliate_url: 'https://www.coolblue.nl', last_synced_at: nowIso() },
      { id: 'off-bosch-pr', product_id: 'bosch-indego-s500', merchant_id: 'praxis', external_product_id: 'TT-B500-PR', price_eur: 589, old_price_eur: 699, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Levertijd 1–2 werkdagen', affiliate_url: 'https://www.praxis.nl', last_synced_at: nowIso() },
      { id: 'off-bosch-hb', product_id: 'bosch-indego-s500', merchant_id: 'hornbach', external_product_id: 'AW-B500-HB', price_eur: 599, old_price_eur: 729, shipping_cost_eur: 4.95, availability_status: 'in_stock', delivery_text: 'Op voorraad in 14 vestigingen', affiliate_url: 'https://www.hornbach.nl', last_synced_at: nowIso() },
      { id: 'off-weber-hb', product_id: 'weber-master-touch-e5750', merchant_id: 'hornbach', external_product_id: 'AW-W57-HB', price_eur: 279, old_price_eur: 369, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Morgen in huis · Laagste prijs', affiliate_url: 'https://www.hornbach.nl', last_synced_at: nowIso() },
      { id: 'off-weber-bol', product_id: 'weber-master-touch-e5750', merchant_id: 'bol', external_product_id: 'AW-W57-BOL', price_eur: 289, old_price_eur: 369, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Morgen in huis', affiliate_url: 'https://www.bol.com', last_synced_at: nowIso() },
      { id: 'off-weber-cb', product_id: 'weber-master-touch-e5750', merchant_id: 'coolblue', external_product_id: 'AW-W57-CB', price_eur: 299, old_price_eur: 359, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Gratis bezorging morgen', affiliate_url: 'https://www.coolblue.nl', last_synced_at: nowIso() },
      { id: 'off-hartman-fq', product_id: 'hartman-sophie-loungeset', merchant_id: 'fonq', external_product_id: 'AW-HS-FQ', price_eur: 1199, old_price_eur: 1549, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Gratis bezorging op afspraak', affiliate_url: 'https://www.fonq.nl', last_synced_at: nowIso() },
      { id: 'off-hartman-kw', product_id: 'hartman-sophie-loungeset', merchant_id: 'karwei', external_product_id: 'DC-HS-KW', price_eur: 1249, old_price_eur: 1549, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Levertijd 3–5 werkdagen', affiliate_url: 'https://www.karwei.nl', last_synced_at: nowIso() },
      { id: 'off-hartman-lb', product_id: 'hartman-sophie-loungeset', merchant_id: 'leenbakker', external_product_id: 'TT-HS-LB', price_eur: 1279, old_price_eur: 1499, shipping_cost_eur: 29, availability_status: 'limited', delivery_text: 'Binnen 5 werkdagen thuis', affiliate_url: 'https://www.leenbakker.nl', last_synced_at: nowIso() },
      { id: 'off-karcher-pr', product_id: 'karcher-k5-power-control', merchant_id: 'praxis', external_product_id: 'TT-K5-PR', price_eur: 289, old_price_eur: 389, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Morgen in huis · Actieprijs', affiliate_url: 'https://www.praxis.nl', last_synced_at: nowIso() },
      { id: 'off-karcher-gm', product_id: 'karcher-k5-power-control', merchant_id: 'gamma', external_product_id: 'DC-K5-GM', price_eur: 299, old_price_eur: 389, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Gratis bezorgd binnen 1–2 dagen', affiliate_url: 'https://www.gamma.nl', last_synced_at: nowIso() },
      { id: 'off-karcher-hb', product_id: 'karcher-k5-power-control', merchant_id: 'hornbach', external_product_id: 'AW-K5-HB', price_eur: 304, old_price_eur: 389, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Direct op voorraad', affiliate_url: 'https://www.hornbach.nl', last_synced_at: nowIso() },
      { id: 'off-hue-cb', product_id: 'philips-hue-calla-set', merchant_id: 'coolblue', external_product_id: 'AW-HUE-CB', price_eur: 189, old_price_eur: 249, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Morgen gratis bezorgd', affiliate_url: 'https://www.coolblue.nl', last_synced_at: nowIso() },
      { id: 'off-hue-bol', product_id: 'philips-hue-calla-set', merchant_id: 'bol', external_product_id: 'AW-HUE-BOL', price_eur: 194, old_price_eur: 249, shipping_cost_eur: 0, availability_status: 'in_stock', delivery_text: 'Morgen in huis', affiliate_url: 'https://www.bol.com', last_synced_at: nowIso() },
    ],
    cmp_price_history: [
      ...[729, 719, 699, 689, 675, 649, 629, 599, 579, 565, 549].map((price, idx) => ({
        id: `ph-bosch-${idx}`,
        product_id: 'bosch-indego-s500',
        merchant_id: 'bol',
        price_eur: price,
        recorded_at: daysAgoIso((11 - idx) * 8),
      })),
      ...[369, 359, 349, 339, 329, 319, 309, 295, 289, 279].map((price, idx) => ({
        id: `ph-weber-${idx}`,
        product_id: 'weber-master-touch-e5750',
        merchant_id: 'hornbach',
        price_eur: price,
        recorded_at: daysAgoIso((10 - idx) * 8),
      })),
      ...[1549, 1519, 1499, 1469, 1449, 1399, 1349, 1299, 1249, 1199].map((price, idx) => ({
        id: `ph-hartman-${idx}`,
        product_id: 'hartman-sophie-loungeset',
        merchant_id: 'fonq',
        price_eur: price,
        recorded_at: daysAgoIso((10 - idx) * 8),
      })),
      ...[389, 379, 369, 359, 349, 339, 329, 315, 299, 289].map((price, idx) => ({
        id: `ph-karcher-${idx}`,
        product_id: 'karcher-k5-power-control',
        merchant_id: 'praxis',
        price_eur: price,
        recorded_at: daysAgoIso((10 - idx) * 8),
      })),
      ...[249, 239, 229, 225, 219, 215, 209, 199, 195, 189].map((price, idx) => ({
        id: `ph-hue-${idx}`,
        product_id: 'philips-hue-calla-set',
        merchant_id: 'coolblue',
        price_eur: price,
        recorded_at: daysAgoIso((10 - idx) * 8),
      })),
    ],
    cmp_import_jobs: [
      {
        id: 'job-seed-1',
        network_name: 'awin',
        file_name: 'awin-tuin-feed-2026-12.csv',
        total_rows: 120,
        inserted_count: 98,
        updated_count: 19,
        skipped_count: 2,
        error_count: 1,
        mapping_json: {
          external_product_id: 'aw_product_id',
          title_nl: 'product_name',
          merchant_name: 'merchant_name',
          price_eur: 'search_price',
          old_price_eur: 'rrp_price',
          affiliate_url: 'aw_deep_link',
          ean_gtin: 'ean',
          shipping_cost_eur: 'delivery_cost',
        },
        errors: [
          { row: 84, reason: 'Ongeldige prijswaarde', raw_preview: 'aw_product_id=90812, search_price=N/A' },
        ],
        status: 'completed',
        created_at: daysAgoIso(2),
      },
    ],
    cmp_cms_pages: [
      {
        id: 'page-over-ons',
        title_nl: 'Over ons',
        slug: 'over-ons',
        content_mdx_or_html:
          '## Onafhankelijk vergelijken voor Huis & Tuin\n\nDealyx.nl helpt Nederlandse huishoudens elke dag de laagste prijs te vinden voor tuinmeubelen, robotmaaiers, barbecues en klusgereedschap.\n\n### Onze missie\nWij verzamelen actuele productprijzen van ruim 150 Nederlandse bouwmarkten en webshops zodat je altijd transparant op totaalprijs vergelijkt.',
        meta_title: 'Over ons | Dealyx.nl',
        meta_description: 'Lees meer over onze missie en onafhankelijke prijsvergelijking voor Huis & Tuin.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
      {
        id: 'page-hoe-wij-vergelijken',
        title_nl: 'Hoe wij vergelijken',
        slug: 'hoe-wij-vergelijken',
        content_mdx_or_html:
          '## Transparante rangschikking op totaalprijs\n\nElke aanbieding wordt automatisch gesorteerd op basis van productprijs plus verplichte verzendkosten.\n\n### Prijshistorie & prijsdalingen\nWij bewaren historische prijzen zodat je direct ziet of een aanbieding écht een goede deal is ten opzichte van de afgelopen 90 dagen.',
        meta_title: 'Hoe wij vergelijken | Dealyx.nl',
        meta_description: 'Ontdek hoe wij prijzen, voorraad en verzendkosten controleren.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
      {
        id: 'page-privacy',
        title_nl: 'Privacybeleid',
        slug: 'privacybeleid',
        content_mdx_or_html:
          '## Jouw privacy staat voorop\n\nDealyx.nl verkoopt geen persoonsgegevens aan derden. Favorieten en lokale prijsalerts worden uitsluitend opgeslagen om jouw gebruikerservaring te verbeteren.',
        meta_title: 'Privacybeleid | Dealyx.nl',
        meta_description: 'Lees hoe Dealyx.nl omgaat met privacy en gegevens.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
      {
        id: 'page-affiliate',
        title_nl: 'Affiliate disclosure',
        slug: 'affiliate-disclosure',
        content_mdx_or_html:
          '## Hoe Dealyx.nl gratis blijft\n\nWanneer je via onze knop naar een winkel gaat en een aankoop doet, ontvangen wij mogelijk een kleine vergoeding van de winkel. Dit kost jou niets extra en beïnvloedt onze rangschikking op laagste totaalprijs niet.',
        meta_title: 'Affiliate disclosure | Dealyx.nl',
        meta_description: 'Transparantie over affiliate links en onafhankelijkheid.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
    ],
    cmp_blog_posts: [
      {
        id: 'blog-robotmaaiers-2026',
        title_nl: 'Beste robotmaaiers 2026: koopgids voor elke tuin',
        slug: 'beste-robotmaaiers-2026',
        excerpt_nl: 'Waar let je op bij het kiezen van een robotmaaier? Wij vergelijken gazongrootte, geluidsniveau, app-functies en de scherpste actuele prijzen.',
        content_mdx_or_html:
          '## Slim maaien begint bij het juiste oppervlak\n\nEen robotmaaier bespaart gemiddeld 2 uur per week in het maaiseizoen. Voor compacte Nederlandse stadstuinen tot 500 m² is een model met systematische baan-navigatie zoals LogiCut de snelste keuze.\n\n### Belangrijke keuzefactoren\n- Kies altijd een maaier met 20% overcapaciteit voor jouw gazon.\n- Let op geluidsniveau onder de 62 dB als je dicht op buren woont.\n- Vergelijk aanbiedingen inclusief installatieset en laadstation.\n\nBekijk hieronder onze geselecteerde topmodellen met directe prijsvergelijking.',
        cover_image_url: '/src/assets/images/hero_dutch_garden_1798561859604.jpg',
        category_id: 'cat-outdoor-grasmaaiers',
        product_ids: ['bosch-indego-s500', 'karcher-k5-power-control'],
        meta_title: 'Beste robotmaaiers 2026 | Dealyx.nl',
        meta_description: 'Onafhankelijke koopgids voor de beste robotmaaiers in Nederland met actuele prijsvergelijking.',
        status: 'published',
        published_at: daysAgoIso(6),
        updated_at: daysAgoIso(3),
      },
      {
        id: 'blog-loungeset-kiezen',
        title_nl: 'Aluminium of teakhout: welke loungeset gaat het langst mee?',
        slug: 'aluminium-of-teakhout-loungeset',
        excerpt_nl: 'Een praktisch overzicht van onderhoud, weerbestendigheid en prijs-kwaliteit bij populaire loungesets.',
        content_mdx_or_html:
          '## Onderhoudsarm buiten zitten\n\nWie in Nederland weinig tijd wil besteden aan schuren of oliën, kiest vaak voor een gepoedercoat aluminium frame met all-weather kussens.\n\n### Tip voor besparing\nLoungesets dalen buiten de piekmaanden vaak 15% tot 25% in prijs. Vergelijk daarom altijd meerdere winkels zoals FonQ, Karwei en Leen Bakker.',
        cover_image_url: '/src/assets/images/product_hartman_lounge_1798561860432.jpg',
        category_id: 'cat-outdoor-tuinmeubelen',
        product_ids: ['hartman-sophie-loungeset', 'weber-master-touch-e5750', 'philips-hue-calla-set'],
        meta_title: 'Beste loungeset kiezen | Dealyx.nl',
        meta_description: 'Vergelijk materialen en actuele aanbiedingen voor duurzame loungesets.',
        status: 'draft',
        published_at: null,
        updated_at: daysAgoIso(1),
      },
    ],
    cmp_affiliate_clicks: [],

    // ==========================================
    // MODULE 2: STANDALONE DEALYX KORTINGSCODE (cpn_*)
    // 100% Dutch Home & Garden (Wonen & Tuin)
    // Completely isolated from cmp_*
    // ==========================================
    cpn_brands: [
      {
        id: 'cb-praxis',
        name: 'Praxis',
        slug: 'praxis',
        logo_url: null,
        website_url: 'https://www.praxis.nl',
        affiliate_url: 'https://www.praxis.nl',
        description: 'Actuele Praxis kortingscodes, keuzekorting-vouchers en bouwmarktdeals voor verf, laminaat, gereedschap en tuin.',
        meta_title: 'Praxis kortingscodes & aanbiedingen | Dealyx',
        meta_description: 'Pak direct tot 20% extra voordeel bij Praxis met geverifieerde kortingscodes en folderacties.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(60),
        updated_at: nowIso(),
      },
      {
        id: 'cb-bol-com',
        name: 'bol.com',
        slug: 'bol-com',
        logo_url: null,
        website_url: 'https://www.bol.com',
        affiliate_url: 'https://www.bol.com',
        description: 'Dagelijks gecontroleerde bol.com kortingscodes en seizoensdeals voor wonen, tuinmeubelen, barbecues en huishoudelijke apparaten.',
        meta_title: 'bol.com kortingscodes & aanbiedingen | Dealyx',
        meta_description: 'Bespaar direct op Wonen & Tuin bij bol.com met actuele aanbiedingen en geverifieerde codes.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(58),
        updated_at: nowIso(),
      },
      {
        id: 'cb-gamma',
        name: 'Gamma',
        slug: 'gamma',
        logo_url: null,
        website_url: 'https://www.gamma.nl',
        affiliate_url: 'https://www.gamma.nl',
        description: 'Gamma kortingscodes en klusvoordeel voor verf, hout, accugereedschap, isolatie en tuinschermen.',
        meta_title: 'Gamma kortingscodes & aanbiedingen | Dealyx',
        meta_description: 'Vind geverifieerde Gamma bouwmarkt kortingscodes en klusdeals op Dealyx.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(55),
        updated_at: nowIso(),
      },
      {
        id: 'cb-karwei',
        name: 'Karwei',
        slug: 'karwei',
        logo_url: null,
        website_url: 'https://www.karwei.nl',
        affiliate_url: 'https://www.karwei.nl',
        description: 'Sfeervol wonen voor minder: Karwei kortingscodes voor lampen, raamdecoratie, verf en meubels.',
        meta_title: 'Karwei kortingscodes & aanbiedingen | Dealyx',
        meta_description: 'Bespaar met actuele Karwei kortingscodes op wonen, verlichting en klussen.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(52),
        updated_at: nowIso(),
      },
      {
        id: 'cb-hornbach',
        name: 'Hornbach',
        slug: 'hornbach',
        logo_url: null,
        website_url: 'https://www.hornbach.nl',
        affiliate_url: 'https://www.hornbach.nl',
        description: 'Hornbach projectvoordeel en actie-aanbiedingen op tuinmachines, tuinhuisjes, sanitair en gereedschap.',
        meta_title: 'Hornbach aanbiedingen & korting | Dealyx',
        meta_description: 'Ontdek de scherpste Hornbach projectdeals voor tuin en verbouwing.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(50),
        updated_at: nowIso(),
      },
      {
        id: 'cb-ikea',
        name: 'IKEA',
        slug: 'ikea',
        logo_url: null,
        website_url: 'https://www.ikea.com/nl/nl/',
        affiliate_url: 'https://www.ikea.com/nl/nl/',
        description: 'Slimme IKEA Family aanbiedingen en bespaaracties op banken, kasten, keukens en buitenmeubels.',
        meta_title: 'IKEA korting & aanbiedingen | Dealyx',
        meta_description: 'Bekijk actuele IKEA deals en woonvoordeel op Dealyx.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(48),
        updated_at: nowIso(),
      },
      {
        id: 'cb-coolblue',
        name: 'Coolblue',
        slug: 'coolblue',
        logo_url: null,
        website_url: 'https://www.coolblue.nl',
        affiliate_url: 'https://www.coolblue.nl',
        description: 'Coolblue voordeeldeals voor smart home, keukenapparatuur, robotmaaiers en energiebesparende apparaten.',
        meta_title: 'Coolblue korting & deals | Dealyx',
        meta_description: 'Bespaar op keukenapparatuur, robotmaaiers en smart home bij Coolblue.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(45),
        updated_at: nowIso(),
      },
      {
        id: 'cb-fonq',
        name: 'fonQ',
        slug: 'fonq',
        logo_url: null,
        website_url: 'https://www.fonq.nl',
        affiliate_url: 'https://www.fonq.nl',
        description: 'Exclusieve fonQ kortingscodes voor designmeubels, tuinstoelen, loungesets en sfeerverlichting.',
        meta_title: 'fonQ kortingscodes & aanbiedingen | Dealyx',
        meta_description: 'Pak extra korting op design wonen en tuinmeubelen met fonQ codes.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(42),
        updated_at: nowIso(),
      },
      {
        id: 'cb-leen-bakker',
        name: 'Leen Bakker',
        slug: 'leen-bakker',
        logo_url: null,
        website_url: 'https://www.leenbakker.nl',
        affiliate_url: 'https://www.leenbakker.nl',
        description: 'Actuele Leen Bakker kortingscodes voor banken, eettafels, tuinkussens en complete slaapkamers.',
        meta_title: 'Leen Bakker kortingscodes | Dealyx',
        meta_description: 'Bespaar op meubels en wonen met geverifieerde Leen Bakker kortingscodes.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(38),
        updated_at: nowIso(),
      },
      {
        id: 'cb-kwantum',
        name: 'Kwantum',
        slug: 'kwantum',
        logo_url: null,
        website_url: 'https://www.kwantum.nl',
        affiliate_url: 'https://www.kwantum.nl',
        description: 'Betaalbaar wonen met Kwantum kortingscodes op gordijnen, vloeren, lampen en woonaccessoires.',
        meta_title: 'Kwantum kortingscodes & aanbiedingen | Dealyx',
        meta_description: 'Ontdek de nieuwste Kwantum actiecodes voor wonen en tuin.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(34),
        updated_at: nowIso(),
      },
      {
        id: 'cb-intratuin',
        name: 'Intratuin',
        slug: 'intratuin',
        logo_url: null,
        website_url: 'https://www.intratuin.nl',
        affiliate_url: 'https://www.intratuin.nl',
        description: 'Intratuin aanbiedingen voor barbecues, loungesets, tuinverlichting, planten en buitenleven.',
        meta_title: 'Intratuin korting & aanbiedingen | Dealyx',
        meta_description: 'Geverifieerde Intratuin deals voor tuinmeubelen, BBQ en buitenleven.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(30),
        updated_at: nowIso(),
      },
      {
        id: 'cb-allpowers',
        name: 'Allpowers',
        slug: 'allpowers',
        logo_url: null,
        website_url: 'https://www.allpowers.eu',
        affiliate_url: 'https://www.allpowers.eu',
        description: 'Geverifieerde Allpowers kortingscodes, vouchercodes en bundeldeals voor draagbare powerstations en opvouwbare zonnepanelen.',
        meta_title: 'Allpowers kortingscodes & aanbiedingen | Dealyx',
        meta_description: 'Bespaar tot €110,- op Allpowers powerstations en zonnepanelen met gecontroleerde kortingscodes.',
        is_featured: true,
        is_active: true,
        created_at: daysAgoIso(25),
        updated_at: nowIso(),
      },
    ],
    cpn_categories: [
      {
        id: 'cc-tuinmeubelen',
        name: 'Tuinmeubelen',
        slug: 'tuinmeubelen',
        parent_id: null,
        description: 'Kortingscodes en seizoensdeals op loungesets, tuintafels, parasols en tuinstoelen.',
        meta_title: 'Tuinmeubelen kortingscodes & aanbiedingen | Dealyx',
        meta_description: 'Bespaar op loungesets en tuinmeubelen bij fonQ, bol.com, Intratuin en Leen Bakker.',
        sort_order: 1,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cc-gereedschap-klussen',
        name: 'Gereedschap & Klussen',
        slug: 'gereedschap-klussen',
        parent_id: null,
        description: 'Actuele kortingscodes voor bouwmarkten, accugereedschap, verf, laminaat en hogedrukreinigers.',
        meta_title: 'Gereedschap & Klussen kortingscodes | Dealyx',
        meta_description: 'Bespaar bij Praxis, Gamma en Hornbach met gecontroleerde klus-kortingscodes.',
        sort_order: 2,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cc-barbecues-buiten',
        name: 'Barbecues & Buiten',
        slug: 'barbecues-buiten',
        parent_id: null,
        description: 'Geverifieerde deals op kamado’s, gasbarbecues, houtskoolbarbecues en buitenkeukens.',
        meta_title: 'Barbecues & Buiten kortingscodes | Dealyx',
        meta_description: 'Vind de beste BBQ-deals en kortingscodes bij Hornbach, bol.com en Intratuin.',
        sort_order: 3,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cc-verlichting',
        name: 'Verlichting',
        slug: 'verlichting',
        parent_id: null,
        description: 'Korting op slimme buitenverlichting, hanglampen, LED-strips en sfeerverlichting.',
        meta_title: 'Verlichting kortingscodes & deals | Dealyx',
        meta_description: 'Bespaar op binnen- en tuinverlichting bij Karwei, fonQ en Coolblue.',
        sort_order: 4,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cc-wonen-meubels',
        name: 'Wonen & Meubels',
        slug: 'wonen-meubels',
        parent_id: null,
        description: 'Kortingscodes voor banken, eettafels, kasten, gordijnen en woonaccessoires.',
        meta_title: 'Wonen & Meubels kortingscodes | Dealyx',
        meta_description: 'Pak extra korting op meubels en interieur bij IKEA, Leen Bakker, Kwantum en fonQ.',
        sort_order: 5,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cc-keuken-huishouden',
        name: 'Keuken & Huishouden',
        slug: 'keuken-huishouden',
        parent_id: null,
        description: 'Deals op espressomachines, airfryers, stofzuigers, keukengerei en opbergen.',
        meta_title: 'Keuken & Huishouden kortingscodes | Dealyx',
        meta_description: 'Bespaar op keukenapparatuur en huishouden bij Coolblue, bol.com en IKEA.',
        sort_order: 6,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cc-smart-home-energie',
        name: 'Smart Home & Energie',
        slug: 'smart-home-energie',
        parent_id: null,
        description: 'Kortingscodes voor powerstations, zonnepanelen, slimme thermostaten en energiebesparing.',
        meta_title: 'Smart Home & Energie kortingscodes | Dealyx',
        meta_description: 'Bespaar op slimme energie en huisautomatisering bij Allpowers en Coolblue.',
        sort_order: 7,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cc-tuinhuisjes-buitenleven',
        name: 'Tuinhuisjes & Buitenleven',
        slug: 'tuinhuisjes-buitenleven',
        parent_id: null,
        description: 'Aanbiedingen op blokhutten, overkappingen, schuttingen, robotmaaiers en terrashout.',
        meta_title: 'Tuinhuisjes & Buitenleven deals | Dealyx',
        meta_description: 'Bespaar op overkappingen, tuinhout en robotmaaiers bij Praxis, Gamma en Hornbach.',
        sort_order: 8,
        is_active: true,
        created_at: daysAgoIso(60),
      },
    ],
    cpn_deals: [
      {
        id: 'deal-praxis-20pct',
        brand_id: 'cb-praxis',
        category_ids: ['cc-gereedschap-klussen', 'cc-tuinhuisjes-buitenleven'],
        deal_type: 'code',
        title: '20% keuzekorting op één klus- of tuinartikel',
        description: 'Pas de code toe in de winkelwagen voor directe korting op het duurste artikel naar keuze.',
        code: 'PRAXIS20K',
        discount_badge: '-20%',
        min_spend_eur: 50,
        affiliate_url: 'https://www.praxis.nl',
        verified_at: nowIso(),
        expires_at: '2027-08-31',
        is_exclusive: true,
        is_featured: true,
        is_active: true,
        priority: 1,
        click_count: 1842,
        success_rate: 99,
        terms: ['Geldig op 1 artikel naar keuze.', 'Uitgezonderd cadeaukaarten en vaste lage prijzen.'],
        created_at: daysAgoIso(10),
        updated_at: nowIso(),
      },
      {
        id: 'deal-fonq-50eur',
        brand_id: 'cb-fonq',
        category_ids: ['cc-tuinmeubelen', 'cc-wonen-meubels'],
        deal_type: 'code',
        title: '€50,- korting op loungesets en tuinmeubelen',
        description: 'Exclusieve Dealyx kortingscode op tuinsets, parasols en tuintafels vanaf €350,-.',
        code: 'FONQTUIN50',
        discount_badge: '€50,-',
        min_spend_eur: 350,
        affiliate_url: 'https://www.fonq.nl',
        verified_at: nowIso(),
        expires_at: '2027-07-31',
        is_exclusive: true,
        is_featured: true,
        is_active: true,
        priority: 2,
        click_count: 1428,
        success_rate: 98,
        terms: ['Geldig vanaf €350,- bestelwaarde.', 'Niet stapelbaar met andere promotiecodes.'],
        created_at: daysAgoIso(8),
        updated_at: nowIso(),
      },
      {
        id: 'deal-bol-tuin-25',
        brand_id: 'cb-bol-com',
        category_ids: ['cc-tuinmeubelen', 'cc-barbecues-buiten'],
        deal_type: 'deal',
        title: 'Tot 25% korting op robotmaaiers en tuinmachines',
        description: 'Geen code nodig: directe seizoenskorting op Bosch, Gardena en Kärcher bestsellers.',
        code: null,
        discount_badge: '-25%',
        min_spend_eur: null,
        affiliate_url: 'https://www.bol.com',
        verified_at: nowIso(),
        expires_at: '2027-06-30',
        is_exclusive: false,
        is_featured: true,
        is_active: true,
        priority: 3,
        click_count: 2315,
        success_rate: 99,
        terms: ['Automatische korting op de productpagina.', 'Zolang de actieperiode en voorraad strekken.'],
        created_at: daysAgoIso(6),
        updated_at: nowIso(),
      },
      {
        id: 'deal-gamma-15pct',
        brand_id: 'cb-gamma',
        category_ids: ['cc-gereedschap-klussen'],
        deal_type: 'code',
        title: '15% korting op alle verf, lak en beits',
        description: 'Schilderklus gepland? Bespaar direct 15% op binnen- en buitenverf in de webshop.',
        code: 'GAMMAVERF15',
        discount_badge: '-15%',
        min_spend_eur: 40,
        affiliate_url: 'https://www.gamma.nl',
        verified_at: nowIso(),
        expires_at: '2027-09-15',
        is_exclusive: false,
        is_featured: true,
        is_active: true,
        priority: 4,
        click_count: 1184,
        success_rate: 97,
        terms: ['Geldig vanaf €40,- besteding.', 'Ook te combineren met gratis afhalen in de bouwmarkt.'],
        created_at: daysAgoIso(5),
        updated_at: nowIso(),
      },
      {
        id: 'deal-karwei-20pct',
        brand_id: 'cb-karwei',
        category_ids: ['cc-verlichting', 'cc-wonen-meubels'],
        deal_type: 'code',
        title: '20% korting op hanglampen en buitenverlichting',
        description: 'Verlicht je woonkamer of veranda met extra korting op de nieuwste collectie lampen.',
        code: 'LICHT20KW',
        discount_badge: '-20%',
        min_spend_eur: 60,
        affiliate_url: 'https://www.karwei.nl',
        verified_at: nowIso(),
        expires_at: '2027-10-31',
        is_exclusive: true,
        is_featured: true,
        is_active: true,
        priority: 5,
        click_count: 965,
        success_rate: 98,
        terms: ['Geldig op geselecteerde lampencollecties.', 'Eenmalig per bestelling te gebruiken.'],
        created_at: daysAgoIso(4),
        updated_at: nowIso(),
      },
      {
        id: 'deal-allpowers-110',
        brand_id: 'cb-allpowers',
        category_ids: ['cc-smart-home-energie'],
        deal_type: 'code',
        title: '€110,- kortingscode op powerstations vanaf €1.000,-',
        description: 'Ideaal voor grotere thuisaccu-sets en opvouwbare zonnepanelen uit het EU-magazijn.',
        code: 'AP110NL',
        discount_badge: '€110,-',
        min_spend_eur: 1000,
        affiliate_url: 'https://www.allpowers.eu',
        verified_at: nowIso(),
        expires_at: '2027-10-15',
        is_exclusive: true,
        is_featured: true,
        is_active: true,
        priority: 6,
        click_count: 742,
        success_rate: 97,
        terms: ['Geldig vanaf €1.000,- bestelwaarde.', 'Inclusief gratis standaardverzending binnen de EU.'],
        created_at: daysAgoIso(3),
        updated_at: nowIso(),
      },
      {
        id: 'deal-ikea-25eur',
        brand_id: 'cb-ikea',
        category_ids: ['cc-wonen-meubels', 'cc-keuken-huishouden'],
        deal_type: 'deal',
        title: '€25,- direct voordeel op IKEA meubelbezorging',
        description: 'Bespaar op de bezorgkosten bij online woon- en keukenbestellingen vanaf €250,-.',
        code: null,
        discount_badge: '€25,-',
        min_spend_eur: 250,
        affiliate_url: 'https://www.ikea.com/nl/nl/',
        verified_at: nowIso(),
        expires_at: '2027-12-31',
        is_exclusive: false,
        is_featured: true,
        is_active: true,
        priority: 7,
        click_count: 1590,
        success_rate: 99,
        terms: ['Automatische verrekening bij het afrekenen.', 'Alleen voor IKEA Family leden (gratis lidmaatschap).'],
        created_at: daysAgoIso(7),
        updated_at: nowIso(),
      },
      {
        id: 'deal-coolblue-15pct',
        brand_id: 'cb-coolblue',
        category_ids: ['cc-keuken-huishouden', 'cc-smart-home-energie'],
        deal_type: 'deal',
        title: 'Tot €75,- cashback op slimme thermostaten & keuken',
        description: 'Directe merkkorting en energievoordeel op geselecteerde A-merken met snelle levering.',
        code: null,
        discount_badge: '€75,-',
        min_spend_eur: 199,
        affiliate_url: 'https://www.coolblue.nl',
        verified_at: nowIso(),
        expires_at: '2027-09-30',
        is_exclusive: false,
        is_featured: true,
        is_active: true,
        priority: 8,
        click_count: 1320,
        success_rate: 98,
        terms: ['Korting of cashback direct op de actiepagina.', 'Geldig op geselecteerde modellen.'],
        created_at: daysAgoIso(5),
        updated_at: nowIso(),
      },
      {
        id: 'deal-hornbach-bbq-deal',
        brand_id: 'cb-hornbach',
        category_ids: ['cc-barbecues-buiten', 'cc-tuinhuisjes-buitenleven'],
        deal_type: 'deal',
        title: 'Tot 18% projectvoordeel op buitenkeukens & BBQ’s',
        description: 'Scherpe vaste actieprijzen op houtskool-, gasbarbecues en terrasoverkappingen.',
        code: null,
        discount_badge: '-18%',
        min_spend_eur: null,
        affiliate_url: 'https://www.hornbach.nl',
        verified_at: nowIso(),
        expires_at: '2027-08-31',
        is_exclusive: false,
        is_featured: false,
        is_active: true,
        priority: 9,
        click_count: 894,
        success_rate: 98,
        terms: ['Geen kortingscode nodig.', 'Op voorraad in webshop en geselecteerde vestigingen.'],
        created_at: daysAgoIso(9),
        updated_at: nowIso(),
      },
      {
        id: 'deal-leenbakker-15',
        brand_id: 'cb-leen-bakker',
        category_ids: ['cc-wonen-meubels', 'cc-tuinmeubelen'],
        deal_type: 'code',
        title: '15% kortingscode op banken, stoelen en tuinkussens',
        description: 'Maak je woonkamer of terras voordelig compleet met deze geverifieerde code.',
        code: 'LEEN15HOME',
        discount_badge: '-15%',
        min_spend_eur: 100,
        affiliate_url: 'https://www.leenbakker.nl',
        verified_at: nowIso(),
        expires_at: '2027-11-30',
        is_exclusive: true,
        is_featured: false,
        is_active: true,
        priority: 10,
        click_count: 688,
        success_rate: 96,
        terms: ['Geldig vanaf €100,- bestelbedrag.', 'Uitgezonderd folderacties.'],
        created_at: daysAgoIso(6),
        updated_at: nowIso(),
      },
      {
        id: 'deal-kwantum-10',
        brand_id: 'cb-kwantum',
        category_ids: ['cc-wonen-meubels', 'cc-verlichting'],
        deal_type: 'code',
        title: '10% extra korting op vloeren en gordijnen op maat',
        description: 'Pak online 10% voordeel op laminaat, PVC en op maat gemaakte raamdecoratie.',
        code: 'KWANTUM10',
        discount_badge: '-10%',
        min_spend_eur: 75,
        affiliate_url: 'https://www.kwantum.nl',
        verified_at: nowIso(),
        expires_at: '2027-10-31',
        is_exclusive: false,
        is_featured: false,
        is_active: true,
        priority: 11,
        click_count: 540,
        success_rate: 97,
        terms: ['Geldig bij bestellingen vanaf €75,-.', 'Niet geldig op meet- en montageservice.'],
        created_at: daysAgoIso(4),
        updated_at: nowIso(),
      },
      {
        id: 'deal-intratuin-20',
        brand_id: 'cb-intratuin',
        category_ids: ['cc-tuinmeubelen', 'cc-tuinhuisjes-buitenleven', 'cc-barbecues-buiten'],
        deal_type: 'deal',
        title: '20% seizoenskorting op buitenleven & tuinverlichting',
        description: 'Bespaar direct op tuinpotten, solar buitenlampen en loungesets tijdens de tuindagen.',
        code: null,
        discount_badge: '-20%',
        min_spend_eur: null,
        affiliate_url: 'https://www.intratuin.nl',
        verified_at: nowIso(),
        expires_at: '2027-07-15',
        is_exclusive: false,
        is_featured: false,
        is_active: true,
        priority: 12,
        click_count: 812,
        success_rate: 99,
        terms: ['Direct zichtbaar in de webshop.', 'Geldig zolang de voorraad strekt.'],
        created_at: daysAgoIso(3),
        updated_at: nowIso(),
      },
      {
        id: 'deal-praxis-20eur',
        brand_id: 'cb-praxis',
        category_ids: ['cc-gereedschap-klussen'],
        deal_type: 'code',
        title: '€20,- kortingscode op verf, laminaat & gereedschap',
        description: 'Direct €20,- online voordeel bij een besteding vanaf €100,- in de Praxis webshop.',
        code: 'KLUS20NL',
        discount_badge: '€20,-',
        min_spend_eur: 100,
        affiliate_url: 'https://www.praxis.nl',
        verified_at: nowIso(),
        expires_at: '2027-11-30',
        is_exclusive: false,
        is_featured: false,
        is_active: true,
        priority: 13,
        click_count: 634,
        success_rate: 96,
        terms: ['Minimaal bestelbedrag €100,-.', 'Ook geldig bij gratis afhalen in de bouwmarkt.'],
        created_at: daysAgoIso(2),
        updated_at: nowIso(),
      },
      {
        id: 'deal-allpowers-10',
        brand_id: 'cb-allpowers',
        category_ids: ['cc-smart-home-energie'],
        deal_type: 'code',
        title: '10% kortingscode op Allpowers + gratis verzending',
        description: 'Geldig op geselecteerde draagbare powerstations en zonnepaneel-bundels.',
        code: 'POWER10NL',
        discount_badge: '-10%',
        min_spend_eur: 150,
        affiliate_url: 'https://www.allpowers.eu',
        verified_at: nowIso(),
        expires_at: '2027-11-15',
        is_exclusive: true,
        is_featured: false,
        is_active: true,
        priority: 14,
        click_count: 518,
        success_rate: 98,
        terms: ['Geldig vanaf €150,- bestelbedrag.', 'Gratis verzending vanuit EU-magazijn.'],
        created_at: daysAgoIso(3),
        updated_at: nowIso(),
      },
    ],
    cpn_sponsored_offers: [
      {
        id: 'cpn_home_hero_1',
        badge: 'Gesponsord',
        title: 'Voorjaarsdeals: Tot 30% korting op loungesets & overkappingen',
        subtitle: 'Ontdek geverifieerde seizoensacties op stijlvolle tuinmeubelen bij topmerken in Nederland.',
        shop_name: 'fonQ',
        shop_slug: 'fonq',
        discount_text: 'Tot -30%',
        image_url: '/src/assets/images/dealyx_hero_lounge_1798650629069.jpg',
        affiliate_url: 'https://www.fonq.nl',
        placement: 'hero',
        is_sponsored: true,
        is_active: true,
      },
      {
        id: 'cpn_home_hero_2',
        badge: 'HOT DEAL',
        title: '20% keuzekorting op accugereedschap & klusprojecten',
        subtitle: 'Pak direct kassavoordeel bij bouwmarkten op boormachines, hout, verf en tuinmachines.',
        shop_name: 'Praxis',
        shop_slug: 'praxis',
        discount_text: '-20%',
        image_url: '/src/assets/images/dealyx_hero_tools_1798650629830.jpg',
        affiliate_url: 'https://www.praxis.nl',
        placement: 'hero',
        is_sponsored: false,
        is_active: true,
      },
      {
        id: 'cpn_home_hero_3',
        badge: 'HOT DEAL',
        title: 'Buitenseizoen: Bespaar tot 18% op kamado’s & buitenkeukens',
        subtitle: 'Start het barbecueseizoen voordelig met gecontroleerde acties en bundelvoordeel.',
        shop_name: 'Hornbach',
        shop_slug: 'hornbach',
        discount_text: 'Tot -18%',
        image_url: '/src/assets/images/dealyx_hero_bbq_1798650630512.jpg',
        affiliate_url: 'https://www.hornbach.nl',
        placement: 'hero',
        is_sponsored: false,
        is_active: true,
      },
      {
        id: 'hl-lighting-1',
        badge: 'Gesponsord',
        title: 'Slimme LED-tuinverlichting & gevelspots met €25,- voordeel',
        subtitle: 'Maak je tuin en oprit direct sfeervol en energiezuinig met betrouwbare buitenlampen.',
        shop_name: 'Karwei',
        shop_slug: 'karwei',
        discount_text: '€25,-',
        image_url: '/src/assets/images/dealyx_sponsor_lighting_1798650629454.jpg',
        affiliate_url: 'https://www.karwei.nl',
        placement: 'highlight',
        is_sponsored: true,
        is_active: true,
      },
      {
        id: 'hl-energy-2',
        badge: 'Gesponsord',
        title: 'Duurzaam wonen: Tot €110,- korting op smart energy & powerstations',
        subtitle: 'Verlaag je energiekosten met slimme thermostaten en draagbare zonne-energie bundels.',
        shop_name: 'Allpowers',
        shop_slug: 'allpowers',
        discount_text: 'Tot €110,-',
        image_url: '/src/assets/images/dealyx_sponsor_energy_1798650630166.jpg',
        affiliate_url: 'https://www.allpowers.eu',
        placement: 'highlight',
        is_sponsored: true,
        is_active: true,
      },
    ],
    cpn_blog_posts: [
      {
        id: 'dblog-loungesets',
        title: 'Loungeset kopen met korting: de beste timing & slimme codes',
        slug: 'loungeset-kopen-met-korting',
        category_label: 'TUINMEUBELEN',
        excerpt: 'Wanneer dalen loungesets het sterkst in prijs en hoe stapel je seizoenskorting met een geverifieerde kortingscode?',
        content_mdx_or_html:
          '## Slim besparen op je nieuwe loungeset\n\nLoungesets van aluminium of teakhout zijn een investering voor jaren. Met de juiste timing en een gecontroleerde kortingscode bespaar je eenvoudig €100,- tot €250,-.\n\n### 3 bewezen bespaartips\n- Koop vroeg in het voorjaar of tijdens de nazomersale in augustus.\n- Vergelijk procentuele codes (-15%) met vaste euro-vouchers (€50,-).\n- Let op gratis drempelbezorging en afhaalvoordeel in de showroom.',
        cover_image_url: '/src/assets/images/product_hartman_lounge_1798561860432.jpg',
        published_at: '2026-12-18',
        meta_title: 'Loungeset kopen met korting | Dealyx Bespaartips',
        meta_description: 'Ontdek wanneer loungesets het voordeligst zijn en hoe je kortingscodes slim inzet.',
        is_published: true,
      },
      {
        id: 'dblog-robotmaaiers',
        title: 'Robotmaaier of grasmaaier: zo bespaar je op tuinonderhoud',
        slug: 'besparen-op-robotmaaier-en-grasmaaier',
        category_label: 'TUIN & GEREEDSCHAP',
        excerpt: 'Van keuzekorting bij de bouwmarkt tot bundeldeals met installatieset: haal meer uit je tuinbudget zonder in te leveren op kwaliteit.',
        content_mdx_or_html:
          '## De slimste keuze voor jouw gazon\n\nEen robotmaaier scheelt wekelijks tijd, terwijl een accumaaier ideaal is voor kleinere stadstuinen. Met tijdelijke keuzekorting-codes en seizoensdeals betaal je nooit de volle adviesprijs.\n\n### Handige checklist vóór je bestelt\n- Kies altijd een model met 20% extra maaicapaciteit.\n- Check of begrenzingsdraad en laadstation standaard zijn inbegrepen.\n- Gebruik een geverifieerde bouwmarktcode voor directe kassakorting.',
        cover_image_url: '/src/assets/images/product_bosch_mower_1798561859810.jpg',
        published_at: '2026-12-12',
        meta_title: 'Besparen op robotmaaiers | Dealyx Bespaartips',
        meta_description: 'Tips voor extra korting op robotmaaiers, grasmaaiers en tuingereedschap.',
        is_published: true,
      },
      {
        id: 'dblog-energie-wonen',
        title: 'Energiezuinig wonen: 6 upgrades die zichzelf snel terugverdienen',
        slug: 'energiezuinig-wonen-slimme-upgrades',
        category_label: 'SMART HOME & ENERGIE',
        excerpt: 'Van slimme thermostaten en LED-buitenverlichting tot draagbare powerstations: zo pak je direct korting op duurzame upgrades.',
        content_mdx_or_html:
          '## Minder energiekosten met slimme aanpassingen\n\nKleine verbeteringen in huis leveren jaarlijks honderden euro’s besparing op. Combineer slimme thermostaten, tochtstrips en energiezuinige LED-verlichting met actuele kortingscodes.\n\n### Direct starten\n- Vervang halogeen buitenlampen door warmwitte LED-spots met schemersensor.\n- Profiteer van bundelvoordeel bij draagbare powerstations en zonnepanelen.\n- Controleer altijd of er een cashback-actie loopt bij de fabrikant.',
        cover_image_url: '/src/assets/images/product_garden_lamp_1798561861269.jpg',
        published_at: '2026-12-05',
        meta_title: 'Energiezuinig wonen met korting | Dealyx Bespaartips',
        meta_description: 'Bespaar dubbel op smart home en duurzame upgrades voor huis en tuin.',
        is_published: true,
      },
    ],
    cpn_newsletter_subscribers: [],
    cpn_pages: [
      {
        id: 'cpn-page-over-ons',
        title: 'Over Dealyx',
        slug: 'over-ons',
        content_mdx_or_html:
          '## Over Dealyx\n\nDealyx is hét onafhankelijke Nederlandse kortingsplatform voor **Wonen & Tuin**. Elke dag verzamelen en controleren wij kortingscodes, vouchercodes en directe deals bij vertrouwde bouwmarkten, tuinwinkels en woonwebshops.\n\n### Onze belofte\n- 100% gratis en zonder verplicht account.\n- Dagelijks handmatig gecontroleerd op geldigheid en voorwaarden.\n- Transparante vermelding van gesponsorde posities.',
        meta_title: 'Over Dealyx | Kortingscodes voor Wonen & Tuin',
        meta_description: 'Lees hoe Dealyx dagelijks Nederlandse kortingscodes controleert.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
      {
        id: 'cpn-page-privacybeleid',
        title: 'Privacybeleid',
        slug: 'privacybeleid',
        content_mdx_or_html:
          '## Privacybeleid Dealyx\n\nWij respecteren jouw privacy en verwerken persoonsgegevens uitsluitend conform de Algemene Verordening Gegevensbescherming (AVG).\n\n### Nieuwsbrief\nJe e-mailadres wordt alleen opgeslagen wanneer je daar expliciet toestemming voor geeft via het aanmeldformulier. Je kunt je op elk moment eenvoudig afmelden.',
        meta_title: 'Privacybeleid | Dealyx',
        meta_description: 'Informatie over gegevensbescherming en AVG bij Dealyx.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
      {
        id: 'cpn-page-cookieverklaring',
        title: 'Cookieverklaring',
        slug: 'cookieverklaring',
        content_mdx_or_html:
          '## Cookieverklaring\n\nDealyx gebruikt functionele cookies en lokale opslag om de website soepel te laten werken, bijvoorbeeld voor het onthouden van jouw recente voorkeuren en stemmen op werkende codes.\n\n### Affiliate tracking\nWanneer je via een knop naar een aangesloten webshop gaat, kan een partnercookie worden geplaatst om de doorverwijzing correct te registreren.',
        meta_title: 'Cookieverklaring | Dealyx',
        meta_description: 'Lees welke cookies Dealyx gebruikt en hoe affiliate tracking werkt.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
      {
        id: 'cpn-page-affiliate-verklaring',
        title: 'Affiliate-verklaring',
        slug: 'affiliate-verklaring',
        content_mdx_or_html:
          '## Affiliate-verklaring\n\nDealyx is gratis te gebruiken voor consumenten. Wanneer je via een link of knop op Dealyx een aankoop doet bij een partnerwinkel, ontvangen wij mogelijk een kleine vergoeding.\n\n### Geen extra kosten\nVoor jou als koper verandert de prijs nooit. Gesponsorde plaatsingen worden altijd duidelijk gelabeld met **Gesponsord** en voorzien van het kenmerk `rel="sponsored nofollow"`.',
        meta_title: 'Affiliate-verklaring | Dealyx',
        meta_description: 'Volledige transparantie over affiliate links en gesponsorde deals op Dealyx.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
      {
        id: 'cpn-page-contact',
        title: 'Contact',
        slug: 'contact',
        content_mdx_or_html:
          '## Contact opnemen met Dealyx\n\nHeb je een nieuwe kortingscode gespot, werkt een actie niet meer of wil je samenwerken als webshop in Wonen & Tuin?\n\n### Redactie & Partners\n- E-mail: redactie@dealyx.nl\n- Reactietijd: binnen 1–2 werkdagen.',
        meta_title: 'Contact | Dealyx',
        meta_description: 'Neem contact op met de Dealyx redactie voor tips of samenwerkingen.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
      {
        id: 'cpn-page-bedrijven',
        title: 'Alle bedrijven & winkels',
        slug: 'bedrijven',
        content_mdx_or_html:
          '## Besparen bij betrouwbare Nederlandse webshops\n\nOp Dealyx bundelen wij actuele kortingscodes, vouchercodes en directe aanbiedingen van bekende Nederlandse woon-, tuin- en kluswinkels. Met het alfabetische **A–Z overzicht** en de zoekbalk vind je binnen enkele seconden jouw favoriete winkel.\n\n### Hoe controleren wij aangesloten bedrijven?\n- Elke winkelpagina toont alleen gecontroleerde en actuele kortingen.\n- We vermelden duidelijke voorwaarden zoals minimale bestelwaarde en geldigheidsdatum.\n- Alle deals en kortingscodes op Dealyx.nl zijn 100% gratis te gebruiken.',
        meta_title: 'Alle bedrijven & winkels A–Z | Kortingscodes op Dealyx',
        meta_description:
          'Ontdek alle aangesloten Nederlandse winkels en merken van A tot Z. Vergelijk actieve kortingscodes, deals en bespaar direct op Wonen & Tuin.',
        is_published: true,
        updated_at: daysAgoIso(2),
      },
      {
        id: 'cpn-page-speciale-aanbiedingen',
        title: 'Speciale aanbiedingen',
        slug: 'speciale-aanbiedingen',
        content_mdx_or_html:
          '## Seizoensacties en tijdelijke topdeals\n\nElk seizoen biedt nieuwe kansen om slim te besparen: van voorjaarsacties op loungesets en tuinverlichting tot scherpe aanbiedingen op gereedschap, barbecues en interieur. Op deze pagina verzamelt de redactie van **Dealyx** de beste tijdelijke deals van verschillende topmerken.\n\n### Tips voor seizoensvoordeel\n- Combineer een directe webshopkorting met een geverifieerde kortingscode.\n- Filter eenvoudig op categorie of exclusieve codes voor het snelste resultaat.\n- Controleer altijd de afloopdatum zodat je geen populaire actie mist.',
        meta_title: 'Speciale aanbiedingen & seizoensdeals | Dealyx',
        meta_description:
          'Bekijk de heetste seizoensaanbiedingen en tijdelijke topdeals bij Nederlandse webshops. Filter op categorie en pak direct het hoogste voordeel.',
        is_published: true,
        updated_at: daysAgoIso(2),
      },
      {
        id: 'cpn-page-categorieen',
        title: 'Alle categorieën',
        slug: 'categorieen',
        content_mdx_or_html:
          '## Kortingscodes overzichtelijk per categorie\n\nOf je nu je tuin opnieuw inricht, aan het klussen bent of op zoek bent naar slimme energiebesparende oplossingen: per categorie zie je direct welke winkels de hoogste korting bieden. Klik op een categorie om alle bijbehorende kortingscodes en deals te bekijken.\n\n### Waarom zoeken per categorie?\n- Vergelijk aanbiedingen van meerdere winkels in één duidelijk overzicht.\n- Ontdek snel nieuwe alternatieve shops met scherpe acties.\n- Ideaal tijdens verhuizing, verbouwing of seizoenswissels.',
        meta_title: 'Alle categorieën met kortingscodes | Dealyx',
        meta_description:
          'Blader door alle Wonen & Tuin categorieën op Dealyx.nl. Vind per categorie direct geverifieerde kortingscodes en actuele aanbiedingen.',
        is_published: true,
        updated_at: daysAgoIso(2),
      },
    ],
    cpn_import_jobs: [],
  };
}

let cachedDb: DualDatabaseSchema | null = null;

export function loadDb(): DualDatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDirs();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as DualDatabaseSchema;
      if (process.env.ADMIN_PASSWORD) {
        const username = process.env.ADMIN_USERNAME?.trim() || 'shahzaib';
        const existingAdmin = parsed.admin_users.find((u) => u.username === username);
        if (!existingAdmin) {
          parsed.admin_users.push({
            id: 'admin-env',
            username,
            password_hash: hashPassword(process.env.ADMIN_PASSWORD),
            role: 'super_admin',
            created_at: nowIso(),
            updated_at: nowIso(),
          });
        }
      }
      parsed.cpn_sponsored_offers = parsed.cpn_sponsored_offers ?? [];
      parsed.cpn_blog_posts = parsed.cpn_blog_posts ?? [];
      parsed.cpn_newsletter_subscribers = parsed.cpn_newsletter_subscribers ?? [];
      parsed.cpn_pages = parsed.cpn_pages ?? [];
      const requiredHubPages = [
        {
          id: 'cpn-page-bedrijven',
          title: 'Alle bedrijven & winkels',
          slug: 'bedrijven',
          content_mdx_or_html:
            '## Besparen bij betrouwbare Nederlandse webshops\n\nOp Dealyx bundelen wij actuele kortingscodes, vouchercodes en directe aanbiedingen van bekende Nederlandse woon-, tuin- en kluswinkels. Met het alfabetische **A–Z overzicht** en de zoekbalk vind je binnen enkele seconden jouw favoriete winkel.\n\n### Hoe controleren wij aangesloten bedrijven?\n- Elke winkelpagina toont alleen gecontroleerde en actuele kortingen.\n- We vermelden duidelijke voorwaarden zoals minimale bestelwaarde en geldigheidsdatum.\n- Alle deals en kortingscodes op Dealyx.nl zijn 100% gratis te gebruiken.',
          meta_title: 'Alle bedrijven & winkels A–Z | Kortingscodes op Dealyx',
          meta_description:
            'Ontdek alle aangesloten Nederlandse winkels en merken van A tot Z. Vergelijk actieve kortingscodes, deals en bespaar direct op Wonen & Tuin.',
          is_published: true,
          updated_at: nowIso(),
        },
        {
          id: 'cpn-page-speciale-aanbiedingen',
          title: 'Speciale aanbiedingen',
          slug: 'speciale-aanbiedingen',
          content_mdx_or_html:
            '## Seizoensacties en tijdelijke topdeals\n\nElk seizoen biedt nieuwe kansen om slim te besparen: van voorjaarsacties op loungesets en tuinverlichting tot scherpe aanbiedingen op gereedschap, barbecues en interieur. Op deze pagina verzamelt de redactie van **Dealyx** de beste tijdelijke deals van verschillende topmerken.\n\n### Tips voor seizoensvoordeel\n- Combineer een directe webshopkorting met een geverifieerde kortingscode.\n- Filter eenvoudig op categorie of exclusieve codes voor het snelste resultaat.\n- Controleer altijd de afloopdatum zodat je geen populaire actie mist.',
          meta_title: 'Speciale aanbiedingen & seizoensdeals | Dealyx',
          meta_description:
            'Bekijk de heetste seizoensaanbiedingen en tijdelijke topdeals bij Nederlandse webshops. Filter op categorie en pak direct het hoogste voordeel.',
          is_published: true,
          updated_at: nowIso(),
        },
        {
          id: 'cpn-page-categorieen',
          title: 'Alle categorieën',
          slug: 'categorieen',
          content_mdx_or_html:
            '## Kortingscodes overzichtelijk per categorie\n\nOf je nu je tuin opnieuw inricht, aan het klussen bent of op zoek bent naar slimme energiebesparende oplossingen: per categorie zie je direct welke winkels de hoogste korting bieden. Klik op een categorie om alle bijbehorende kortingscodes en deals te bekijken.\n\n### Waarom zoeken per categorie?\n- Vergelijk aanbiedingen van meerdere winkels in één duidelijk overzicht.\n- Ontdek snel nieuwe alternatieve shops met scherpe acties.\n- Ideaal tijdens verhuizing, verbouwing of seizoenswissels.',
          meta_title: 'Alle categorieën met kortingscodes | Dealyx',
          meta_description:
            'Blader door alle Wonen & Tuin categorieën op Dealyx.nl. Vind per categorie direct geverifieerde kortingscodes en actuele aanbiedingen.',
          is_published: true,
          updated_at: nowIso(),
        },
      ];
      let hubsAdded = false;
      for (const hub of requiredHubPages) {
        if (!parsed.cpn_pages.some((p) => p.slug === hub.slug)) {
          parsed.cpn_pages.push(hub);
          hubsAdded = true;
        }
      }
      // One-time migration: replace legacy flat cmp_categories with 3 Home & Garden parents (Indoor, Outdoor, Dining & Kitchen) + subcategories
      const LEGACY_CMP_CAT_IDS = new Set([
        'cat-tuinmeubelen',
        'cat-loungesets',
        'cat-grasmaaiers',
        'cat-robotmaaiers',
        'cat-barbecues',
        'cat-wonen',
        'cat-verlichting',
        'cat-smarthome',
        'cat-keuken',
        'cat-klus',
      ]);
      const LEGACY_TO_NEW_MAP: Record<string, string> = {
        'cat-tuinmeubelen': 'cat-outdoor-tuinmeubelen',
        'cat-loungesets': 'cat-outdoor-tuinmeubelen',
        'cat-grasmaaiers': 'cat-outdoor-grasmaaiers',
        'cat-robotmaaiers': 'cat-outdoor-grasmaaiers',
        'cat-barbecues': 'cat-outdoor-barbecues',
        'cat-wonen': 'cat-indoor-meubels',
        'cat-verlichting': 'cat-outdoor-buitenverlichting',
        'cat-smarthome': 'cat-indoor-smarthome',
        'cat-keuken': 'cat-dk-apparatuur',
        'cat-klus': 'cat-outdoor-gereedschap',
      };
      let cmpMigrated = false;
      const hasLegacyCats = (parsed.cmp_categories ?? []).some((c) => LEGACY_CMP_CAT_IDS.has(c.id));
      if (hasLegacyCats || !parsed.cmp_categories?.some((c) => c.id === 'cat-indoor' || c.id === 'cat-outdoor' || c.id === 'cat-dining-kitchen')) {
        const freshSeed = createInitialSeed();
        parsed.cmp_categories = freshSeed.cmp_categories;
        const validIds = new Set(parsed.cmp_categories.map((c) => c.id));
        const parentOf = new Map(parsed.cmp_categories.map((c) => [c.id, c.parent_id]));
        for (const prod of parsed.cmp_products ?? []) {
          const mappedPrimary = LEGACY_TO_NEW_MAP[prod.primary_category_id] ?? prod.primary_category_id;
          prod.primary_category_id = validIds.has(mappedPrimary)
            ? mappedPrimary
            : 'cat-outdoor-tuinmeubelen';
          const nextIds = new Set<string>([prod.primary_category_id]);
          const primParent = parentOf.get(prod.primary_category_id);
          if (primParent) nextIds.add(primParent);
          for (const oldId of prod.category_ids ?? []) {
            const mapped = LEGACY_TO_NEW_MAP[oldId] ?? oldId;
            if (validIds.has(mapped)) {
              nextIds.add(mapped);
              const pId = parentOf.get(mapped);
              if (pId) nextIds.add(pId);
            }
          }
          prod.category_ids = Array.from(nextIds);
        }
        for (const post of parsed.cmp_blog_posts ?? []) {
          if (post.category_id) {
            const mapped = LEGACY_TO_NEW_MAP[post.category_id] ?? post.category_id;
            post.category_id = validIds.has(mapped) ? mapped : 'cat-outdoor';
          }
        }
        cmpMigrated = true;
      }
      cachedDb = parsed;
      if (hubsAdded || cmpMigrated) {
        try {
          saveDb(parsed);
        } catch {
          // keep in memory even if filesystem is read-only
        }
      }
      return parsed;
    } catch (err) {
      console.error('Failed to read dual store file, recreating seed:', err);
    }
  }
  const seeded = createInitialSeed();
  saveDb(seeded);
  return seeded;
}

let onSaveHook: ((data: DualDatabaseSchema) => void) | null = null;

export function registerOnSaveHook(hook: (data: DualDatabaseSchema) => void): void {
  onSaveHook = hook;
}

export function saveDb(data: DualDatabaseSchema): void {
  ensureDirs();
  const tmpFile = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
  cachedDb = data;
  if (onSaveHook) onSaveHook(data);
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}

export function recordPathRedirect(
  db: DualDatabaseSchema,
  module: RedirectModule,
  oldPath: string,
  newPath: string,
): void {
  if (!oldPath || !newPath || oldPath === newPath) return;
  const existingIdx = db.slug_redirects.findIndex(
    (r) => r.module === module && r.old_path === oldPath,
  );
  if (existingIdx !== -1) {
    db.slug_redirects[existingIdx].new_path = newPath;
  } else {
    db.slug_redirects.unshift({
      id: newId('redir'),
      module,
      old_path: oldPath,
      new_path: newPath,
      created_at: nowIso(),
    });
  }
  // Flatten chains pointing to oldPath within the same module
  for (const r of db.slug_redirects) {
    if (r.module === module && r.new_path === oldPath) {
      r.new_path = newPath;
    }
  }
}

export function recalculateProductPrice(db: DualDatabaseSchema, productId: string): void {
  const product = db.cmp_products.find((p) => p.id === productId);
  if (!product) return;
  const offers = db.cmp_product_offers.filter(
    (o) => o.product_id === productId && o.availability_status !== 'out_of_stock',
  );
  if (offers.length === 0) return;
  const lowestTotal = Math.min(...offers.map((o) => o.price_eur + o.shipping_cost_eur));
  const highestOld = Math.max(
    product.original_price_eur || 0,
    ...offers.map((o) => o.old_price_eur ?? o.price_eur),
  );
  product.lowest_price_eur = Math.round(lowestTotal * 100) / 100;
  product.original_price_eur = Math.round(Math.max(highestOld, lowestTotal) * 100) / 100;
  product.updated_at = nowIso();
}

export function ensureUniqueSlug(
  existingSlugs: Set<string>,
  desired: string,
  fallbackBase: string,
): string {
  const base = slugifyNl(desired || fallbackBase) || 'item';
  let candidate = base;
  let counter = 2;
  while (existingSlugs.has(candidate)) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}
