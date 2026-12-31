import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  X,
} from 'lucide-react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';

const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);
const GutscheineApp = lazy(() =>
  import('./components/gutscheine/GutscheineApp').then((m) => ({ default: m.GutscheineApp })),
);
import { CategoryPage } from './components/CategoryPage';
import { IdealoHome } from './components/IdealoHome';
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
import { WishlistDrawer } from './components/WishlistDrawer';
import { DEFAULT_COMPARISON_CATEGORIES, PARTNER_STORES, PRODUCTS } from './data/catalog';
import { apiRequest } from './lib/api';
import { CategoryId, ComparisonCategory, Product, StoreId } from './types/catalog';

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
  category_ids?: string[];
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

function mapStoreId(slug: string): StoreId {
  const allowed: StoreId[] = ['bol', 'coolblue', 'praxis', 'hornbach', 'gamma', 'karwei', 'fonq', 'leenbakker'];
  return allowed.includes(slug as StoreId) ? (slug as StoreId) : 'bol';
}

function buildCategoryUrl(selectedSlug: string, categories: ComparisonCategory[]): string {
  const cat = categories.find((c) => c.slug === selectedSlug || c.id === selectedSlug);
  return `/categorie/${cat ? cat.slug : selectedSlug}`;
}

function matchesCategoryFilter(
  product: Product & { slug?: string; categorySlug?: string },
  selectedSlug: string,
  categories: ComparisonCategory[],
): boolean {
  if (!selectedSlug || selectedSlug === 'all') return true;
  const target = categories.find((c) => c.slug === selectedSlug || c.id === selectedSlug);
  if (!target) {
    return (
      product.category === selectedSlug ||
      product.categorySlug === selectedSlug ||
      product.primaryCategoryId === selectedSlug ||
      (product.categoryIds ?? []).includes(selectedSlug)
    );
  }
  const matchIds = new Set<string>([target.id]);
  const matchSlugs = new Set<string>([target.slug]);
  if (target.parent_id === null) {
    categories
      .filter((sub) => sub.parent_id === target.id)
      .forEach((sub) => {
        matchIds.add(sub.id);
        matchSlugs.add(sub.slug);
      });
  }
  return (
    (product.primaryCategoryId ? matchIds.has(product.primaryCategoryId) : false) ||
    (product.categoryIds ?? []).some((cid) => matchIds.has(cid)) ||
    (product.categorySlug ? matchSlugs.has(product.categorySlug) : false) ||
    matchSlugs.has(product.category)
  );
}

