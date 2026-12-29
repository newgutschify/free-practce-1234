import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { SafeRichText } from '../SafeRichText';
import { GutscheineDealModal } from './GutscheineDealModal';
import { GutscheineLayout } from './GutscheineLayout';
import type {
  GutscheinBrand,
  GutscheinCategory,
  GutscheinDeal,
  GutscheinPage,
} from './types';

interface GutscheineAppProps {
  pathname: string;
  onNavigate: (path: string) => void;
}

function DealCard({
  deal,
  onSelect,
  onBrandClick,
}: {
  deal: GutscheinDeal;
  onSelect: (deal: GutscheinDeal) => void;
  onBrandClick: (slug: string) => void;
}) {
  return (
    <article className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 transition-all hover:border-[#0A3761]/30 hover:shadow-md">
      {/* Discount badge block */}
      <button
        type="button"
        onClick={() => onBrandClick(deal.brand_slug)}
        className="sm:w-[132px] shrink-0 rounded-xl bg-[#FFF4EC] border border-[#FF6600]/20 px-3 py-4 text-center hover:bg-[#FF6600]/10 transition-colors"
      >
        <div className="text-[15px] font-extrabold text-[#C2410C] leading-tight">
          {deal.discount_badge}
        </div>
        <div className="mt-1 text-[11.5px] font-semibold text-[#0A3761] truncate">
          {deal.brand_name}
        </div>
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold">
          {deal.is_exclusive && (
            <span className="inline-flex items-center gap-1 rounded bg-[#0A3761] px-2 py-0.5 text-white">
              <Sparkles className="h-3 w-3" /> Exklusiv
            </span>
          )}
          {deal.verified_at && (
            <span className="inline-flex items-center gap-1 text-[#047857]">
              <ShieldCheck className="h-3.5 w-3.5" /> Geprüft
            </span>
          )}
          {deal.min_spend_eur !== null && (
            <span className="text-slate-500">Ab €{deal.min_spend_eur},- MBW</span>
          )}
          {deal.expires_at && (
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Calendar className="h-3 w-3" /> Bis {deal.expires_at}
            </span>
          )}
        </div>

        <h3 className="mt-1.5 text-[16.5px] font-bold text-[#0A3761] leading-snug">
          {deal.title}
        </h3>
        <p className="mt-1 text-[13.5px] text-slate-600 line-clamp-2">{deal.description}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-400">
          <span className="tabular-nums">{deal.click_count.toLocaleString('de-DE')}× eingelöst</span>
          <span className="tabular-nums text-[#047857] font-semibold">{deal.success_rate}% Erfolgsquote</span>
        </div>
      </div>

      {/* CTA */}
      <div className="sm:w-[175px] shrink-0 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => onSelect(deal)}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[13.5px] font-bold transition-colors ${
            deal.deal_type === 'code'
              ? 'bg-[#FF6600] text-white hover:bg-[#E55B00]'
              : 'bg-[#0A3761] text-white hover:bg-[#11497D]'
          }`}
        >
          {deal.deal_type === 'code' ? (
            <>
              <Tag className="h-4 w-4" />
              <span>Code anzeigen</span>
            </>
          ) : (
            <>
              <ExternalLink className="h-4 w-4" />
              <span>Zum Deal</span>
            </>
          )}
        </button>
        {deal.deal_type === 'code' && deal.code && (
          <div className="text-center font-mono text-[11px] text-slate-400">
            ••••{deal.code.slice(-3)}
          </div>
        )}
      </div>
    </article>
  );
}

export function GutscheineApp({ pathname, onNavigate }: GutscheineAppProps) {
  const [brands, setBrands] = useState<GutscheinBrand[]>([]);
  const [categories, setCategories] = useState<GutscheinCategory[]>([]);
  const [deals, setDeals] = useState<GutscheinDeal[]>([]);
  const [pages, setPages] = useState<GutscheinPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeal, setSelectedDeal] = useState<GutscheinDeal | null>(null);
  const [letterFilter, setLetterFilter] = useState<string>('ALL');

  const loadData = useCallback(async () => {
    try {
      const res = await apiRequest<{
        brands: GutscheinBrand[];
        categories: GutscheinCategory[];
        deals: GutscheinDeal[];
        pages: GutscheinPage[];
      }>('/api/public/coupons');
      setBrands(res.brands ?? []);
      setCategories(res.categories ?? []);
      setDeals(res.deals ?? []);
      setPages(res.pages ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Route parsing strictly under /gutscheine
  const brandMatch = pathname.match(/^\/gutscheine\/brands\/([^/]+)$/);
  const categoryMatch = pathname.match(/^\/gutscheine\/category\/([^/]+)$/);
  const isBrandsDirectory = pathname === '/gutscheine/brands';
  const pageSlug =
    pathname.startsWith('/gutscheine/') && !brandMatch && !categoryMatch && !isBrandsDirectory
      ? pathname.slice('/gutscheine/'.length)
      : null;

  const activeBrand = brandMatch ? brands.find((b) => b.slug === brandMatch[1]) : null;
  const activeCategory = categoryMatch ? categories.find((c) => c.slug === categoryMatch[1]) : null;
  const activePage = pageSlug ? pages.find((p) => p.slug === pageSlug) : null;

  // Independent SEO metadata for Gutscheine module
  useEffect(() => {
    let title = 'GutscheinPortal – Geprüfte Gutscheine & Rabattcodes';
    let desc = 'Aktuelle, täglich geprüfte Gutscheincodes und Direkt-Deals führender Online-Shops.';
    if (activeBrand) {
      title = activeBrand.meta_title || `${activeBrand.name} Gutscheine & Rabattcodes`;
      desc = activeBrand.meta_description || activeBrand.description;
    } else if (activeCategory) {
      title = activeCategory.meta_title || `${activeCategory.name} Gutscheine`;
      desc = activeCategory.meta_description || activeCategory.description;
    } else if (isBrandsDirectory) {
      title = 'Alle Shops von A–Z | GutscheinPortal';
    } else if (activePage) {
      title = activePage.meta_title || `${activePage.title} | GutscheinPortal`;
      desc = activePage.meta_description || desc;
    }
    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
  }, [activeBrand, activeCategory, isBrandsDirectory, activePage]);

  const handleVote = async (dealId: string, worked: boolean) => {
    try {
      const res = await apiRequest<{ click_count: number; success_rate: number }>(
        `/api/public/coupons/${dealId}/vote`,
        { method: 'POST', body: JSON.stringify({ worked }) },
      );
      setDeals((prev) =>
        prev.map((d) =>
          d.id === dealId
            ? { ...d, click_count: res.click_count, success_rate: res.success_rate }
            : d,
        ),
      );
    } catch {
      // ignore non-fatal vote failure
    }
  };

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deals.filter((d) => {
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.brand_name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.discount_badge.toLowerCase().includes(q)
      );
    });
  }, [deals, searchQuery]);

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const filteredBrands = useMemo(() => {
    if (letterFilter === 'ALL') return brands;
    return brands.filter((b) => b.name.toUpperCase().startsWith(letterFilter));
  }, [brands, letterFilter]);

  return (
    <GutscheineLayout
      categories={categories}
      pages={pages}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onNavigate={onNavigate}
    >
      {loading ? (
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-20 text-center text-slate-500 font-semibold">
          Gutscheine werden geladen...
        </div>
      ) : activeBrand ? (
        /* BRAND DETAIL VIEW: /gutscheine/brands/:slug */
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6 py-8">
          <button
            type="button"
            onClick={() => onNavigate('/gutscheine/brands')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:underline mb-5"
          >
            <ArrowLeft className="h-4 w-4" /> Alle Shops
          </button>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm">
            <div className="flex items-center gap-5">
              {activeBrand.logo_url ? (
                <img
                  src={activeBrand.logo_url}
                  alt={activeBrand.name}
                  className="h-16 w-16 rounded-xl object-contain border border-slate-100 bg-white p-1"
                />
              ) : (
                <div className="h-16 w-16 rounded-xl bg-[#0A3761] text-white flex items-center justify-center text-[22px] font-extrabold shrink-0">
                  {activeBrand.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <h1 className="text-[26px] font-extrabold text-[#0A3761]">
                  {activeBrand.name} Gutscheine &amp; Rabattcodes
                </h1>
                <p className="mt-1 text-[14px] text-slate-600 max-w-[60ch]">
                  {activeBrand.description}
                </p>
              </div>
            </div>
            <a
              href={activeBrand.affiliate_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A3761] px-4 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#11497D] shrink-0"
            >
              <span>Shop besuchen</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-7 space-y-4">
            <h2 className="text-[19px] font-bold text-[#0A3761]">
              Aktuelle {activeBrand.name} Deals (
              {deals.filter((d) => d.brand_id === activeBrand.id).length})
            </h2>
            {deals.filter((d) => d.brand_id === activeBrand.id).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
                Aktuell sind keine aktiven Gutscheine für {activeBrand.name} hinterlegt.
              </div>
            ) : (
              deals
                .filter((d) => d.brand_id === activeBrand.id)
                .map((deal) => (
                  <DealCard
                    key={deal.id}
                    deal={deal}
                    onSelect={setSelectedDeal}
                    onBrandClick={(slug) => onNavigate(`/gutscheine/brands/${slug}`)}
                  />
                ))
            )}
          </div>
        </div>
      ) : activeCategory ? (
        /* CATEGORY VIEW: /gutscheine/category/:slug */
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6 py-8">
          <button
            type="button"
            onClick={() => onNavigate('/gutscheine')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:underline mb-5"
          >
            <ArrowLeft className="h-4 w-4" /> Alle Gutscheine
          </button>

          <h1 className="text-[28px] font-extrabold text-[#0A3761]">
            {activeCategory.name} Gutscheine
          </h1>
          <p className="mt-1 text-[15px] text-slate-600">{activeCategory.description}</p>

          <div className="mt-7 space-y-4">
            {deals.filter((d) => d.category_ids.includes(activeCategory.id)).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
                Keine aktiven Gutscheine in dieser Kategorie.
              </div>
            ) : (
              deals
                .filter((d) => d.category_ids.includes(activeCategory.id))
                .map((deal) => (
                  <DealCard
                    key={deal.id}
                    deal={deal}
                    onSelect={setSelectedDeal}
                    onBrandClick={(slug) => onNavigate(`/gutscheine/brands/${slug}`)}
                  />
                ))
            )}
          </div>
        </div>
      ) : isBrandsDirectory ? (
        /* BRANDS A-Z DIRECTORY: /gutscheine/brands */
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-8">
          <h1 className="text-[28px] font-extrabold text-[#0A3761]">Alle Shops von A–Z</h1>
          <p className="mt-1 text-[14.5px] text-slate-600">
            Wähle deinen Lieblingsshop und entdecke alle aktuell geprüften Rabattcodes.
          </p>

          <div className="mt-5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setLetterFilter('ALL')}
              className={`rounded-md px-3 py-1.5 text-[12.5px] font-bold ${
                letterFilter === 'ALL'
                  ? 'bg-[#0A3761] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Alle
            </button>
            {alphabet.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => setLetterFilter(letter)}
                className={`rounded-md px-2.5 py-1.5 text-[12.5px] font-bold ${
                  letterFilter === letter
                    ? 'bg-[#0A3761] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {letter}
              </button>
            ))}
          </div>

          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredBrands.map((brand) => (
              <button
                key={brand.id}
                type="button"
                onClick={() => onNavigate(`/gutscheine/brands/${brand.slug}`)}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 text-left hover:border-[#0A3761]/40 hover:shadow-sm transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-lg bg-[#F0F4F8] text-[#0A3761] flex items-center justify-center font-extrabold text-[14px] shrink-0">
                    {brand.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[#0A3761] truncate">{brand.name}</div>
                    <div className="text-[12px] text-[#047857] font-semibold tabular-nums">
                      {brand.active_deal_count ?? 0} Deals
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      ) : activePage ? (
        /* STATIC PAGE: /gutscheine/:pageSlug */
        <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10">
          <button
            type="button"
            onClick={() => onNavigate('/gutscheine')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:underline mb-5"
          >
            <ArrowLeft className="h-4 w-4" /> Zurück zur Übersicht
          </button>
          <article className="rounded-2xl border border-[#E2E8F0] bg-white p-7 sm:p-10 shadow-sm">
            <h1 className="text-[28px] font-extrabold text-[#0A3761] mb-6">{activePage.title}</h1>
            <SafeRichText content={activePage.content_mdx_or_html} />
          </article>
        </div>
      ) : (
        /* HOMEPAGE: /gutscheine */
        <div>
          <section className="bg-white border-b border-[#E2E8F0]">
            <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-12">
              <div className="max-w-[680px]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-bold text-[#047857]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Täglich manuell geprüft
                </span>
                <h1 className="mt-4 text-[clamp(2rem,3.5vw,2.85rem)] font-extrabold leading-[1.12] tracking-tight text-[#0A3761]">
                  Die besten Gutscheine &amp; Rabattcodes auf einen Blick.
                </h1>
                <p className="mt-3 text-[16px] text-slate-600 leading-relaxed">
                  Spare sofort bei führenden Online-Shops mit verifizierten Gutscheincodes,
                  exklusiven Vouchers und automatischen Sofortrabatten.
                </p>
              </div>

              {/* Category quick row */}
              <div className="mt-7 flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onNavigate(`/gutscheine/category/${cat.slug}`)}
                    className="rounded-full border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-[13px] font-semibold text-[#0A3761] hover:border-[#0A3761] hover:bg-white transition-colors"
                  >
                    {cat.name}{' '}
                    <span className="text-slate-400 font-normal tabular-nums">
                      ({cat.active_deal_count ?? 0})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Top Brands Wall */}
          <section className="mx-auto max-w-[1320px] px-4 sm:px-6 pt-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[22px] font-extrabold text-[#0A3761]">Beliebte Shops</h2>
              <button
                type="button"
                onClick={() => onNavigate('/gutscheine/brands')}
                className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[#FF6600] hover:underline"
              >
                <span>Alle Shops (A–Z)</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {brands
                .filter((b) => b.is_featured)
                .slice(0, 6)
                .map((brand) => (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => onNavigate(`/gutscheine/brands/${brand.slug}`)}
                    className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-5 text-center hover:border-[#0A3761]/40 hover:shadow-sm transition-all"
                  >
                    <div className="text-[15px] font-extrabold text-[#0A3761] truncate">
                      {brand.name}
                    </div>
                    <div className="mt-1 text-[12px] font-semibold text-[#047857] tabular-nums">
                      {brand.active_deal_count ?? 0} Gutscheine
                    </div>
                  </button>
                ))}
            </div>
          </section>

          {/* Active Deals & Codes */}
          <section className="mx-auto max-w-[1320px] px-4 sm:px-6 pt-10 pb-6">
            <h2 className="text-[22px] font-extrabold text-[#0A3761] mb-4">
              {searchQuery.trim()
                ? `Suchergebnisse für „${searchQuery.trim()}“ (${filteredDeals.length})`
                : `Top Gutscheine & Deals (${filteredDeals.length})`}
            </h2>
            <div className="space-y-4">
              {filteredDeals.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
                  Keine passenden Gutscheine gefunden.
                </div>
              ) : (
                filteredDeals.map((deal) => (
                  <DealCard
                    key={deal.id}
                    deal={deal}
                    onSelect={setSelectedDeal}
                    onBrandClick={(slug) => onNavigate(`/gutscheine/brands/${slug}`)}
                  />
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {selectedDeal && (
        <GutscheineDealModal
          deal={selectedDeal}
          onClose={() => setSelectedDeal(null)}
          onVote={handleVote}
        />
      )}
    </GutscheineLayout>
  );
}
