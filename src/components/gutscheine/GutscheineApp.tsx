import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ExternalLink,
  Tag,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { SafeRichText } from '../SafeRichText';
import { BrandStorePage } from './BrandStorePage';
import { formatDutchDate, formatDutchExpiry, getBrandWordmarkClass } from './brandStyles';
import { DealyxHome } from './DealyxHome';
import { GutscheineDealModal } from './GutscheineDealModal';
import { GutscheineLayout } from './GutscheineLayout';
import type {
  GutscheinBlogPost,
  GutscheinBrand,
  GutscheinCategory,
  GutscheinDeal,
  GutscheinPage,
  GutscheinSponsoredOffer,
} from './types';

interface GutscheineAppProps {
  pathname: string;
  onNavigate: (path: string) => void;
}

function HorizontalDealRow({
  deal,
  onSelect,
  onBrandClick,
}: {
  deal: GutscheinDeal;
  onSelect: (deal: GutscheinDeal) => void;
  onBrandClick: (slug: string) => void;
}) {
  const isCode = deal.deal_type === 'code' && Boolean(deal.code);
  const codeTail = deal.code ? deal.code.slice(-3) : 'NL';

  return (
    <article className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-all hover:border-[#FF6600]/60 hover:shadow-md">
      <button
        type="button"
        onClick={() => onBrandClick(deal.brand_slug)}
        className={`sm:w-[144px] shrink-0 rounded-xl border px-3 py-4 text-center transition-colors ${
          isCode
            ? 'bg-[#FFF4EC] border-[#FF6600]/25 hover:bg-[#FFEAD8]'
            : 'bg-[#F0F4F8] border-[#CBD5E1]/70 hover:bg-[#E2EBF5]'
        }`}
      >
        <div
          className={`text-[22px] font-extrabold leading-tight tabular-nums ${
            isCode ? 'text-[#C2410C]' : 'text-[#0A3761]'
          }`}
        >
          {deal.discount_badge}
        </div>
        <div className="mt-1 text-[12px] font-bold text-[#0A3761] truncate">
          {deal.brand_name}
        </div>
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]">
          <span
            className={`rounded px-2 py-0.5 text-[11px] font-extrabold text-white ${
              isCode ? 'bg-[#0A3761]' : 'bg-[#047857]'
            }`}
          >
            {isCode ? 'Code' : 'Deal'}
          </span>
          {deal.verified_at && (
            <span className="inline-flex items-center gap-1 font-bold text-[#047857]">
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> Geverifieerd
            </span>
          )}
          {deal.min_spend_eur !== null && (
            <span className="text-slate-500 tabular-nums">
              Vanaf €{deal.min_spend_eur},-
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Calendar className="h-3 w-3" /> {formatDutchExpiry(deal.expires_at)}
          </span>
        </div>
        <h3 className="mt-2 text-[17px] font-extrabold text-[#0A3761] leading-snug">
          {deal.title}
        </h3>
        <p className="mt-1 text-[13.5px] text-slate-600 line-clamp-2">{deal.description}</p>
      </div>

      <div className="sm:w-[192px] shrink-0">
        {isCode ? (
          <button
            type="button"
            onClick={() => onSelect(deal)}
            className="group flex h-[44px] w-full items-stretch overflow-hidden rounded-lg border border-dashed border-[#0A3761]/40 bg-white transition-all hover:border-[#FF6600]"
          >
            <span className="flex flex-1 items-center justify-center bg-[#FF6600] px-3 text-[13.5px] font-extrabold text-white group-hover:bg-[#E55B00] transition-colors whitespace-nowrap rounded-l-[7px]">
              Toon code
            </span>
            <span className="flex w-[54px] shrink-0 items-center justify-center bg-[#F8FAFC] px-1.5 font-mono text-[12px] font-bold text-[#0A3761] tracking-wider">
              {codeTail}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelect(deal)}
            className="flex h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0A3761] px-4 text-[13.5px] font-extrabold text-white hover:bg-[#11497D] transition-colors whitespace-nowrap"
          >
            <span>Bekijk deal</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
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
  const [sponsoredOffers, setSponsoredOffers] = useState<GutscheinSponsoredOffer[]>([]);
  const [blogPosts, setBlogPosts] = useState<GutscheinBlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeal, setSelectedDeal] = useState<GutscheinDeal | null>(null);
  const [letterFilter, setLetterFilter] = useState<string>('ALL');
  const [dealTypeFilter, setDealTypeFilter] = useState<'all' | 'code' | 'deal'>('all');

  const loadData = useCallback(async () => {
    try {
      const res = await apiRequest<{
        brands: GutscheinBrand[];
        categories: GutscheinCategory[];
        deals: GutscheinDeal[];
        pages: GutscheinPage[];
        sponsored_offers?: GutscheinSponsoredOffer[];
        blog_posts?: GutscheinBlogPost[];
      }>('/api/public/coupons');
      setBrands(res.brands ?? []);
      setCategories(res.categories ?? []);
      setDeals(res.deals ?? []);
      setPages(res.pages ?? []);
      setSponsoredOffers(res.sponsored_offers ?? []);
      setBlogPosts(res.blog_posts ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Normalize legacy /gutscheine paths into clean Dutch /kortingscode URLs
  const normalizedPath = useMemo(() => {
    if (pathname === '/gutscheine' || pathname === '/gutscheine/') return '/kortingscode';
    if (pathname.startsWith('/gutscheine/brands/')) {
      return `/kortingscode/${pathname.slice('/gutscheine/brands/'.length)}`;
    }
    if (pathname === '/gutscheine/brands') return '/kortingscode/merken';
    if (pathname.startsWith('/gutscheine/category/')) {
      return `/kortingscode/${pathname.slice('/gutscheine/category/'.length)}`;
    }
    if (pathname === '/gutscheine/blog') return '/kortingscode/bespaartips';
    if (pathname.startsWith('/gutscheine/blog/')) {
      return `/kortingscode/bespaartips/${pathname.slice('/gutscheine/blog/'.length)}`;
    }
    if (pathname === '/gutscheine/deals') return '/kortingscode/deals';
    if (pathname.startsWith('/gutscheine/')) {
      return `/kortingscode/${pathname.slice('/gutscheine/'.length)}`;
    }
    return pathname;
  }, [pathname]);

  useEffect(() => {
    if (pathname.startsWith('/gutscheine') && normalizedPath !== pathname) {
      window.history.replaceState({}, '', normalizedPath);
    }
  }, [pathname, normalizedPath]);

  // Clean Dutch slug routing under /kortingscode (NO "winkels" word in slugs!)
  const isHomepage = normalizedPath === '/kortingscode' || normalizedPath === '/kortingscode/';
  const isDealsDirectory = normalizedPath === '/kortingscode/deals';
  const isBrandsDirectory = normalizedPath === '/kortingscode/merken';
  const isBlogDirectory = normalizedPath === '/kortingscode/bespaartips';
  const blogDetailMatch = normalizedPath.match(/^\/kortingscode\/bespaartips\/([^/]+)$/);
  const singleSlugMatch =
    !isHomepage &&
    !isDealsDirectory &&
    !isBrandsDirectory &&
    !isBlogDirectory &&
    !blogDetailMatch
      ? normalizedPath.match(/^\/kortingscode\/([^/]+)$/)
      : null;

  const singleSlug = singleSlugMatch ? singleSlugMatch[1] : null;
  const activePage = singleSlug ? pages.find((p) => p.slug === singleSlug) : null;
  const activeBrand = !activePage && singleSlug ? brands.find((b) => b.slug === singleSlug) : null;
  const activeCategory =
    !activePage && !activeBrand && singleSlug
      ? categories.find((c) => c.slug === singleSlug)
      : null;
  const activeBlogPost = blogDetailMatch
    ? blogPosts.find((p) => p.slug === blogDetailMatch[1])
    : null;

  // Independent Dutch SEO metadata for Dealyx
  useEffect(() => {
    let title = 'Dealyx – Kortingscodes & Deals voor Wonen & Tuin in Nederland';
    let desc =
      'Dagelijks gecontroleerde kortingscodes, vouchercodes en directe deals voor tuinmeubelen, gereedschap, barbecues en wonen bij Nederlandse topwinkels.';
    if (activeBrand) {
      title = activeBrand.meta_title || `${activeBrand.name} kortingscodes & deals | Dealyx`;
      desc = activeBrand.meta_description || activeBrand.description;
    } else if (activeCategory) {
      title = activeCategory.meta_title || `${activeCategory.name} kortingscodes | Dealyx`;
      desc = activeCategory.meta_description || activeCategory.description;
    } else if (activeBlogPost) {
      title = activeBlogPost.meta_title || `${activeBlogPost.title} | Dealyx Bespaartips`;
      desc = activeBlogPost.meta_description || activeBlogPost.excerpt;
    } else if (isBrandsDirectory) {
      title = 'Alle merken & winkels A–Z | Dealyx';
    } else if (isDealsDirectory) {
      title = 'Alle kortingscodes & deals | Dealyx';
    } else if (isBlogDirectory) {
      title = 'Bespaartips & Blog | Dealyx';
    } else if (activePage) {
      title = activePage.meta_title || `${activePage.title} | Dealyx`;
      desc = activePage.meta_description || desc;
    }
    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
  }, [
    activeBrand,
    activeCategory,
    activeBlogPost,
    isBrandsDirectory,
    isDealsDirectory,
    isBlogDirectory,
    activePage,
  ]);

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

  const handleQuickSearch = (query: string) => {
    setSearchQuery(query);
    if (!isHomepage) {
      onNavigate('/kortingscode');
    }
    window.setTimeout(() => {
      document.getElementById('actuele-kortingscodes')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 80);
  };

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deals.filter((d) => {
      if (dealTypeFilter !== 'all' && d.deal_type !== dealTypeFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.brand_name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.discount_badge.toLowerCase().includes(q) ||
        d.categories.some((c) => c.name.toLowerCase().includes(q))
      );
    });
  }, [deals, searchQuery, dealTypeFilter]);

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const filteredBrands = useMemo(() => {
    if (letterFilter === 'ALL') return brands;
    return brands.filter((b) => b.name.toUpperCase().startsWith(letterFilter));
  }, [brands, letterFilter]);

  return (
    <GutscheineLayout
      brands={brands}
      categories={categories}
      deals={deals}
      pages={pages}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onQuickSearch={handleQuickSearch}
      onNavigate={onNavigate}
      onSelectDeal={setSelectedDeal}
    >
      {loading ? (
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-24 text-center text-slate-500 font-semibold">
          Kortingscodes worden geladen...
        </div>
      ) : activeBrand ? (
        /* SHOP / STORE PAGE: /kortingscode/[shop-slug] */
        <BrandStorePage
          brand={activeBrand}
          deals={deals.filter((d) => d.brand_id === activeBrand.id)}
          onBack={() => onNavigate('/kortingscode/merken')}
          onSelectDeal={setSelectedDeal}
          onVote={handleVote}
        />
      ) : activeCategory ? (
        /* CATEGORY PAGE: /kortingscode/[category-slug] */
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-10">
          <button
            type="button"
            onClick={() => onNavigate('/kortingscode')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:text-[#FF6600] mb-5"
          >
            <ArrowLeft className="h-4 w-4" /> Terug naar Dealyx
          </button>

          <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#0A3761]">
            {activeCategory.name} kortingscodes
          </h1>
          <p className="mt-1.5 text-[15px] text-slate-600">{activeCategory.description}</p>

          <div className="mt-7 space-y-4">
            {deals.filter((d) => d.category_ids.includes(activeCategory.id)).length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
                Momenteel zijn er geen actieve kortingscodes in deze categorie.
              </div>
            ) : (
              deals
                .filter((d) => d.category_ids.includes(activeCategory.id))
                .map((deal) => (
                  <HorizontalDealRow
                    key={deal.id}
                    deal={deal}
                    onSelect={setSelectedDeal}
                    onBrandClick={(slug) => onNavigate(`/kortingscode/${slug}`)}
                  />
                ))
            )}
          </div>
        </div>
      ) : isDealsDirectory ? (
        /* ALL DEALS DIRECTORY: /kortingscode/deals */
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#0A3761]">
                {searchQuery.trim()
                  ? `Resultaten voor “${searchQuery.trim()}”`
                  : 'Alle kortingscodes & deals'}
              </h1>
              <p className="mt-1 text-[14.5px] text-slate-600 tabular-nums">
                {filteredDeals.length}{' '}
                {filteredDeals.length === 1 ? 'gecontroleerde actie' : 'gecontroleerde acties'}{' '}
                direct beschikbaar.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white p-1 self-start">
              {(
                [
                  { id: 'all', label: 'Alles' },
                  { id: 'code', label: 'Kortingscodes' },
                  { id: 'deal', label: 'Directe deals' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDealTypeFilter(tab.id)}
                  className={`rounded-md px-3.5 py-1.5 text-[13px] font-bold transition-colors whitespace-nowrap ${
                    dealTypeFilter === tab.id
                      ? 'bg-[#0A3761] text-white'
                      : 'text-slate-600 hover:text-[#0A3761]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7 space-y-4">
            {filteredDeals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
                Geen passende kortingscodes gevonden.
              </div>
            ) : (
              filteredDeals.map((deal) => (
                <HorizontalDealRow
                  key={deal.id}
                  deal={deal}
                  onSelect={setSelectedDeal}
                  onBrandClick={(slug) => onNavigate(`/kortingscode/${slug}`)}
                />
              ))
            )}
          </div>
        </div>
      ) : isBrandsDirectory ? (
        /* MERKEN A-Z DIRECTORY: /kortingscode/merken */
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-10">
          <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#0A3761]">
            Alle merken &amp; winkels A–Z
          </h1>
          <p className="mt-1 text-[14.5px] text-slate-600">
            Kies jouw favoriete Wonen &amp; Tuin winkel en bekijk alle geverifieerde codes.
          </p>

          <div className="mt-6 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setLetterFilter('ALL')}
              className={`rounded-md px-3 py-1.5 text-[12.5px] font-bold ${
                letterFilter === 'ALL'
                  ? 'bg-[#0A3761] text-white'
                  : 'bg-white border border-[#E2E8F0] text-slate-700 hover:border-[#FF6600]'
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
                    : 'bg-white border border-[#E2E8F0] text-slate-700 hover:border-[#FF6600]'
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
                onClick={() => onNavigate(`/kortingscode/${brand.slug}`)}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 text-left hover:border-[#FF6600] hover:shadow-sm transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-[82px] rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center px-2 shrink-0">
                    <span className={`text-[13px] truncate ${getBrandWordmarkClass(brand.slug)}`}>
                      {brand.name}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[#0A3761] truncate">{brand.name}</div>
                    <div className="text-[12px] text-[#047857] font-semibold tabular-nums">
                      {brand.active_deal_count ?? 0}{' '}
                      {(brand.active_deal_count ?? 0) === 1 ? 'actie' : 'acties'}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      ) : activeBlogPost ? (
        /* BLOG DETAIL: /kortingscode/bespaartips/[slug] */
        <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10">
          <button
            type="button"
            onClick={() => onNavigate('/kortingscode/bespaartips')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:text-[#FF6600] mb-5"
          >
            <ArrowLeft className="h-4 w-4" /> Alle bespaartips
          </button>
          <article className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="aspect-video w-full bg-slate-100 overflow-hidden">
              <img
                src={activeBlogPost.cover_image_url}
                alt={activeBlogPost.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-7 sm:p-10">
              <div className="flex items-center gap-2 text-[12px] text-slate-500">
                <span className="font-bold text-[#FF6600]">{activeBlogPost.category_label}</span>
                <span aria-hidden="true">·</span>
                <span>{formatDutchDate(activeBlogPost.published_at)}</span>
              </div>
              <h1 className="mt-2.5 text-[28px] sm:text-[32px] font-extrabold text-[#0A3761] leading-tight">
                {activeBlogPost.title}
              </h1>
              <p className="mt-3 text-[15.5px] text-slate-600 leading-relaxed">
                {activeBlogPost.excerpt}
              </p>
              <div className="mt-7 border-t border-slate-100 pt-7">
                <SafeRichText content={activeBlogPost.content_mdx_or_html} />
              </div>
            </div>
          </article>
        </div>
      ) : isBlogDirectory ? (
        /* BLOG DIRECTORY: /kortingscode/bespaartips */
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-10">
          <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#0A3761]">
            Bespaartips &amp; Blog
          </h1>
          <p className="mt-1.5 text-[15px] text-slate-600">
            Slimme gidsen en seizoensadvies om meer te besparen op Wonen &amp; Tuin.
          </p>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {blogPosts.map((post) => (
              <article
                key={post.id}
                onClick={() => onNavigate(`/kortingscode/bespaartips/${post.slug}`)}
                className="group cursor-pointer rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden transition-all hover:border-[#FF6600] hover:shadow-md"
              >
                <div className="aspect-video w-full overflow-hidden bg-slate-100">
                  <img
                    src={post.cover_image_url}
                    alt={post.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 text-[12px] text-slate-500">
                    <span className="font-bold text-[#FF6600]">{post.category_label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDutchDate(post.published_at)}</span>
                  </div>
                  <h2 className="mt-2 text-[17px] font-extrabold text-[#0A3761] leading-snug group-hover:text-[#FF6600] transition-colors">
                    {post.title}
                  </h2>
                  <p className="mt-2 text-[13.5px] text-slate-600 line-clamp-2">{post.excerpt}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : activePage ? (
        /* LEGAL / EDITORIAL PAGE: /kortingscode/[page-slug] */
        <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10">
          <button
            type="button"
            onClick={() => onNavigate('/kortingscode')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:text-[#FF6600] mb-5"
          >
            <ArrowLeft className="h-4 w-4" /> Terug naar overzicht
          </button>
          <article className="rounded-2xl border border-[#E2E8F0] bg-white p-7 sm:p-10">
            <h1 className="text-[28px] font-extrabold text-[#0A3761] mb-6">{activePage.title}</h1>
            <SafeRichText content={activePage.content_mdx_or_html} />
          </article>
        </div>
      ) : singleSlug ? (
        /* Friendly 404 inside /kortingscode */
        <div className="mx-auto max-w-[640px] px-4 sm:px-6 py-20 text-center">
          <Tag className="mx-auto h-10 w-10 text-[#FF6600]" />
          <h1 className="mt-4 text-[24px] font-extrabold text-[#0A3761]">
            Pagina niet gevonden
          </h1>
          <p className="mt-2 text-[14.5px] text-slate-600">
            We konden geen winkel of categorie vinden voor „{singleSlug}“.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/kortingscode')}
            className="mt-6 rounded-xl bg-[#FF6600] px-6 py-2.5 text-[14px] font-bold text-white hover:bg-[#E55B00]"
          >
            Terug naar Dealyx home
          </button>
        </div>
      ) : (
        /* HOMEPAGE: /kortingscode */
        <DealyxHome
          brands={brands}
          categories={categories}
          deals={deals}
          sponsoredOffers={sponsoredOffers}
          blogPosts={blogPosts}
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery('')}
          onNavigate={onNavigate}
          onSelectDeal={setSelectedDeal}
          onVote={handleVote}
        />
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
