-- ============================================================================
-- DUAL-MODULE SEED DATA (Idempotent)
-- ZERO foreign keys between cmp_* (Comparison) and cpn_* (Gutscheine)
-- Admin account is seeded strictly via `npx tsx supabase/seed-admin.ts` using env vars
-- ============================================================================

-- PART 1: PRICE COMPARISON (cmp_*)
insert into public.cmp_categories (name_nl, slug, description_nl, icon_name, sort_order) values
  ('Tuinmeubelen', 'tuinmeubelen', 'Loungesets, tuinstoelen, parasols en tuintafels.', 'Armchair', 1),
  ('Grasmaaiers & Gereedschap', 'grasmaaiers-gereedschap', 'Robotmaaiers, grasmaaiers en tuingereedschap.', 'Scissors', 2),
  ('Barbecues & Buiten', 'barbecues-buiten', 'Houtskool-, gasbarbecues en kamado grills.', 'Flame', 3),
  ('Wonen & Meubels', 'wonen-meubels', 'Banken, kasten en woonaccessoires.', 'Sofa', 4),
  ('Verlichting', 'verlichting', 'Slimme tuinverlichting en buitenlampen.', 'Lamp', 5),
  ('Klus & Bouwmarkt', 'klus-bouwmarkt', 'Hogedrukreinigers en accugereedschap.', 'Hammer', 6)
on conflict (slug) do nothing;

insert into public.cmp_merchants (name, slug, affiliate_network, default_tracking_params, is_trusted_nl, rating) values
  ('Bol.com', 'bol', 'awin', 'utm_source=htv', true, 4.8),
  ('Coolblue', 'coolblue', 'awin', 'utm_source=htv', true, 4.9),
  ('Praxis', 'praxis', 'tradetracker', 'utm_source=htv', true, 4.5),
  ('Hornbach', 'hornbach', 'awin', 'utm_source=htv', true, 4.7),
  ('Gamma', 'gamma', 'daisycon', 'utm_source=htv', true, 4.4),
  ('Karwei', 'karwei', 'daisycon', 'utm_source=htv', true, 4.5),
  ('FonQ', 'fonq', 'awin', 'utm_source=htv', true, 4.6),
  ('Leen Bakker', 'leenbakker', 'tradetracker', 'utm_source=htv', true, 4.3)
on conflict (slug) do nothing;

insert into public.cmp_cms_pages (title_nl, slug, content_mdx_or_html, meta_title, meta_description, is_published) values
  ('Over ons', 'over-ons', '## Onafhankelijk vergelijken voor Huis & Tuin\n\nWij vergelijken dagelijks prijzen van erkende winkels.', 'Over ons | HuisTuinVergelijk.nl', 'Onafhankelijke prijsvergelijking voor Huis & Tuin.', true),
  ('Privacybeleid', 'privacybeleid', '## Jouw privacy staat voorop\n\nWij verkopen geen persoonsgegevens.', 'Privacybeleid | HuisTuinVergelijk.nl', 'Privacyverklaring.', true)
on conflict (slug) do nothing;

-- PART 2: STANDALONE COUPONS / GUTSCHEINE (cpn_*)
insert into public.cpn_brands (name, slug, website_url, affiliate_url, description, meta_title, is_featured, is_active) values
  ('Bol.com', 'bol-com', 'https://www.bol.com', 'https://www.bol.com', 'Aktuelle Gutscheine und Deals für Haus & Garten.', 'Bol.com Gutscheine', true, true),
  ('Coolblue', 'coolblue', 'https://www.coolblue.nl', 'https://www.coolblue.nl', 'Geprüfte Rabatte auf Haushalts- & Gartengeräte.', 'Coolblue Gutscheine', true, true),
  ('Praxis', 'praxis', 'https://www.praxis.nl', 'https://www.praxis.nl', 'Baumarkt-Rabattcodes für jedes Projekt.', 'Praxis Gutscheine', true, true),
  ('Hornbach', 'hornbach', 'https://www.hornbach.nl', 'https://www.hornbach.nl', 'Garten- und Werkzeug-Deals.', 'Hornbach Gutscheine', true, true),
  ('Gamma', 'gamma', 'https://www.gamma.nl', 'https://www.gamma.nl', 'Aktionscodes für Heimwerker.', 'Gamma Gutscheine', true, true),
  ('Karwei', 'karwei', 'https://www.karwei.nl', 'https://www.karwei.nl', 'Wohnen, Licht und Fensterdekoration günstiger.', 'Karwei Gutscheine', true, true)
on conflict (slug) do nothing;

insert into public.cpn_categories (name, slug, description, sort_order) values
  ('Haus & Garten', 'haus-und-garten', 'Gutscheine für Gartenmöbel, Grillen & Terrasse.', 1),
  ('Baumarkt & Werkzeug', 'baumarkt-werkzeug', 'Rabattcodes für Baumärkte & Heimwerker.', 2),
  ('Elektronik & Smart Home', 'elektronik-smart-home', 'Deals für Haushaltsgeräte & Mähroboter.', 3),
  ('Möbel & Wohnen', 'moebel-wohnen', 'Coupons für Möbel & Wohnaccessoires.', 4)
on conflict (slug) do nothing;

insert into public.cpn_pages (title, slug, content_mdx_or_html, meta_title, is_published) values
  ('Über uns', 'ueber-uns', '## Unabhängige Gutschein-Redaktion\n\nWir prüfen täglich Rabattcodes und Deals.', 'Über uns | GutscheinPortal', true),
  ('Datenschutz', 'datenschutz', '## Datenschutzhinweise\n\nDatensparsam und sicher.', 'Datenschutz | GutscheinPortal', true)
on conflict (slug) do nothing;
