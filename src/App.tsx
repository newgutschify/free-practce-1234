import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { CategoryGrid } from './components/CategoryGrid';
import { Footer } from './components/Footer';
import { GutscheineApp } from './components/gutscheine/GutscheineApp';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { LoginModal } from './components/LoginModal';
import { PriceComparisonModal } from './components/PriceComparisonModal';
import { ProductCard } from './components/ProductCard';
import { ProductDetailView } from './components/ProductDetailView';
import {
  BlogDetailView,
  BlogListView,
  CmsPageView,
  type PublicBlogPost,
  type PublicCmsPage,
} from './components/PublicContentViews';
import { TrustAndPartners } from './components/TrustAndPartners';
import { WishlistDrawer } from './components/WishlistDrawer';
import { CATEGORIES, PARTNER_STORES, PRODUCTS } from './data/catalog';
import { apiRequest } from './lib/api';
import { CategoryId, Product, StoreId } from './types/catalog';

type SortOption = 'drop' | 'price-asc' | 'rating';

const STORAGE_KEYS = {
  wishlist: 'htv_wishlist_v1',
  alerts: 'htv_alerts_v1',
  user: 'htv_user_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

interface ApiProduct {
  id: string;
  slug: string;
  brand: string;
  title_nl: string;
  description_nl: string;
  category_slug: string;
  category_label: string;
  primary_category_id: string;
  image_url: string;
  rating_avg: number;
  review_count: number;
  lowest_price_eur: number;
  original_price_eur: number;
  savings_amount: number;
  drop_percent: number;
  store_count: number;
  price_history: number[];
  specs: string[];
  offers: {
    id: string;
    merchant_slug: string;
    merchant_name: string;
    price_eur: number;
    shipping_cost_eur: number;
    delivery_text: string;
    availability_status: string;
    merchant_rating: number;
    affiliate_url: string;
  }[];
}

function mapCategorySlugToId(slug: string): Exclude<CategoryId, 'all'> {
  if (slug.includes('tuin') || slug.includes('lounge')) return 'tuinmeubelen';
  if (slug.includes('maai') || slug.includes('robot')) return 'grasmaaiers';
  if (slug.includes('barbecue') || slug.includes('bbq')) return 'barbecues';
  if (slug.includes('wonen') || slug.includes('meubel')) return 'wonen';
  if (slug.includes('verlicht') || slug.includes('lamp')) return 'verlichting';
  if (slug.includes('smart') || slug.includes('energie')) return 'smarthome';
  if (slug.includes('keuken') || slug.includes('huis')) return 'keuken';
  return 'klus';
}

function mapStoreId(slug: string): StoreId {
  const allowed: StoreId[] = ['bol', 'coolblue', 'praxis', 'hornbach', 'gamma', 'karwei', 'fonq', 'leenbakker'];
  return allowed.includes(slug as StoreId) ? (slug as StoreId) : 'bol';
}

function mapApiProduct(p: ApiProduct): Product & { slug?: string; categorySlug?: string } {
  const names = p.offers.slice(0, 3).map((o) => o.merchant_name).join(', ');
  return {
    id: p.id,
    slug: p.slug,
    categorySlug: p.category_slug,
    brand: p.brand || 'MERK',
    title: p.title_nl,
    shortDesc: p.description_nl,
    category: mapCategorySlugToId(p.category_slug || p.primary_category_id),
    categoryLabel: p.category_label,
    image: p.image_url,
    rating: p.rating_avg || 4.6,
    reviewCount: p.review_count || 0,
    lowestPrice: Math.round(p.lowest_price_eur),
    originalPrice: Math.round(Math.max(p.original_price_eur, p.lowest_price_eur)),
    averagePrice: Math.round(p.original_price_eur),
    savingsAmount: Math.max(0, Math.round(p.savings_amount)),
    dropPercent: p.drop_percent || 0,
    dropLabel: p.drop_percent > 0 ? `-${p.drop_percent}% prijsval` : 'Scherpe prijs',
    storeCount: p.store_count || p.offers.length,
    featuredStoresText: `Vergelijk ${p.offers.length} winkels${names ? ` (${names}${p.offers.length > 3 ? ', e.a.' : ''})` : ''}`,
    priceHistory: p.price_history.length > 1 ? p.price_history : [p.original_price_eur, p.lowest_price_eur],
    specs: p.specs ?? [],
    offers: p.offers.map((o) => ({
      storeId: mapStoreId(o.merchant_slug),
      storeName: o.merchant_name,
      price: o.price_eur,
      shippingCost: o.shipping_cost_eur,
      deliveryText: o.delivery_text,
      inStock: o.availability_status !== 'out_of_stock',
      rating: o.merchant_rating || 4.5,
      url: `/go/offer/${o.id}`,
    })),
  };
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [activeStore, setActiveStore] = useState<StoreId | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('drop');
  const [showAllDeals, setShowAllDeals] = useState(false);

  const [products, setProducts] = useState<(Product & { slug?: string; categorySlug?: string })[]>(PRODUCTS);
  const [cmsPages, setCmsPages] = useState<PublicCmsPage[]>([]);
  const [blogPosts, setBlogPosts] = useState<PublicBlogPost[]>([]);

  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.wishlist, []),
  );
  const [priceAlerts, setPriceAlerts] = useState<Record<string, number>>(() =>
    readStorage<Record<string, number>>(STORAGE_KEYS.alerts, {}),
  );
  const [userEmail, setUserEmail] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.user, null),
  );

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isGutscheineRoute = pathname === '/gutscheine' || pathname.startsWith('/gutscheine/');

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const navigatePath = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadComparisonCatalog = useCallback(async () => {
    try {
      const res = await apiRequest<{
        products: ApiProduct[];
        cms_pages: PublicCmsPage[];
        blog_posts: (Omit<PublicBlogPost, 'products'> & { products: ApiProduct[] })[];
      }>('/api/public/comparison');

      if (res.products?.length) {
        setProducts(res.products.map(mapApiProduct));
      }
      setCmsPages(res.cms_pages ?? []);
      setBlogPosts(
        (res.blog_posts ?? []).map((b) => ({
          ...b,
          products: (b.products ?? []).map(mapApiProduct),
        })),
      );
    } catch {
      // Keep bundled fallback catalog visible
    }
  }, []);

  useEffect(() => {
    if (!isGutscheineRoute) {
      void loadComparisonCatalog();
    }
  }, [isGutscheineRoute, loadComparisonCatalog]);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist)); } catch { /* ignore */ }
  }, [wishlist]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(priceAlerts)); } catch { /* ignore */ }
  }, [priceAlerts]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(userEmail)); } catch { /* ignore */ }
  }, [userEmail]);

  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSelectedProduct(null);
        setWishlistOpen(false);
        setLoginOpen(false);
      }
    }
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchesCat = activeCategory === 'all' || product.category === activeCategory;
      const matchesStore = !activeStore || product.offers.some((offer) => offer.storeId === activeStore);
      const matchesQuery =
        !query ||
        product.title.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query) ||
        product.categoryLabel.toLowerCase().includes(query) ||
        product.shortDesc.toLowerCase().includes(query) ||
        product.offers.some((o) => o.storeName.toLowerCase().includes(query));
      return matchesCat && matchesStore && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.lowestPrice - b.lowestPrice;
      if (sortBy === 'rating') return b.rating - a.rating;
      return b.dropPercent - a.dropPercent;
    });
  }, [products, activeCategory, activeStore, searchQuery, sortBy]);

  const displayedProducts = useMemo(() => {
    if (showAllDeals || activeCategory !== 'all' || activeStore || searchQuery.trim()) {
      return filteredProducts;
    }
    return filteredProducts.slice(0, 4);
  }, [filteredProducts, showAllDeals, activeCategory, activeStore, searchQuery]);

  const savedProducts = useMemo(() => products.filter((p) => wishlist.includes(p.id)), [products, wishlist]);

  // Independent SEO title for Comparison module
  useEffect(() => {
    if (isAdminRoute || isGutscheineRoute) return;
    document.title = 'HuisTuinVergelijk.nl – Slimme Prijsvergelijker voor Huis & Tuin';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Vergelijk realtime de laagste prijzen voor tuinmeubelen, robotmaaiers, barbecues en klusgereedschap bij 150+ Nederlandse winkels.',
      );
    }
  }, [isAdminRoute, isGutscheineRoute, pathname]);

  // ==========================================
  // ROUTE GROUP 1: UNIFIED PROTECTED /admin
  // ==========================================
  if (isAdminRoute) {
    return (
      <>
        <AdminDashboard
          onBackToSite={(target = '/') => navigatePath(target)}
          onCatalogUpdated={loadComparisonCatalog}
          onToast={showToast}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="animate-toast-up fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 flex items-center gap-2 rounded-xl bg-[#0A3761] px-4 py-3 text-[13.5px] font-semibold text-white shadow-xl border border-white/10 max-w-[92vw]"
          >
            <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
            <span className="truncate">{toast}</span>
          </div>
        )}
      </>
    );
  }

  // ==========================================
  // ROUTE GROUP 2: STANDALONE /gutscheine
  // ZERO shared Header, Footer, State or Cross-Links
  // ==========================================
  if (isGutscheineRoute) {
    return <GutscheineApp pathname={pathname} onNavigate={navigatePath} />;
  }

  // ==========================================
  // ROUTE GROUP 3: PRICE COMPARISON (/)
  // ZERO coupon sections, modals, filters, or links to /gutscheine
  // ==========================================
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResetHome = () => {
    navigatePath('/');
    setSearchQuery('');
    setActiveCategory('all');
    setActiveStore(null);
    setSortBy('drop');
    setShowAllDeals(false);
  };

  const handleToggleSave = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const product = products.find((p) => p.id === productId);
      if (exists) {
        if (product) showToast(`${product.title} verwijderd uit Mijn lijst.`);
        return prev.filter((id) => id !== productId);
      }
      if (product) showToast(`${product.title} bewaard in Mijn lijst.`);
      return [...prev, productId];
    });
  };

  const handleSetPriceAlert = (productId: string, targetPrice: number) => {
    setPriceAlerts((prev) => ({ ...prev, [productId]: targetPrice }));
    showToast(`Prijsalert ingesteld vanaf €${targetPrice.toLocaleString('nl-NL')},-.`);
  };

  const handleStoreVisit = (storeName: string, productTitle?: string) => {
    showToast(
      productTitle
        ? `Aanbieding bij ${storeName} geselecteerd (${productTitle}).`
        : `Doorverwijzing naar ${storeName} geactiveerd.`,
    );
  };

  const handleSelectStore = (storeId: StoreId) => {
    setActiveStore((prev) => {
      const next = prev === storeId ? null : storeId;
      if (next) {
        const storeName = PARTNER_STORES.find((s) => s.id === next)?.name ?? next;
        showToast(`Gefilterd op aanbiedingen van ${storeName}.`);
        setTimeout(() => scrollTo('prijsdalingen'), 80);
      }
      return next;
    });
  };

  const handleQuickFilter = (category?: CategoryId, sectionId?: string) => {
    if (sectionId) {
      scrollTo(sectionId);
      return;
    }
    if (category) {
      setActiveCategory((prev) => (prev === category ? 'all' : category));
      setShowAllDeals(true);
      setTimeout(() => scrollTo('prijsdalingen'), 80);
    }
  };

  const productMatch = pathname.match(/^\/product\/([^/]+)$/);
  const activeProductDetail = productMatch
    ? products.find((p) => p.slug === productMatch[1] || p.id === productMatch[1])
    : null;

  const categoryMatch = pathname.match(/^\/category\/([^/]+)(?:\/([^/]+))?$/);
  const categorySlugFromUrl = categoryMatch ? categoryMatch[2] || categoryMatch[1] : null;
  const activeUrlCategoryProducts = categorySlugFromUrl
    ? products.filter((p) => mapCategorySlugToId(categorySlugFromUrl) === p.category || p.categorySlug === categorySlugFromUrl)
    : [];

  const activeBlogSlug = pathname.startsWith('/blog/') ? pathname.slice(6) : null;
  const activeBlog = activeBlogSlug ? blogPosts.find((b) => b.slug === activeBlogSlug) : null;
  const activeCmsSlug =
    pathname !== '/' &&
    pathname !== '/blog' &&
    !pathname.startsWith('/blog/') &&
    !pathname.startsWith('/product/') &&
    !pathname.startsWith('/category/')
      ? pathname.slice(1)
      : null;
  const activeCmsPage = activeCmsSlug ? cmsPages.find((p) => p.slug === activeCmsSlug) : null;

  const activeCategoryLabel =
    activeCategory === 'all' ? null : CATEGORIES.find((c) => c.id === activeCategory)?.label ?? null;
  const activeStoreName = activeStore
    ? PARTNER_STORES.find((s) => s.id === activeStore)?.name ?? activeStore
    : null;
  const hasFilters = Boolean(activeCategory !== 'all' || activeStore || searchQuery.trim());

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => {
          navigatePath('/');
          setTimeout(() => scrollTo('prijsdalingen'), 80);
        }}
        onSelectCategory={(cat) => {
          navigatePath('/');
          setActiveCategory(cat);
          setShowAllDeals(true);
        }}
        onNavigatePath={navigatePath}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
        onResetHome={handleResetHome}
        wishlistCount={wishlist.length}
        userEmail={userEmail}
      />

      <main className="flex-1">
        {activeProductDetail ? (
          <ProductDetailView
            product={activeProductDetail}
            isSaved={wishlist.includes(activeProductDetail.id)}
            onBack={() => navigatePath('/')}
            onToggleSave={handleToggleSave}
          />
        ) : categorySlugFromUrl ? (
          <section className="mx-auto max-w-[1360px] px-4 sm:px-6 py-10">
            <button
              type="button"
              onClick={() => navigatePath('/')}
              className="text-[13.5px] font-semibold text-[#0A3761] hover:underline mb-4"
            >
              ← Terug naar overzicht
            </button>
            <h1 className="text-[28px] font-extrabold text-[#0A3761] capitalize mb-6">
              {categorySlugFromUrl.replace(/-/g, ' ')}
            </h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {(activeUrlCategoryProducts.length ? activeUrlCategoryProducts : products).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isSaved={wishlist.includes(product.id)}
                  onToggleSave={handleToggleSave}
                  onCompare={(p) => navigatePath(`/product/${(p as Product & { slug?: string }).slug || p.id}`)}
                />
              ))}
            </div>
          </section>
        ) : pathname === '/blog' ? (
          <BlogListView
            posts={blogPosts}
            onOpenPost={(slug) => navigatePath(`/blog/${slug}`)}
            onBack={() => navigatePath('/')}
          />
        ) : activeBlog ? (
          <BlogDetailView
            post={activeBlog}
            wishlist={wishlist}
            onToggleSave={handleToggleSave}
            onCompare={setSelectedProduct}
            onBack={() => navigatePath('/blog')}
          />
        ) : activeCmsPage ? (
          <CmsPageView page={activeCmsPage} onBack={() => navigatePath('/')} />
        ) : (
          <>
            <HeroSection activeCategory={activeCategory} onQuickFilter={handleQuickFilter} />

            <CategoryGrid
              activeCategory={activeCategory}
              onSelectCategory={(cat) => {
                setActiveCategory(cat);
                if (cat !== 'all') {
                  setShowAllDeals(true);
                  setTimeout(() => scrollTo('prijsdalingen'), 80);
                }
              }}
            />

            <section
              id="prijsdalingen"
              className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-10 pb-8 scroll-mt-24"
            >
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="inline-flex items-center gap-2.5 text-[26px] font-extrabold tracking-tight text-[#0A3761]">
                    <Flame className="h-6 w-6 text-[#FF6600] fill-[#FF6600]/15" strokeWidth={2.2} />
                    <span>Beste Prijsdalingen van Vandaag</span>
                  </h2>
                  <p className="mt-1 text-[14px] text-slate-600">
                    Realtime laagste prijzen vergeleken met het gemiddelde van de afgelopen 90 dagen.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[13px]">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                    <label htmlFor="sort-products" className="sr-only">Sorteren op</label>
                    <select
                      id="sort-products"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="bg-transparent font-semibold text-[#0A3761] focus:outline-none cursor-pointer"
                    >
                      <option value="drop">Hoogste korting (%)</option>
                      <option value="price-asc">Laagste prijs</option>
                      <option value="rating">Beste beoordeling</option>
                    </select>
                  </div>

                  {!hasFilters && (
                    <button
                      type="button"
                      onClick={() => setShowAllDeals((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#FF6600] hover:text-[#E55B00] hover:underline whitespace-nowrap"
                    >
                      <span>{showAllDeals ? 'Toon top 4 deals' : `Bekijk alle prijsdalingen (${products.length})`}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {hasFilters && (
                <div className="mb-5 flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="text-slate-500 font-medium">Actieve filters:</span>
                  {activeCategoryLabel && (
                    <button
                      type="button"
                      onClick={() => setActiveCategory('all')}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A3761] px-3 py-1 text-[12px] font-semibold text-white"
                    >
                      <span>{activeCategoryLabel}</span>
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {activeStoreName && (
                    <button
                      type="button"
                      onClick={() => setActiveStore(null)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A3761] px-3 py-1 text-[12px] font-semibold text-white"
                    >
                      <span>Winkel: {activeStoreName}</span>
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A3761] px-3 py-1 text-[12px] font-semibold text-white"
                    >
                      <span>“{searchQuery.trim()}”</span>
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                      setActiveStore(null);
                    }}
                    className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#FF6600] hover:underline ml-1"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Wis filters</span>
                  </button>
                </div>
              )}

              {displayedProducts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <p className="text-[16px] font-bold text-[#0A3761]">Geen producten gevonden voor jouw zoekopdracht.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                      setActiveStore(null);
                    }}
                    className="mt-4 rounded-lg bg-[#FF6600] px-5 py-2.5 text-[13.5px] font-bold text-white"
                  >
                    Toon alle prijsdalingen
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {displayedProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isSaved={wishlist.includes(product.id)}
                      onToggleSave={handleToggleSave}
                      onCompare={(p) => {
                        const slug = (p as Product & { slug?: string }).slug;
                        if (slug) navigatePath(`/product/${slug}`);
                        else setSelectedProduct(p);
                      }}
                    />
                  ))}
                </div>
              )}
            </section>

            <TrustAndPartners activeStoreFilter={activeStore} onSelectStore={handleSelectStore} />

            {blogPosts.length > 0 && (
              <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pb-14">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
                  <h2 className="inline-flex items-center gap-2 text-[22px] font-bold text-[#0A3761]">
                    <BookOpen className="h-5 w-5 text-[#FF6600]" />
                    <span>Laatste Koopgidsen</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigatePath('/blog')}
                    className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[#FF6600] hover:underline whitespace-nowrap"
                  >
                    <span>Alle koopgidsen</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {blogPosts.slice(0, 2).map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => navigatePath(`/blog/${post.slug}`)}
                      className="group flex flex-col sm:flex-row items-stretch overflow-hidden rounded-xl border border-[#E2E8F0] bg-white text-left transition-all hover:border-[#0A3761]/30 hover:shadow-md"
                    >
                      {post.cover_image_url && (
                        <img
                          src={post.cover_image_url}
                          alt={post.title_nl}
                          referrerPolicy="no-referrer"
                          className="h-40 sm:h-auto sm:w-48 object-cover shrink-0"
                        />
                      )}
                      <div className="p-5 flex flex-col justify-center">
                        <span className="text-[11.5px] font-bold text-[#047857]">{post.category_label}</span>
                        <h3 className="mt-1 text-[16px] font-bold text-[#0A3761] group-hover:underline">{post.title_nl}</h3>
                        <p className="mt-1.5 text-[13px] text-slate-600 line-clamp-2">{post.excerpt_nl}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer
        cmsPages={cmsPages}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setShowAllDeals(true);
        }}
        onScrollTo={scrollTo}
        onNavigatePath={navigatePath}
      />

      {selectedProduct && (
        <PriceComparisonModal
          product={selectedProduct}
          isSaved={wishlist.includes(selectedProduct.id)}
          priceAlertTarget={priceAlerts[selectedProduct.id]}
          onClose={() => setSelectedProduct(null)}
          onToggleSave={handleToggleSave}
          onSetPriceAlert={handleSetPriceAlert}
          onStoreVisit={(storeName, title) => handleStoreVisit(storeName, title)}
        />
      )}

      <WishlistDrawer
        isOpen={wishlistOpen}
        products={savedProducts}
        onClose={() => setWishlistOpen(false)}
        onRemove={handleToggleSave}
        onCompare={setSelectedProduct}
        onClearAll={() => {
          setWishlist([]);
          showToast('Mijn lijst is geleegd.');
        }}
      />

      {loginOpen && (
        <LoginModal
          userEmail={userEmail}
          onClose={() => setLoginOpen(false)}
          onLogin={(email) => {
            setUserEmail(email);
            showToast(`Welkom terug, ${email.split('@')[0]}!`);
          }}
          onLogout={() => {
            setUserEmail(null);
            showToast('Je bent uitgelogd.');
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-up fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 flex items-center gap-2 rounded-xl bg-[#0A3761] px-4 py-3 text-[13.5px] font-semibold text-white shadow-xl border border-white/10 max-w-[92vw]"
        >
          <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