function mapApiProduct(p: ApiProduct): Product & { slug?: string; categorySlug?: string } {
  const names = p.offers.slice(0, 3).map((o) => o.merchant_name).join(', ');
  return {
    id: p.id,
    slug: p.slug,
    categorySlug: p.category_slug,
    primaryCategoryId: p.primary_category_id,
    categoryIds: p.category_ids ?? [p.primary_category_id],
    brand: p.brand || 'MERK',
    title: p.title_nl,
    shortDesc: p.description_nl,
    category: p.category_slug || p.primary_category_id || 'buiten',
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
  const [activeNavStrip, setActiveNavStrip] = useState<string>('deals');
  const [activeStore, setActiveStore] = useState<StoreId | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('drop');

  const [products, setProducts] = useState<(Product & { slug?: string; categorySlug?: string })[]>(PRODUCTS);
  const [apiCategories, setApiCategories] = useState<ComparisonCategory[]>(DEFAULT_COMPARISON_CATEGORIES);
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
  const isGutscheineRoute =
    pathname === '/kortingscode' ||
    pathname.startsWith('/kortingscode/') ||
    pathname === '/gutscheine' ||
    pathname.startsWith('/gutscheine/');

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
        categories?: ComparisonCategory[];
        products: ApiProduct[];
        cms_pages: PublicCmsPage[];
        blog_posts: (Omit<PublicBlogPost, 'products'> & { products: ApiProduct[] })[];
      }>('/api/public/comparison');

      if (res.categories?.length) {
        setApiCategories(res.categories);
      }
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
      const matchesCat = matchesCategoryFilter(product, activeCategory, apiCategories);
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
  }, [products, apiCategories, activeCategory, activeStore, searchQuery, sortBy]);

  const displayedProducts = filteredProducts;

  const savedProducts = useMemo(() => products.filter((p) => wishlist.includes(p.id)), [products, wishlist]);

  // Independent SEO title, meta description, canonical & robots for Dealyx.nl
  useEffect(() => {
    if (isAdminRoute || isGutscheineRoute) return;
    const ensureMeta = (name: string) => {
      let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('name', name);
        document.head.appendChild(el);
      }
      return el;
    };
    const setCanonical = (href: string) => {
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
    };

    const metaDesc = ensureMeta('description');
    const metaRobots = ensureMeta('robots');
    const origin = window.location.origin;

    const prodMatch = pathname.match(/^\/(?:producten|products?)\/([^/]+)$/);
    if (prodMatch) {
      const prod = products.find((p) => p.slug === prodMatch[1] || p.id === prodMatch[1]);
      if (prod) {
        document.title = `${prod.title} prijzen vergelijken | Dealyx.nl`;
        metaDesc.setAttribute(
          'content',
          prod.shortDesc ||
            `Vergelijk de laagste prijs voor ${prod.title} bij ${prod.offers.length} Nederlandse winkels op Dealyx.nl.`,
        );
        metaRobots.setAttribute('content', 'index, follow');
        setCanonical(`${origin}/producten/${prod.slug || prod.id}`);
        return;
      }
    }

    const catMatch = pathname.match(/^\/(?:categorie|category)\/([^/]+)(?:\/([^/]+))?$/);
    if (catMatch) {
      const slug = catMatch[2] || catMatch[1];
      const cat = apiCategories.find((c) => c.slug === slug || c.id === slug);
      const label = cat?.name_nl ?? slug.replace(/-/g, ' ');
      document.title = cat?.meta_title?.trim() || `${label} vergelijken | Dealyx.nl`;
      metaDesc.setAttribute(
        'content',
        cat?.meta_description?.trim() ||
          cat?.description_nl?.trim() ||
          `Vergelijk actuele prijzen en aanbiedingen voor ${label} bij Nederlandse winkels op Dealyx.nl.`,
      );
      metaRobots.setAttribute('content', cat?.robots_index === false ? 'noindex, follow' : 'index, follow');
      const fallbackCanonical = cat
        ? `${origin}/categorie/${cat.slug}`
        : `${origin}/categorie/${slug}`;
      setCanonical(cat?.canonical_url?.trim() || fallbackCanonical);
      return;
    }

    if (pathname.startsWith('/blog/')) {
      const blogSlug = pathname.slice(6);
      const post = blogPosts.find((b) => b.slug === blogSlug);
      if (post) {
        document.title = post.meta_title?.trim() || `${post.title_nl} | Dealyx.nl`;
        metaDesc.setAttribute('content', post.meta_description?.trim() || post.excerpt_nl);
        metaRobots.setAttribute('content', 'index, follow');
        setCanonical(post.canonical_url?.trim() || `${origin}/blog/${post.slug}`);
        return;
      }
    }

    if (pathname === '/blog') {
      document.title = 'Blog & Bespaartips | Dealyx.nl';
      metaDesc.setAttribute(
        'content',
        'Praktische koopgidsen, bespaartips en actueel advies voor wonen, tuin en slim online shoppen op Dealyx.nl.',
      );
      metaRobots.setAttribute('content', 'index, follow');
      setCanonical(`${origin}/blog`);
      return;
    }

    const pageSlug =
      pathname !== '/' &&
      !pathname.startsWith('/producten/') &&
      !pathname.startsWith('/products/') &&
      !pathname.startsWith('/product/')
        ? pathname.slice(1)
        : null;
    const cmsPage = pageSlug ? cmsPages.find((p) => p.slug === pageSlug) : null;
    if (cmsPage) {
      document.title = cmsPage.meta_title?.trim() || `${cmsPage.title_nl} | Dealyx.nl`;
      metaDesc.setAttribute(
        'content',
        cmsPage.meta_description?.trim() || `${cmsPage.title_nl} – Dealyx.nl.`,
      );
      metaRobots.setAttribute('content', 'index, follow');
      setCanonical(cmsPage.canonical_url?.trim() || `${origin}/${cmsPage.slug}`);
      return;
    }

    document.title = 'Dealyx.nl – Prijsvergelijker & Beste Deals voor Nederland';
    metaDesc.setAttribute(
      'content',
      'Vergelijk realtime de laagste prijzen voor de beste producten bij vertrouwde Nederlandse webshops op Dealyx.nl.',
    );
    metaRobots.setAttribute('content', 'index, follow');
    setCanonical(`${origin}${pathname === '/' ? '/' : pathname}`);
  }, [isAdminRoute, isGutscheineRoute, pathname, apiCategories, products, cmsPages, blogPosts]);

  // Normalize legacy English/nested URLs client-side to clean 100% Dutch URLs
  useEffect(() => {
    if (isAdminRoute || isGutscheineRoute) return;
    const mapParent: Record<string, string> = {
      indoor: 'binnen',
      outdoor: 'buiten',
      'dining-kitchen': 'keuken-eten',
    };
    const nestedCat = pathname.match(/^\/(?:categorie|category)\/[^/]+\/([a-z0-9-]+)\/?$/i);
    if (nestedCat) {
      const slug = mapParent[nestedCat[1].toLowerCase()] || nestedCat[1];
      const next = `/categorie/${slug}`;
      window.history.replaceState({}, '', next);
      setPathname(next);
      return;
    }
    const englishCat = pathname.match(/^\/category\/([a-z0-9-]+)\/?$/i);
    if (englishCat) {
      const slug = mapParent[englishCat[1].toLowerCase()] || englishCat[1];
      const next = `/categorie/${slug}`;
      window.history.replaceState({}, '', next);
      setPathname(next);
      return;
    }
    const oldParent = pathname.match(/^\/categorie\/(indoor|outdoor|dining-kitchen)\/?$/i);
    if (oldParent) {
      const next = `/categorie/${mapParent[oldParent[1].toLowerCase()]}`;
      window.history.replaceState({}, '', next);
      setPathname(next);
      return;
    }
    const legacyProd = pathname.match(/^\/products?\/([a-z0-9-]+)\/?$/i);
    if (legacyProd) {
      const next = `/producten/${legacyProd[1]}`;
      window.history.replaceState({}, '', next);
      setPathname(next);
    }
  }, [isAdminRoute, isGutscheineRoute, pathname]);

  // ==========================================
  // ROUTE GROUP 1: UNIFIED PROTECTED /admin
  // ==========================================
  if (isAdminRoute) {
    return (
      <>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#0A3761] font-semibold text-[14px]">
              Beheerpaneel laden...
            </div>
          }
        >
          <AdminDashboard
            onBackToSite={(target = '/') => navigatePath(target)}
            onCatalogUpdated={loadComparisonCatalog}
            onToast={showToast}
          />
        </Suspense>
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
  // ROUTE GROUP 2: STANDALONE /kortingscode
  // ZERO shared Header, Footer, State or Cross-Links
  // ==========================================
  if (isGutscheineRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#0A3761] font-semibold text-[14px]">
            Dealyx aanbiedingen laden...
          </div>
        }
      >
        <GutscheineApp pathname={pathname} onNavigate={navigatePath} />
      </Suspense>
    );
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
    setActiveNavStrip('deals');
    setActiveStore(null);
    setSortBy('drop');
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

  const openCategoryPage = (category: CategoryId) => {
    if (category === 'all') {
      setActiveCategory('all');
      setActiveNavStrip('deals');
      navigatePath('/');
      return;
    }
    setActiveCategory('all');
    setActiveNavStrip(category);
    navigatePath(buildCategoryUrl(category, apiCategories));
  };

  const handleSelectStripItem = (itemId: string, category?: CategoryId) => {
    setActiveNavStrip(itemId);
    if (itemId === 'deals') {
      navigatePath('/');
      setActiveCategory('all');
      setActiveStore(null);
      setTimeout(() => scrollTo('actuele-deals'), 80);
      return;
    }
    if (category) {
      openCategoryPage(category);
    }
  };

  const handleOpenAlerts = () => {
    const count = Object.keys(priceAlerts).length;
    if (count > 0) {
      showToast(`Je hebt ${count} actieve prijsalert${count === 1 ? '' : 's'} ingesteld.`);
      setWishlistOpen(true);
    } else {
      showToast('Kies een product en stel direct een prijsalert in.');
    }
  };

  const productMatch = pathname.match(/^\/(?:producten|products?)\/([^/]+)$/);
  const activeProductDetail = productMatch
    ? products.find((p) => p.slug === productMatch[1] || p.id === productMatch[1])
    : null;

  const categoryMatch = pathname.match(/^\/(?:categorie|category)\/([^/]+)(?:\/([^/]+))?$/);
  const categorySlugFromUrl = categoryMatch ? categoryMatch[2] || categoryMatch[1] : null;
  const activeUrlCategoryObj = categorySlugFromUrl
    ? apiCategories.find((c) => c.slug === categorySlugFromUrl || c.id === categorySlugFromUrl) ?? null
    : null;
  const activeUrlParentObj =
    activeUrlCategoryObj?.parent_id
      ? apiCategories.find((c) => c.id === activeUrlCategoryObj.parent_id) ?? null
      : null;
  const activeUrlCategoryProducts = categorySlugFromUrl
    ? products.filter((p) => matchesCategoryFilter(p, categorySlugFromUrl, apiCategories))
    : [];

  const activeBlogSlug = pathname.startsWith('/blog/') ? pathname.slice(6) : null;
  const activeBlog = activeBlogSlug ? blogPosts.find((b) => b.slug === activeBlogSlug) : null;
  const activeCmsSlug =
    pathname !== '/' &&
    pathname !== '/blog' &&
    !pathname.startsWith('/blog/') &&
    !pathname.startsWith('/producten/') &&
    !pathname.startsWith('/products/') &&
    !pathname.startsWith('/product/') &&
    !pathname.startsWith('/categorie/') &&
    !pathname.startsWith('/category/')
      ? pathname.slice(1)
      : null;
  const activeCmsPage = activeCmsSlug ? cmsPages.find((p) => p.slug === activeCmsSlug) : null;

  const activeCategoryLabel =
    activeCategory === 'all'
      ? null
      : apiCategories.find((c) => c.slug === activeCategory || c.id === activeCategory)?.name_nl ??
        activeCategory.replace(/-/g, ' ');
  const activeStoreName = activeStore
    ? PARTNER_STORES.find((s) => s.id === activeStore)?.name ?? activeStore
    : null;
  const hasFilters = Boolean(activeCategory !== 'all' || activeStore || searchQuery.trim());

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header
        searchQuery={searchQuery}
        activeNavStrip={activeNavStrip}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => {
          navigatePath('/');
          setTimeout(() => scrollTo('filter-resultaten'), 80);
        }}
        onSelectStripItem={handleSelectStripItem}
        onNavigatePath={navigatePath}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenAlerts={handleOpenAlerts}
        onOpenLogin={() => setLoginOpen(true)}
        onResetHome={handleResetHome}
        wishlistCount={wishlist.length}
        alertCount={Object.keys(priceAlerts).length}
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
          <CategoryPage
            key={categorySlugFromUrl}
            category={activeUrlCategoryObj}
            parentCategory={activeUrlParentObj}
            categorySlug={categorySlugFromUrl}
            allCategories={apiCategories}
            products={activeUrlCategoryProducts}
            wishlist={wishlist}
            onToggleSave={handleToggleSave}
            onCompare={(p) => {
              const slug = (p as Product & { slug?: string }).slug;
              if (slug) navigatePath(`/producten/${slug}`);
              else setSelectedProduct(p);
            }}
            onNavigatePath={navigatePath}
          />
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
            {hasFilters && (
              <section
                id="filter-resultaten"
                className="bg-[#EDF2F7] border-b border-[#E2E8F0] py-8 scroll-mt-32"
              >
                <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-[13px]">
                      <span className="font-bold text-[#0A3761] text-[18px] mr-2">
                        Zoekresultaten ({displayedProducts.length})
                      </span>
                      {activeCategoryLabel && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCategory('all');
                            setActiveNavStrip('deals');
                          }}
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
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveCategory('all');
                        setActiveNavStrip('deals');
                        setActiveStore(null);
                      }}
                      className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#FF6600] hover:underline"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Wis filters</span>
                    </button>
                  </div>

                  {displayedProducts.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                      <p className="text-[15.5px] font-bold text-[#0A3761]">
                        Geen producten gevonden voor jouw zoekopdracht.
                      </p>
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
                            if (slug) navigatePath(`/producten/${slug}`);
                            else setSelectedProduct(p);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            <IdealoHome
              products={products}
              categories={apiCategories}
              activeCategory={activeCategory}
              wishlist={wishlist}
              onToggleSave={handleToggleSave}
              onCompare={(p) => {
                const slug = (p as Product & { slug?: string }).slug;
                if (slug) navigatePath(`/producten/${slug}`);
                else setSelectedProduct(p);
              }}
              onSelectCategory={openCategoryPage}
              onNavigatePath={navigatePath}
              onToast={showToast}
            />
          </>
        )}
      </main>

      <Footer
        cmsPages={cmsPages}
        categories={apiCategories}
        onSelectCategory={openCategoryPage}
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
          onStoreVisit={(storeName, title) =>
            showToast(
              title
                ? `Aanbieding bij ${storeName} geselecteerd (${title}).`
                : `Doorverwijzing naar ${storeName} geactiveerd.`,
            )
          }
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
