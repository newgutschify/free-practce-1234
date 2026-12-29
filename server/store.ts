import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { hashPassword, slugifyNl } from './security.ts';
import type { DatabaseSchema, RedirectEntityType } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.resolve(DATA_DIR, 'htv-store.json');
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

function createInitialSeed(): DatabaseSchema {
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
    categories: [
      {
        id: 'cat-tuinmeubelen',
        name_nl: 'Tuinmeubelen',
        slug: 'tuinmeubelen',
        parent_id: null,
        description_nl: 'Loungesets, tuinstoelen, parasols en tuintafels voor elk Nederlands terras.',
        icon_name: 'Armchair',
        meta_title: 'Tuinmeubelen vergelijken | HuisTuinVergelijk.nl',
        meta_description: 'Vergelijk realtime prijzen van tuinmeubelen en loungesets bij top webshops.',
        sort_order: 1,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cat-loungesets',
        name_nl: 'Loungesets',
        slug: 'loungesets',
        parent_id: 'cat-tuinmeubelen',
        description_nl: 'Aluminium, wicker en teakhouten loungesets in elke opstelling.',
        icon_name: 'Armchair',
        meta_title: 'Loungesets vergelijken | HuisTuinVergelijk.nl',
        meta_description: 'Vind direct de laagste prijs op 4-delige en hoek loungesets.',
        sort_order: 1,
        is_active: true,
        created_at: daysAgoIso(55),
      },
      {
        id: 'cat-grasmaaiers',
        name_nl: 'Grasmaaiers & Gereedschap',
        slug: 'grasmaaiers-gereedschap',
        parent_id: null,
        description_nl: 'Robotmaaiers, grasmaaiers, heggenscharen en tuingereedschap.',
        icon_name: 'Scissors',
        meta_title: 'Grasmaaiers & Gereedschap | HuisTuinVergelijk.nl',
        meta_description: 'Vergelijk Bosch, Gardena en Worx robotmaaiers tegen de laagste prijs.',
        sort_order: 2,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cat-robotmaaiers',
        name_nl: 'Robotmaaiers',
        slug: 'robotmaaiers',
        parent_id: 'cat-grasmaaiers',
        description_nl: 'Slimme robotmaaiers met app-bediening en navigatie.',
        icon_name: 'Scissors',
        meta_title: 'Robotmaaiers vergelijken | HuisTuinVergelijk.nl',
        meta_description: 'Bespaar tot €180,- op robotmaaiers bij Bol.com, Coolblue en Praxis.',
        sort_order: 1,
        is_active: true,
        created_at: daysAgoIso(50),
      },
      {
        id: 'cat-barbecues',
        name_nl: 'Barbecues & Buiten',
        slug: 'barbecues-buiten',
        parent_id: null,
        description_nl: 'Houtskoolbarbecues, gasbarbecues en kamado grills.',
        icon_name: 'Flame',
        meta_title: 'Barbecues vergelijken | HuisTuinVergelijk.nl',
        meta_description: 'Vergelijk Weber en kamado barbecues voor het beste buitenseizoen.',
        sort_order: 3,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cat-wonen',
        name_nl: 'Wonen & Meubels',
        slug: 'wonen-meubels',
        parent_id: null,
        description_nl: 'Banken, kasten, stoelen en woonaccessoires voor binnen.',
        icon_name: 'Sofa',
        meta_title: 'Wonen & Meubels | HuisTuinVergelijk.nl',
        meta_description: 'Bespaar op binnenmeubels van FonQ, Leen Bakker en Karwei.',
        sort_order: 4,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cat-verlichting',
        name_nl: 'Verlichting',
        slug: 'verlichting',
        parent_id: null,
        description_nl: 'Slimme tuinverlichting, wandlampen en sfeerverlichting.',
        icon_name: 'Lamp',
        meta_title: 'Verlichting vergelijken | HuisTuinVergelijk.nl',
        meta_description: 'Vergelijk Philips Hue en energiezuinige LED buitenlampen.',
        sort_order: 5,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cat-smarthome',
        name_nl: 'Smart Home & Energie',
        slug: 'smart-home-energie',
        parent_id: null,
        description_nl: 'Slimme thermostaten, sensoren en energiebesparing.',
        icon_name: 'Cpu',
        meta_title: 'Smart Home & Energie | HuisTuinVergelijk.nl',
        meta_description: 'Slimmer wonen tegen de laagste prijs.',
        sort_order: 6,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cat-keuken',
        name_nl: 'Keuken & Huishouden',
        slug: 'keuken-huishouden',
        parent_id: null,
        description_nl: 'Koffiemachines, koken en huishoudelijke apparaten.',
        icon_name: 'UtensilsCrossed',
        meta_title: 'Keuken & Huishouden | HuisTuinVergelijk.nl',
        meta_description: 'Vergelijk keukenapparatuur van betrouwbare webshops.',
        sort_order: 7,
        is_active: true,
        created_at: daysAgoIso(60),
      },
      {
        id: 'cat-klus',
        name_nl: 'Klus & Bouwmarkt',
        slug: 'klus-bouwmarkt',
        parent_id: null,
        description_nl: 'Hogedrukreinigers, accugereedschap en bouwmarktdeals.',
        icon_name: 'Hammer',
        meta_title: 'Klus & Bouwmarkt | HuisTuinVergelijk.nl',
        meta_description: 'Vergelijk Praxis, Hornbach, Gamma en Karwei op totaalprijs.',
        sort_order: 8,
        is_active: true,
        created_at: daysAgoIso(60),
      },
    ],
    merchants: [
      { id: 'bol', name: 'Bol.com', slug: 'bol', logo_url: null, affiliate_network: 'awin', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.8, created_at: daysAgoIso(90) },
      { id: 'coolblue', name: 'Coolblue', slug: 'coolblue', logo_url: null, affiliate_network: 'awin', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.9, created_at: daysAgoIso(90) },
      { id: 'praxis', name: 'Praxis', slug: 'praxis', logo_url: null, affiliate_network: 'tradetracker', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.5, created_at: daysAgoIso(90) },
      { id: 'hornbach', name: 'Hornbach', slug: 'hornbach', logo_url: null, affiliate_network: 'awin', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.7, created_at: daysAgoIso(90) },
      { id: 'gamma', name: 'Gamma', slug: 'gamma', logo_url: null, affiliate_network: 'daisycon', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.4, created_at: daysAgoIso(90) },
      { id: 'karwei', name: 'Karwei', slug: 'karwei', logo_url: null, affiliate_network: 'daisycon', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.5, created_at: daysAgoIso(90) },
      { id: 'fonq', name: 'FonQ', slug: 'fonq', logo_url: null, affiliate_network: 'awin', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.6, created_at: daysAgoIso(90) },
      { id: 'leenbakker', name: 'Leen Bakker', slug: 'leenbakker', logo_url: null, affiliate_network: 'tradetracker', default_tracking_params: 'utm_source=htv', is_trusted_nl: true, rating: 4.3, created_at: daysAgoIso(90) },
    ],
    products: [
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
        primary_category_id: 'cat-grasmaaiers',
        category_ids: ['cat-grasmaaiers', 'cat-robotmaaiers'],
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
        primary_category_id: 'cat-barbecues',
        category_ids: ['cat-barbecues'],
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
        primary_category_id: 'cat-tuinmeubelen',
        category_ids: ['cat-tuinmeubelen', 'cat-loungesets'],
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
        primary_category_id: 'cat-klus',
        category_ids: ['cat-klus'],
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
        primary_category_id: 'cat-verlichting',
        category_ids: ['cat-verlichting', 'cat-smarthome'],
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
    product_offers: [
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
    price_history: [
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
    coupons: [
      {
        id: 'bol-tuin-10',
        merchant_id: 'bol',
        title_nl: '10% extra korting op alle tuinmeubelen',
        description_nl: 'Geldig op loungesets, tuinstoelen, parasols en tuintafels van geselecteerde topmerken.',
        code: 'TUINZOMER10',
        discount_label: '10% KORTING',
        min_spend_eur: 150,
        affiliate_url: 'https://www.bol.com',
        category_id: 'cat-tuinmeubelen',
        verified_at: nowIso(),
        expires_at: '2027-08-31',
        is_active: true,
        used_count: 1428,
        success_rate: 98,
        terms: ['Geldig op deelnemende tuinmeubelen verkocht door Bol.com.', 'Niet combineerbaar met andere kortingscodes.'],
        created_at: daysAgoIso(14),
      },
      {
        id: 'praxis-20-euro',
        merchant_id: 'praxis',
        title_nl: '€20,- korting bij besteding vanaf €100',
        description_nl: 'Exclusieve bouwmarkt-voucher voor klusbenodigdheden, verf, laminaat en tuinhout.',
        code: 'PRAXIS20HTV',
        discount_label: '€20,- VOORDEEL',
        min_spend_eur: 100,
        affiliate_url: 'https://www.praxis.nl',
        category_id: 'cat-klus',
        verified_at: nowIso(),
        expires_at: '2027-09-15',
        is_active: true,
        used_count: 984,
        success_rate: 96,
        terms: ['Enkel geldig op online bestellingen via Praxis.nl.', 'Uitgezonderd cadeaubonnen.'],
        created_at: daysAgoIso(12),
      },
      {
        id: 'hornbach-15-tuin',
        merchant_id: 'hornbach',
        title_nl: '15% korting op tuingereedschap & bewatering',
        description_nl: 'Bespaar direct op tuinslangen, sproeisystemen, snoeischaren en accugereedschap.',
        code: 'HORNBACH15G',
        discount_label: '15% KORTING',
        min_spend_eur: null,
        affiliate_url: 'https://www.hornbach.nl',
        category_id: 'cat-grasmaaiers',
        verified_at: nowIso(),
        expires_at: '2027-09-30',
        is_active: true,
        used_count: 642,
        success_rate: 95,
        terms: ['Geldig op het gehele bewaterings- en handgereedschap assortiment.'],
        created_at: daysAgoIso(8),
      },
      {
        id: 'coolblue-robot-150',
        merchant_id: 'coolblue',
        title_nl: 'Tot €150 korting op geselecteerde robotmaaiers',
        description_nl: 'Geen code nodig: de korting wordt automatisch verrekend op Bosch, Gardena en Worx.',
        code: null,
        discount_label: 'TOT €150,-',
        min_spend_eur: null,
        affiliate_url: 'https://www.coolblue.nl',
        category_id: 'cat-grasmaaiers',
        verified_at: nowIso(),
        expires_at: null,
        is_active: true,
        used_count: 2105,
        success_rate: 99,
        terms: ['Directe kassakorting zonder aparte actiecode.', 'Inclusief gratis bezorging morgen.'],
        created_at: daysAgoIso(5),
      },
    ],
    import_jobs: [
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
    cms_pages: [
      {
        id: 'page-over-ons',
        title_nl: 'Over ons',
        slug: 'over-ons',
        content_mdx_or_html:
          '## Onafhankelijk vergelijken voor Huis & Tuin\n\nHuisTuinVergelijk.nl helpt Nederlandse huishoudens elke dag besparen op tuinmeubelen, robotmaaiers, barbecues en klusgereedschap.\n\n### Onze missie\nWij combineren actuele prijzen van ruim 150 Nederlandse bouwmarkten en webshops met handmatig gecontroleerde kortingscodes. Zo betaal je nooit meer te veel.',
        meta_title: 'Over ons | HuisTuinVergelijk.nl',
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
        meta_title: 'Hoe wij vergelijken | HuisTuinVergelijk.nl',
        meta_description: 'Ontdek hoe wij prijzen, voorraad en kortingscodes controleren.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
      {
        id: 'page-privacy',
        title_nl: 'Privacybeleid',
        slug: 'privacybeleid',
        content_mdx_or_html:
          '## Jouw privacy staat voorop\n\nHuisTuinVergelijk.nl verkoopt geen persoonsgegevens aan derden. Favorieten en lokale prijsalerts worden uitsluitend opgeslagen om jouw gebruikerservaring te verbeteren.',
        meta_title: 'Privacybeleid | HuisTuinVergelijk.nl',
        meta_description: 'Lees hoe HuisTuinVergelijk.nl omgaat met privacy en gegevens.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
      {
        id: 'page-affiliate',
        title_nl: 'Affiliate disclosure',
        slug: 'affiliate-disclosure',
        content_mdx_or_html:
          '## Hoe HuisTuinVergelijk.nl gratis blijft\n\nWanneer je via onze knop naar een winkel gaat en een aankoop doet, ontvangen wij mogelijk een kleine vergoeding van de winkel. Dit kost jou niets extra en beïnvloedt onze rangschikking op laagste totaalprijs niet.',
        meta_title: 'Affiliate disclosure | HuisTuinVergelijk.nl',
        meta_description: 'Transparantie over affiliate links en onafhankelijkheid.',
        is_published: true,
        updated_at: daysAgoIso(10),
      },
    ],
    blog_posts: [
      {
        id: 'blog-robotmaaiers-2026',
        title_nl: 'Beste robotmaaiers 2026: koopgids voor elke tuin',
        slug: 'beste-robotmaaiers-2026',
        excerpt_nl: 'Waar let je op bij het kiezen van een robotmaaier? Wij vergelijken gazongrootte, geluidsniveau, app-functies en de scherpste actuele prijzen.',
        content_mdx_or_html:
          '## Slim maaien begint bij het juiste oppervlak\n\nEen robotmaaier bespaart gemiddeld 2 uur per week in het maaiseizoen. Voor compacte Nederlandse stadstuinen tot 500 m² is een model met systematische baan-navigatie zoals LogiCut de snelste keuze.\n\n### Belangrijke keuzefactoren\n- Kies altijd een maaier met 20% overcapaciteit voor jouw gazon.\n- Let op geluidsniveau onder de 62 dB als je dicht op buren woont.\n- Vergelijk aanbiedingen inclusief installatieset en laadstation.\n\nBekijk hieronder onze geselecteerde topmodellen met directe prijsvergelijking.',
        cover_image_url: '/src/assets/images/hero_dutch_garden_1798561859604.jpg',
        category_id: 'cat-grasmaaiers',
        product_ids: ['bosch-indego-s500', 'karcher-k5-power-control'],
        meta_title: 'Beste robotmaaiers 2026 | HuisTuinVergelijk.nl',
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
        category_id: 'cat-tuinmeubelen',
        product_ids: ['hartman-sophie-loungeset', 'weber-master-touch-e5750', 'philips-hue-calla-set'],
        meta_title: 'Beste loungeset kiezen | HuisTuinVergelijk.nl',
        meta_description: 'Vergelijk materialen en actuele aanbiedingen voor duurzame loungesets.',
        status: 'draft',
        published_at: null,
        updated_at: daysAgoIso(1),
      },
    ],
    slug_redirects: [
      {
        id: 'redir-seed-1',
        entity_type: 'category',
        old_slug: 'tuin-loungesets',
        new_slug: 'tuinmeubelen',
        created_at: daysAgoIso(14),
      },
    ],
    affiliate_clicks: [],
  };
}

let cachedDb: DatabaseSchema | null = null;

export function loadDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDirs();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as DatabaseSchema;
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
      cachedDb = parsed;
      return parsed;
    } catch (err) {
      console.error('Failed to read store file, recreating seed:', err);
    }
  }
  const seeded = createInitialSeed();
  saveDb(seeded);
  return seeded;
}

export function saveDb(data: DatabaseSchema): void {
  ensureDirs();
  const tmpFile = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
  cachedDb = data;
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}

export function recordSlugRedirect(
  db: DatabaseSchema,
  entityType: RedirectEntityType,
  oldSlug: string,
  newSlug: string,
): void {
  if (!oldSlug || !newSlug || oldSlug === newSlug) return;
  const existingIdx = db.slug_redirects.findIndex(
    (r) => r.entity_type === entityType && r.old_slug === oldSlug,
  );
  if (existingIdx !== -1) {
    db.slug_redirects[existingIdx].new_slug = newSlug;
  } else {
    db.slug_redirects.unshift({
      id: newId('redir'),
      entity_type: entityType,
      old_slug: oldSlug,
      new_slug: newSlug,
      created_at: nowIso(),
    });
  }
  // Flatten chains pointing to oldSlug
  for (const r of db.slug_redirects) {
    if (r.entity_type === entityType && r.new_slug === oldSlug) {
      r.new_slug = newSlug;
    }
  }
}

export function recalculateProductPrice(db: DatabaseSchema, productId: string): void {
  const product = db.products.find((p) => p.id === productId);
  if (!product) return;
  const offers = db.product_offers.filter(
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
