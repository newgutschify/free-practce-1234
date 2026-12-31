import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Search, Tag, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { SafeRichText } from '../SafeRichText';
import { BedrijvenPage } from './BedrijvenPage';
import { formatDutchDate } from './brandStyles';
import { BrandStorePage } from './BrandStorePage';
import { CategorieenPage } from './CategorieenPage';
import { CategoryDetailPage } from './CategoryDetailPage';
import { DealyxHome } from './DealyxHome';
import { DealTicketRow } from './DealTicketRow';
import { GutscheineDealModal } from './GutscheineDealModal';
import { GutscheineLayout } from './GutscheineLayout';
import { SpecialeAanbiedingenPage } from './SpecialeAanbiedingenPage';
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

export function GutscheineApp({ pathname, onNavigate }: GutscheineAppProps) {
  const [brands, setBrands] = useState<GutscheinBrand[]>([]);
  const [categories, setCategories] = useState<GutscheinCategory[]>([]);
  const [deals, setDeals] = useState<GutscheinDeal[]>([]);
  const [expiredDeals, setExpiredDeals] = useState<GutscheinDeal[]>([]);
  const [pages, setPages] = useState<GutscheinPage[]>([]);
  const [sponsoredOffers, setSponsoredOffers] = useState<GutscheinSponsoredOffer[]>([]);
  const [blogPosts, setBlogPosts] = useState<GutscheinBlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDeal, setSelectedDeal] = useState<GutscheinDeal | null>(null);
  const [dealCategoryFilter, setDealCategoryFilter] = useState<string>('ALL');
  const [dealTypeFilter, setDealTypeFilter] = useState<'all' | 'code' | 'deal'>('all');

  const loadData = useCallback(async () => {
    try {
      const res = await apiRequest<{
        brands: GutscheinBrand[];
        categories: GutscheinCategory[];
        deals: GutscheinDeal[];
        expired_deals?: GutscheinDeal[];
        pages: GutscheinPage[];
        sponsored_offers?: GutscheinSponsoredOffer[];
        blog_posts?: GutscheinBlogPost[];
      }>('/api/public/coupons');
      setBrands(res.brands ?? []);
      setCategories(res.categories ?? []);
      setDeals(res.deals ?? []);
      setExpiredDeals(res.expired_deals ?? []);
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
    if (pathname === '/gutscheine/brands') return '/kortingscode/bedrijven';
    if (pathname.startsWith('/gutscheine/category/')) {
      return `/kortingscode/${pathname.slice('/gutscheine/category/'.length)}`;
    }
    if (pathname === '/gutscheine/blog') return '/kortingscode/bespaartips';
    if (pathname.startsWith('/gutscheine/blog/')) {
      return `/kortingscode/bespaartips/${pathname.slice('/gutscheine/blog/'.length)}`;
    }
    if (pathname === '/gutscheine/deals' || pathname === '/kortingscode/deals') {
      return '/kortingscode/aanbiedingen';
    }
    if (pathname.startsWith('/gutscheine/')) {
      return `/kortingscode/${pathname.slice('/gutscheine/'.length)}`;
    }
    return pathname;
  }, [pathname]);

  useEffect(() => {
    if ((pathname.startsWith('/gutscheine') || pathname === '/kortingscode/deals') && normalizedPath !== pathname) {
      window.history.replaceState({}, '', normalizedPath);
    }
  }, [pathname, normalizedPath]);

  // Clean Dutch slug routing under /kortingscode
  const isHomepage = normalizedPath === '/kortingscode' || normalizedPath === '/kortingscode/';
  const isDealsDirectory =
    normalizedPath === '/kortingscode/aanbiedingen' || normalizedPath === '/kortingscode/deals';
  const isBrandsDirectory =
    normalizedPath === '/kortingscode/bedrijven' || normalizedPath === '/kortingscode/merken';
  const isSpecialOffersDirectory = normalizedPath === '/kortingscode/speciale-aanbiedingen';
  const isCategoriesDirectory = normalizedPath === '/kortingscode/categorieen';
  const isBlogDirectory = normalizedPath === '/kortingscode/bespaartips';
  const blogDetailMatch = normalizedPath.match(/^\/kortingscode\/bespaartips\/([^/]+)$/);
  const singleSlugMatch =
    !isHomepage &&
    !isDealsDirectory &&
    !isBrandsDirectory &&
    !isSpecialOffersDirectory &&
    !isCategoriesDirectory &&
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

  const bedrijvenSeoPage = useMemo(
    () => pages.find((p) => p.slug === 'bedrijven') ?? null,
    [pages],
  );
  const specialOffersSeoPage = useMemo(
    () => pages.find((p) => p.slug === 'speciale-aanbiedingen') ?? null,
    [pages],
  );
  const categorieenSeoPage = useMemo(
    () => pages.find((p) => p.slug === 'categorieen') ?? null,
    [pages],
  );

  // Independent Dutch SEO metadata + CollectionPage JSON-LD for Dealyx
  useEffect(() => {
    let title = 'Dealyx – Kortingscodes & Deals voor Wonen & Tuin in Nederland';
    let desc =
      'Dagelijks gecontroleerde kortingscodes, vouchercodes en directe deals voor tuinmeubelen, gereedschap, barbecues en wonen bij Nederlandse topwinkels.';
    if (activeBrand) {
      const monthYear = new Date().toLocaleDateString('nl-NL', {
        month: 'long',
        year: 'numeric',
      });
      title =
        activeBrand.meta_title ||
        `${activeBrand.name} kortingscodes ${monthYear} | Dealyx`;
      desc = activeBrand.meta_description || activeBrand.description;
    } else if (activeCategory) {
      title = activeCategory.meta_title || `${activeCategory.name} kortingscodes | Dealyx`;
      desc = activeCategory.meta_description || activeCategory.description;
    } else if (activeBlogPost) {
      title = activeBlogPost.meta_title || `${activeBlogPost.title} | Dealyx Bespaartips`;
      desc = activeBlogPost.meta_description || activeBlogPost.excerpt;
    } else if (isBrandsDirectory) {
      title = bedrijvenSeoPage?.meta_title || 'Alle bedrijven & winkels A–Z | Dealyx';
      desc = bedrijvenSeoPage?.meta_description || desc;
    } else if (isSpecialOffersDirectory) {
      title =
        specialOffersSeoPage?.meta_title || 'Speciale aanbiedingen & seizoensdeals | Dealyx';
      desc = specialOffersSeoPage?.meta_description || desc;
    } else if (isCategoriesDirectory) {
      title = categorieenSeoPage?.meta_title || 'Alle categorieën met kortingscodes | Dealyx';
      desc = categorieenSeoPage?.meta_description || desc;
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

    // Sync canonical URL (point shared blog & legal pages to their single unified root URL)
    let canonicalHref = `${window.location.origin}${normalizedPath}`;
    if (activeBlogPost) {
      canonicalHref = `${window.location.origin}/blog/${activeBlogPost.slug}`;
    } else if (isBlogDirectory) {
      canonicalHref = `${window.location.origin}/blog`;
    } else if (
      activePage &&
      !['bedrijven', 'speciale-aanbiedingen', 'categorieen'].includes(activePage.slug)
    ) {
      canonicalHref = `${window.location.origin}/${activePage.slug}`;
    }
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalHref);

    const scriptId = 'dealyx-collection-jsonld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();
    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      description: desc,
      url: `${window.location.origin}${normalizedPath}`,
      inLanguage: 'nl-NL',
      publisher: {
        '@type': 'Organization',
        name: 'Dealyx',
        url: window.location.origin,
      },
    });
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [
    activeBrand,
    activeCategory,
    activeBlogPost,
    isBrandsDirectory,
    isSpecialOffersDirectory,
    isCategoriesDirectory,
    isDealsDirectory,
    isBlogDirectory,
    activePage,
    bedrijvenSeoPage,
    specialOffersSeoPage,
    categorieenSeoPage,
    normalizedPath,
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
      if (dealCategoryFilter !== 'ALL' && !d.category_ids.includes(dealCategoryFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.brand_name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.discount_badge.toLowerCase().includes(q) ||
        d.categories.some((c) => c.name.toLowerCase().includes(q))
      );
    });
  }, [deals, searchQuery, dealTypeFilter, dealCategoryFilter]);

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
          expiredDeals={expiredDeals.filter((d) => d.brand_id === activeBrand.id)}
          allBrands={brands}
          allDeals={deals}
          onBack={() => onNavigate('/kortingscode/bedrijven')}
          onNavigate={onNavigate}
          onSelectDeal={setSelectedDeal}
          onVote={handleVote}
        />
      ) : activeCategory ? (
        /* CATEGORY DETAIL PAGE: /kortingscode/[category-slug] */
        <CategoryDetailPage
          category={activeCategory}
          deals={deals.filter((d) => d.category_ids.includes(activeCategory.id))}
          brands={brands}
          otherCategories={categories.filter((c) => c.id !== activeCategory.id)}
          onNavigate={onNavigate}
          onSelectDeal={setSelectedDeal}
        />
      ) : isCategoriesDirectory ? (
        /* CATEGORIES HUB: /kortingscode/categorieen */
        <CategorieenPage
          categories={categories}
          deals={deals}
          seoPage={categorieenSeoPage}
          onNavigate={onNavigate}
        />
      ) : isSpecialOffersDirectory ? (
        /* SEASONAL SPECIAL OFFERS HUB: /kortingscode/speciale-aanbiedingen */
        <SpecialeAanbiedingenPage
          deals={deals}
          categories={categories}
          sponsoredOffers={sponsoredOffers}
          seoPage={specialOffersSeoPage}
          onNavigate={onNavigate}
          onSelectDeal={setSelectedDeal}
        />
      ) : isDealsDirectory ? (
        /* ALL DEALS DIRECTORY: /kortingscode/aanbiedingen */
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8 sm:py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-[28px] sm:text-[34px] font-extrabold text-[#0A3761] tracking-tight">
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
            <div className="flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white p-1 self-start">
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
                  className={`min-h-[38px] rounded-lg px-3.5 text-[13px] font-bold transition-colors whitespace-nowrap ${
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

          {/* Inline search + category filter inside Deals section */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex h-[46px] flex-1 max-w-[480px] items-center rounded-xl border border-[#E2E8F0] bg-white px-3 shadow-xs focus-within:border-[#0A3761]">
              <Search className="h-4.5 w-4.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Zoek kortingscode, winkel of categorie..."
                aria-label="Zoek in alle kortingscodes en deals"
                className="w-full bg-transparent px-2.5 text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none min-w-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label="Zoekopdracht wissen"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <select
              value={dealCategoryFilter}
              onChange={(e) => setDealCategoryFilter(e.target.value)}
              aria-label="Filter deals op categorie"
              className="h-[46px] rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[14px] font-semibold text-[#0A3761] focus:border-[#0A3761] focus:outline-none md:w-[240px]"
            >
              <option value="ALL">Alle categorieën</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {(searchQuery.trim() || dealCategoryFilter !== 'ALL' || dealTypeFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDealCategoryFilter('ALL');
                  setDealTypeFilter('all');
                }}
                className="min-h-[46px] px-4 text-[13.5px] font-bold text-[#FF6600] hover:underline self-start md:self-auto whitespace-nowrap"
              >
                Filters wissen
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {filteredDeals.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
                Geen passende kortingscodes gevonden.
              </div>
            ) : (
              filteredDeals.map((deal) => (
                <DealTicketRow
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
        /* BEDRIJVEN / MERKEN A-Z HUB: /kortingscode/bedrijven & /kortingscode/merken */
        <BedrijvenPage
          brands={brands}
          categories={categories}
          deals={deals}
          seoPage={bedrijvenSeoPage}
          onNavigate={onNavigate}
        />
      ) : activeBlogPost ? (
        /* BLOG DETAIL: /kortingscode/bespaartips/[slug] */
        <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10">
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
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
                onClick={() => onNavigate(`/blog/${post.slug}`)}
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
