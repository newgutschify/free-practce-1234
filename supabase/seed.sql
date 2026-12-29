-- HuisTuinVergelijk.nl — Idempotent Dutch Home & Garden Seed Data
-- Run after 0001_initial_schema.sql. Seed admin credentials via supabase/seed-admin.ts.

INSERT INTO public.categories (name_nl, slug, description_nl, icon_name, meta_title, meta_description, sort_order, is_active) VALUES
  ('Tuinmeubelen', 'tuinmeubelen', 'Loungesets, tuinstoelen en eettafels voor elk terras.', 'Armchair', 'Tuinmeubelen vergelijken | HuisTuinVergelijk.nl', 'Vergelijk actuele prijzen van tuinmeubelen en loungesets.', 1, TRUE),
  ('Grasmaaiers & Gereedschap', 'grasmaaiers-gereedschap', 'Robotmaaiers, grasmaaiers en snoeigereedschap.', 'Scissors', 'Grasmaaiers vergelijken | HuisTuinVergelijk.nl', 'Vind de laagste prijs voor robotmaaiers en tuingereedschap.', 2, TRUE),
  ('Barbecues & Buiten', 'barbecues-buiten', 'Houtskool, gas- en kamado barbecues.', 'Flame', 'Barbecues vergelijken | HuisTuinVergelijk.nl', 'Vergelijk Weber en kamado barbecues bij Nederlandse shops.', 3, TRUE),
  ('Wonen & Meubels', 'wonen-meubels', 'Banken, kasten en woonaccessoires.', 'Sofa', 'Wonen & Meubels | HuisTuinVergelijk.nl', 'Bespaar op binnenmeubels van Nederlandse woonwinkels.', 4, TRUE),
  ('Verlichting', 'verlichting', 'Binnen- en slimme buitenverlichting.', 'Lamp', 'Tuinverlichting & lampen | HuisTuinVergelijk.nl', 'Vergelijk Philips Hue en tuinverlichting.', 5, TRUE),
  ('Smart Home & Energie', 'smart-home-energie', 'Thermostaten, sensoren en zonne-energie.', 'Cpu', 'Smart Home vergelijken | HuisTuinVergelijk.nl', 'Slimmer wonen tegen de laagste prijs.', 6, TRUE),
  ('Keuken & Huishouden', 'keuken-huishouden', 'Koffie, koken en huishoudelijke apparaten.', 'UtensilsCrossed', 'Keuken & Huishouden | HuisTuinVergelijk.nl', 'Vergelijk keukenapparatuur en bespaar.', 7, TRUE),
  ('Klus & Bouwmarkt', 'klus-bouwmarkt', 'Hogedrukreinigers, boormachines en verf.', 'Hammer', 'Klus & Bouwmarkt | HuisTuinVergelijk.nl', 'Vergelijk bouwmarktdeals van Praxis, Gamma en Hornbach.', 8, TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.merchants (name, slug, affiliate_network, is_trusted_nl) VALUES
  ('Bol.com', 'bol', 'awin', TRUE),
  ('Coolblue', 'coolblue', 'awin', TRUE),
  ('Praxis', 'praxis', 'tradetracker', TRUE),
  ('Hornbach', 'hornbach', 'awin', TRUE),
  ('Gamma', 'gamma', 'daisycon', TRUE),
  ('Karwei', 'karwei', 'daisycon', TRUE),
  ('FonQ', 'fonq', 'awin', TRUE),
  ('Leen Bakker', 'leenbakker', 'tradetracker', TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.cms_pages (title_nl, slug, content_mdx_or_html, meta_title, meta_description, is_published) VALUES
  ('Over ons', 'over-ons', E'## Onafhankelijk vergelijken voor Huis & Tuin\n\nHuisTuinVergelijk.nl helpt Nederlandse huishoudens dagelijks besparen op tuinmeubelen, gereedschap, barbecues en wonen.', 'Over ons | HuisTuinVergelijk.nl', 'Lees meer over onze missie en onafhankelijke prijsvergelijking.', TRUE),
  ('Hoe wij vergelijken', 'hoe-wij-vergelijken', E'## Transparante rangschikking op totaalprijs\n\nWij rangschikken aanbiedingen op basis van productprijs plus verzendkosten.', 'Hoe wij vergelijken | HuisTuinVergelijk.nl', 'Ontdek hoe wij prijzen en kortingscodes controleren.', TRUE),
  ('Privacybeleid', 'privacybeleid', E'## Jouw privacy staat voorop\n\nWij verkopen geen persoonsgegevens aan derden.', 'Privacybeleid | HuisTuinVergelijk.nl', 'Lees ons privacybeleid.', TRUE),
  ('Affiliate disclosure', 'affiliate-disclosure', E'## Hoe wij gratis blijven\n\nBij een aankoop via een partnerlink ontvangen wij mogelijk een kleine vergoeding zonder extra kosten voor jou.', 'Affiliate disclosure | HuisTuinVergelijk.nl', 'Transparantie over affiliate links.', TRUE)
ON CONFLICT (slug) DO NOTHING;
