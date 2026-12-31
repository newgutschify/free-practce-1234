import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Heart,
  LayoutGrid,
  List,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sofa,
  Star,
  Trees,
  Truck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ComparisonCategory, Product } from '../types/catalog';
import { ProductBrandLogo } from './ProductBrandLogo';
import { SafeRichText } from './SafeRichText';
import { StoreLogo } from './StoreLogo';

interface CategoryPageProps {
  category: ComparisonCategory | null;
  parentCategory: ComparisonCategory | null;
  categorySlug: string;
  allCategories: ComparisonCategory[];
  products: (Product & { slug?: string; categorySlug?: string })[];
  wishlist: string[];
  onToggleSave: (productId: string) => void;
  onCompare: (product: Product) => void;
  onNavigatePath: (path: string) => void;
}

type SortKey = 'drop' | 'price-asc' | 'price-desc' | 'rating';
type ViewMode = 'grid' | 'list';

function formatNlPrice(amount: number): string {
  return `€${amount.toLocaleString('nl-NL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getCategoryPath(cat: ComparisonCategory, _all: ComparisonCategory[]): string {
  return `/categorie/${cat.slug}`;
}

function ParentIcon({ slug, className }: { slug: string; className?: string }) {
  const cls = className ?? 'h-6 w-6';
  if (slug === 'binnen' || slug === 'indoor') return <Sofa className={cls} strokeWidth={1.9} />;
  if (slug === 'buiten' || slug === 'outdoor') return <Trees className={cls} strokeWidth={1.9} />;
  return <UtensilsCrossed className={cls} strokeWidth={1.9} />;
}

function StarRow({ rating, reviewCount }: { rating: number; reviewCount: number }) {
  const filled = Math.round(rating);
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5" aria-label={`Beoordeling ${rating} van 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={`h-3 w-3 ${
              n <= filled ? 'fill-[#F59E0B] text-[#F59E0B]' : 'fill-slate-100 text-slate-300'
            }`}
          />
        ))}
      </div>
      <span className="text-[11px] font-semibold text-slate-700 tabular-nums">
        {rating.toFixed(1).replace('.', ',')}
      </span>
      <span className="text-[11px] text-slate-400 tabular-nums">({reviewCount})</span>
    </div>
  );
}

function getCheapestOffer(product: Product) {
  if (!product.offers.length) return null;
  return [...product.offers].sort(
    (a, b) => a.price + a.shippingCost - (b.price + b.shippingCost),
  )[0];
}

export function CategoryPage({
  category,
  parentCategory,
  categorySlug,
  allCategories,
  products,
  wishlist,
  onToggleSave,
  onCompare,
  onNavigatePath,
}: CategoryPageProps) {
  const [sortBy, setSortBy] = useState<SortKey>('drop');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedStores, setSelectedStores] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState<number>(0);
  const [onlyDeals, setOnlyDeals] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Determine subcategory tabs: children if viewing parent, siblings if viewing subcategory
  const isParent = category ? category.parent_id === null : false;
  const subTabs = useMemo(() => {
    if (!category) return [];
    if (isParent) {
      return allCategories
        .filter((c) => c.parent_id === category.id && c.is_active)
        .sort((a, b) => a.sort_order - b.sort_order);
    }
    if (parentCategory) {
      return allCategories
        .filter((c) => c.parent_id === parentCategory.id && c.is_active)
        .sort((a, b) => a.sort_order - b.sort_order);
    }
    return [];
  }, [allCategories, category, isParent, parentCategory]);

  // Facets computed from products in this category
  const brandFacets = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => {
      const b = (p.brand || 'Overig').trim();
      map.set(b, (map.get(b) ?? 0) + 1);
    });
    return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [products]);

  const storeFacets = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    products.forEach((p) => {
      const seen = new Set<string>();
      p.offers.forEach((o) => {
        if (seen.has(o.storeId)) return;
        seen.add(o.storeId);
        const existing = map.get(o.storeId);
        if (existing) existing.count += 1;
        else map.set(o.storeId, { id: o.storeId, name: o.storeName, count: 1 });
      });
    });
    return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      if (selectedBrands.length > 0 && !selectedBrands.includes((p.brand || 'Overig').trim())) {
        return false;
      }
      if (
        selectedStores.length > 0 &&
        !p.offers.some((o) => selectedStores.includes(o.storeId))
      ) {
        return false;
      }
      if (min !== null && !Number.isNaN(min) && p.lowestPrice < min) return false;
      if (max !== null && !Number.isNaN(max) && p.lowestPrice > max) return false;
      if (minRating > 0 && p.rating < minRating) return false;
      if (onlyDeals && p.dropPercent <= 0) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.lowestPrice - b.lowestPrice;
      if (sortBy === 'price-desc') return b.lowestPrice - a.lowestPrice;
      if (sortBy === 'rating') return b.rating - a.rating || b.reviewCount - a.reviewCount;
      return b.dropPercent - a.dropPercent || b.savingsAmount - a.savingsAmount;
    });
  }, [products, selectedBrands, selectedStores, minPrice, maxPrice, minRating, onlyDeals, sortBy]);

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand],
    );
  };

  const toggleStore = (storeId: string) => {
    setSelectedStores((prev) =>
      prev.includes(storeId) ? prev.filter((s) => s !== storeId) : [...prev, storeId],
    );
  };

  const clearAllFilters = () => {
    setSelectedBrands([]);
    setSelectedStores([]);
    setMinPrice('');
    setMaxPrice('');
    setMinRating(0);
    setOnlyDeals(false);
  };

  const activeFilterCount =
    selectedBrands.length +
    selectedStores.length +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (onlyDeals ? 1 : 0);

  const pageTitle = category?.name_nl ?? categorySlug.replace(/-/g, ' ');
  const parentIconSlug = parentCategory?.slug ?? category?.slug ?? 'buiten';
  const lowestInCategory = products.length
    ? Math.min(...products.map((p) => p.lowestPrice))
    : null;

  const faqs = useMemo(() => {
    const custom = (category?.faqs ?? [])
      .map((f) => ({ q: f.question.trim(), a: f.answer.trim() }))
      .filter((f) => f.q && f.a);
    if (custom.length > 0) return custom;
    return [
      {
        q: `Hoe vergelijk ik de laagste prijs voor ${pageTitle}?`,
        a: `Dealyx.nl vergelijkt automatisch actuele aanbiedingen van betrouwbare Nederlandse winkels op totaalprijs inclusief eventuele verzendkosten. Klik op een product om alle winkels, levertijden en 90-dagen prijshistorie te bekijken.`,
      },
      {
        q: `Zijn alle prijzen in ${pageTitle} inclusief btw?`,
        a: `Ja, alle getoonde prijzen zijn inclusief btw en worden direct vergeleken met Nederlandse bouwmarkten en webshops zoals Bol.com, Coolblue, Praxis, Hornbach en FonQ.`,
      },
      {
        q: `Kan ik filteren op merk of winkel?`,
        a: `Gebruik de filters aan de linkerzijde (op mobiel via de knop "Filters") om direct te filteren op merk, webshop, prijsklasse, beoordeling of producten met actuele prijsdaling.`,
      },
    ];
  }, [category?.faqs, pageTitle]);

  useEffect(() => {
    if (!faqs.length) return;
    const scriptId = 'dealyx-category-faq-jsonld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();
    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    });
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [faqs]);

  const FilterPanel = (
    <div className="space-y-5">
      {/* Subcategories */}
      {subTabs.length > 0 && (
        <div className="pb-4 border-b border-slate-100">
          <h3 className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#0A3761] mb-2.5">
            {isParent ? 'Subcategorieën' : parentCategory?.name_nl ?? 'Categorieën'}
          </h3>
          <ul className="space-y-1">
            {!isParent && parentCategory && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigatePath(getCategoryPath(parentCategory, allCategories));
                    setMobileFiltersOpen(false);
                  }}
                  className="w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-[#0A3761] hover:bg-[#F0F4F8] text-left"
                >
                  <span>Alle {parentCategory.name_nl}</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {parentCategory.product_count ?? 0}
                  </span>
                </button>
              </li>
            )}
            {subTabs.map((sub) => {
              const active = category?.id === sub.id;
              return (
                <li key={sub.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigatePath(getCategoryPath(sub, allCategories));
                      setMobileFiltersOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-left transition-colors ${
                      active
                        ? 'bg-[#0A3761] text-white font-bold'
                        : 'text-slate-700 hover:bg-[#F0F4F8] hover:text-[#0A3761]'
                    }`}
                  >
                    <span className="truncate">{sub.name_nl}</span>
                    <span
                      className={`text-[11px] font-semibold tabular-nums shrink-0 ${
                        active ? 'text-white/90' : 'text-slate-400'
                      }`}
                    >
                      {sub.product_count ?? 0}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Only Deals toggle */}
      <div className="pb-4 border-b border-slate-100">
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-[13.5px] font-bold text-[#0F172A]">Alleen met prijsdaling</span>
          <input
            type="checkbox"
            checked={onlyDeals}
            onChange={(e) => setOnlyDeals(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#FF6600] accent-[#FF6600]"
          />
        </label>
      </div>

      {/* Price Range */}
      <div className="pb-4 border-b border-slate-100">
        <h3 className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#0A3761] mb-2.5">
          Prijsklasse (€)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min"
            className="h-9 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-[13px] focus:border-[#0A3761] focus:bg-white focus:outline-none tabular-nums"
          />
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max"
            className="h-9 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-[13px] focus:border-[#0A3761] focus:bg-white focus:outline-none tabular-nums"
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            { label: 'Tot €250', min: '', max: '250' },
            { label: '€250 – €600', min: '250', max: '600' },
            { label: '€600+', min: '600', max: '' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setMinPrice(preset.min);
                setMaxPrice(preset.max);
              }}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-[#0A3761] hover:text-[#0A3761]"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Brands */}
      {brandFacets.length > 0 && (
        <div className="pb-4 border-b border-slate-100">
          <h3 className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#0A3761] mb-2.5">
            Merken
          </h3>
          <div className="space-y-1.5">
            {brandFacets.map(([brand, count]) => (
              <label
                key={brand}
                className="flex items-center justify-between gap-2 rounded-md py-1 cursor-pointer hover:bg-slate-50 px-1 -mx-1"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(brand)}
                    onChange={() => toggleBrand(brand)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#0A3761] shrink-0"
                  />
                  <ProductBrandLogo brand={brand} size="xs" />
                </span>
                <span className="text-[11.5px] text-slate-400 tabular-nums shrink-0">{count}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Stores */}
      {storeFacets.length > 0 && (
        <div className="pb-4 border-b border-slate-100">
          <h3 className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#0A3761] mb-2.5">
            Webshops
          </h3>
          <div className="space-y-1.5">
            {storeFacets.map((store) => (
              <label
                key={store.id}
                className="flex items-center justify-between gap-2 rounded-md py-1 cursor-pointer hover:bg-slate-50 px-1 -mx-1"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedStores.includes(store.id)}
                    onChange={() => toggleStore(store.id)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#0A3761] shrink-0"
                  />
                  <span className="text-[13px] font-medium text-slate-700 truncate">
                    {store.name}
                  </span>
                </span>
                <span className="text-[11.5px] text-slate-400 tabular-nums shrink-0">
                  {store.count}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Rating */}
      <div>
        <h3 className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#0A3761] mb-2.5">
          Beoordeling
        </h3>
        <div className="space-y-1.5">
          {[
            { value: 4.5, label: '4,5 sterren & hoger' },
            { value: 4, label: '4,0 sterren & hoger' },
            { value: 0, label: 'Alle beoordelingen' },
          ].map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2 text-[13px] text-slate-700 cursor-pointer py-0.5"
            >
              <input
                type="radio"
                name="minRating"
                checked={minRating === opt.value}
                onChange={() => setMinRating(opt.value)}
                className="accent-[#0A3761]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#FF6600]/30 bg-[#FFF4EC] py-2 text-[12.5px] font-bold text-[#FF6600] hover:bg-[#FF6600] hover:text-white transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset filters ({activeFilterCount})</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-[#F8FAFC] min-h-[70vh]">
      {/* Breadcrumb + Category Header Band */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-5 pb-6">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-slate-500 mb-4"
          >
            <button
              type="button"
              onClick={() => onNavigatePath('/')}
              className="hover:text-[#0A3761] font-medium"
            >
              Home
            </button>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
            {parentCategory && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigatePath(getCategoryPath(parentCategory, allCategories))}
                  className="hover:text-[#0A3761] font-medium"
                >
                  {parentCategory.name_nl}
                </button>
                <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
              </>
            )}
            <span className="font-bold text-[#0A3761]">{pageTitle}</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${
                  parentIconSlug === 'buiten' || parentIconSlug === 'outdoor'
                    ? 'bg-emerald-50 border-emerald-200/70 text-emerald-700'
                    : parentIconSlug === 'keuken-eten' || parentIconSlug === 'dining-kitchen'
                      ? 'bg-orange-50 border-orange-200/70 text-[#C2410C]'
                      : 'bg-sky-50 border-sky-200/70 text-[#0A3761]'
                }`}
              >
                <ParentIcon slug={parentIconSlug} className="h-7 w-7" />
              </div>
              <div className="min-w-0">
                <h1 className="text-[26px] sm:text-[32px] font-extrabold tracking-tight text-[#0A3761] leading-tight">
                  {pageTitle}
                </h1>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-slate-600 max-w-[68ch]">
                  {category?.description_nl ||
                    `Vergelijk de actuele prijzen en aanbiedingen voor ${pageTitle} bij vertrouwde Nederlandse webshops op Dealyx.nl.`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-left">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Producten
                </span>
                <span className="text-[19px] font-extrabold text-[#0A3761] tabular-nums leading-tight">
                  {products.length}
                </span>
              </div>
              {lowestInCategory !== null && (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-left">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Vanaf
                  </span>
                  <span className="text-[19px] font-extrabold text-[#FF6600] tabular-nums leading-tight">
                    {formatNlPrice(lowestInCategory)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Subcategory Horizontal Switcher */}
          {subTabs.length > 0 && (
            <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
              {!isParent && parentCategory && (
                <button
                  type="button"
                  onClick={() => onNavigatePath(getCategoryPath(parentCategory, allCategories))}
                  className="shrink-0 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-[12.5px] font-semibold text-slate-700 hover:border-[#0A3761] hover:text-[#0A3761] transition-colors whitespace-nowrap"
                >
                  Alles in {parentCategory.name_nl}
                </button>
              )}
              {subTabs.map((sub) => {
                const isActive = category?.id === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onNavigatePath(getCategoryPath(sub, allCategories))}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors whitespace-nowrap ${
                      isActive
                        ? 'border-[#0A3761] bg-[#0A3761] text-white shadow-sm'
                        : 'border-[#E2E8F0] bg-white text-slate-700 hover:border-[#0A3761]/40 hover:bg-[#F0F4F8] hover:text-[#0A3761]'
                    }`}
                  >
                    <span>{sub.name_nl}</span>
                    {typeof sub.product_count === 'number' && sub.product_count > 0 && (
                      <span
                        className={`text-[11px] tabular-nums ${
                          isActive ? 'text-white/80' : 'text-slate-400'
                        }`}
                      >
                        ({sub.product_count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Main Catalog Layout: Sidebar + Products */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 py-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Left Filter Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-[140px] rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_3px_rgba(10,55,97,0.04)]">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="inline-flex items-center gap-2 text-[14.5px] font-extrabold text-[#0A3761]">
                <SlidersHorizontal className="h-4 w-4 text-[#FF6600]" />
                <span>Filters</span>
              </div>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-[12px] font-bold text-[#FF6600] hover:underline"
                >
                  Wis ({activeFilterCount})
                </button>
              )}
            </div>
            {FilterPanel}
          </aside>

          {/* Right Product Listing Column */}
          <div className="lg:col-span-9 min-w-0">
            {/* Toolbar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(10,55,97,0.03)]">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-[#0A3761]/25 bg-[#F0F4F8] px-3 py-1.5 text-[12.5px] font-bold text-[#0A3761]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                </button>
                <span className="text-[13.5px] font-semibold text-slate-700">
                  <strong className="text-[#0A3761] tabular-nums">{filteredProducts.length}</strong>{' '}
                  {filteredProducts.length === 1 ? 'resultaat' : 'resultaten'}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <label className="hidden sm:inline text-[12.5px] font-medium text-slate-500" htmlFor="cat-sort">
                  Sorteren:
                </label>
                <select
                  id="cat-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="h-9 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-[13px] font-semibold text-[#0A3761] focus:border-[#0A3761] focus:bg-white focus:outline-none"
                >
                  <option value="drop">Grootste prijsval</option>
                  <option value="price-asc">Laagste prijs eerst</option>
                  <option value="price-desc">Hoogste prijs eerst</option>
                  <option value="rating">Beste beoordeling</option>
                </select>

                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Rasterweergave"
                    className={`rounded-md p-1.5 transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-[#0A3761] text-white shadow-sm'
                        : 'text-slate-500 hover:text-[#0A3761]'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="Lijstweergave"
                    className={`rounded-md p-1.5 transition-colors ${
                      viewMode === 'list'
                        ? 'bg-[#0A3761] text-white shadow-sm'
                        : 'text-slate-500 hover:text-[#0A3761]'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active filter chips */}
            {activeFilterCount > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {selectedBrands.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBrand(b)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0A3761] px-3 py-1 text-[12px] font-semibold text-white"
                  >
                    <span>Merk: {b}</span>
                    <X className="h-3 w-3" />
                  </button>
                ))}
                {selectedStores.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleStore(s)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0A3761] px-3 py-1 text-[12px] font-semibold text-white capitalize"
                  >
                    <span>Winkel: {s}</span>
                    <X className="h-3 w-3" />
                  </button>
                ))}
                {(minPrice || maxPrice) && (
                  <button
                    type="button"
                    onClick={() => {
                      setMinPrice('');
                      setMaxPrice('');
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#0A3761] px-3 py-1 text-[12px] font-semibold text-white"
                  >
                    <span>
                      €{minPrice || '0'} – €{maxPrice || '∞'}
                    </span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {onlyDeals && (
                  <button
                    type="button"
                    onClick={() => setOnlyDeals(false)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#FF6600] px-3 py-1 text-[12px] font-semibold text-white"
                  >
                    <span>Alleen prijsdalingen</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-[12px] font-bold text-[#FF6600] hover:underline ml-1"
                >
                  Alles wissen
                </button>
              </div>
            )}

            {/* Empty State */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <p className="text-[17px] font-extrabold text-[#0A3761]">
                  {products.length === 0
                    ? `Er staan nog geen producten in ${pageTitle}.`
                    : 'Geen producten gevonden met de gekozen filters.'}
                </p>
                <p className="mt-1.5 text-[14px] text-slate-500 max-w-[46ch] mx-auto">
                  {products.length === 0
                    ? 'Zodra je producten aan deze categorie koppelt in het beheerportaal, verschijnen ze hier automatisch met prijsvergelijking en merklogo.'
                    : 'Pas je filters aan of reset alle selecties om weer alle producten te zien.'}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {activeFilterCount > 0 ? (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="rounded-lg bg-[#FF6600] px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#E55B00]"
                    >
                      Reset alle filters
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigatePath('/')}
                      className="rounded-lg bg-[#0A3761] px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#11497D]"
                    >
                      Terug naar home
                    </button>
                  )}
                </div>
              </div>
            ) : viewMode === 'grid' ? (
              /* IDEALO-STYLE CLEAN GRID VIEW (matches homepage card aesthetic + brand logo next to price) */
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredProducts.map((product) => {
                  const isSaved = wishlist.includes(product.id);
                  const cheapest = getCheapestOffer(product);
                  return (
                    <article
                      key={product.id}
                      className="group relative flex h-full flex-col rounded-xl border border-[#E2E8F0] bg-white transition-all duration-150 hover:border-[#0A3761]/35 hover:shadow-md"
                    >
                      {product.dropPercent > 0 && (
                        <span className="absolute left-2.5 top-2.5 z-10 rounded-[4px] bg-[#FF6600] px-1.5 py-0.5 text-[11px] font-extrabold text-white leading-tight tabular-nums shadow-sm">
                          -{product.dropPercent}%
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onToggleSave(product.id)}
                        aria-label={isSaved ? `${product.title} verwijderen uit verlanglijst` : `${product.title} opslaan`}
                        aria-pressed={isSaved}
                        className={`absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border bg-white transition-colors ${
                          isSaved
                            ? 'border-[#FF6600] bg-[#FFF4EC] text-[#FF6600]'
                            : 'border-[#0A3761]/30 text-[#0A3761] hover:border-[#0A3761] hover:bg-[#F0F4F8]'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#FF6600]' : ''}`} strokeWidth={2} />
                      </button>

                      {/* Image */}
                      <button
                        type="button"
                        onClick={() => onCompare(product)}
                        className="relative mx-3 mt-3 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-white p-2"
                      >
                        <img
                          src={product.image}
                          alt={product.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      </button>

                      {/* Card Body */}
                      <div className="flex flex-1 flex-col px-4 pb-4 pt-2">
                        <div className="flex flex-wrap items-center gap-1.5 min-h-[18px]">
                          {product.dropPercent >= 20 && (
                            <span className="rounded-[3px] bg-[#0A3761] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white leading-none">
                              Bestseller
                            </span>
                          )}
                          <span className="text-[11px] font-medium text-slate-500 truncate">
                            {product.categoryLabel}
                          </span>
                        </div>

                        <h2 className="mt-1.5 min-h-[40px] text-[14px] font-bold leading-[1.35] text-[#0F172A] group-hover:text-[#0A3761]">
                          <button
                            type="button"
                            onClick={() => onCompare(product)}
                            className="text-left line-clamp-2 hover:underline underline-offset-2 decoration-[#0A3761]/30"
                          >
                            {product.title}
                          </button>
                        </h2>

                        <div className="mt-1.5">
                          <StarRow rating={product.rating} reviewCount={product.reviewCount} />
                        </div>

                        {/* Price + Brand Logo Row */}
                        <div className="mt-auto pt-3.5 border-t border-slate-100">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-1">
                                <span className="text-[11px] font-medium text-slate-500">vanaf</span>
                                <span className="text-[18px] font-extrabold tracking-tight text-[#FF6600] tabular-nums leading-none">
                                  {formatNlPrice(product.lowestPrice)}
                                </span>
                              </div>
                              {product.savingsAmount > 0 && (
                                <span className="mt-1 inline-block text-[11px] font-bold text-[#047857] tabular-nums">
                                  Bespaar €{product.savingsAmount.toLocaleString('nl-NL')},-
                                </span>
                              )}
                            </div>

                            <ProductBrandLogo brand={product.brand} size="xs" />
                          </div>

                          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11.5px] text-slate-500">
                            <span className="truncate">
                              {product.offers.length} {product.offers.length === 1 ? 'winkel' : 'winkels'}
                            </span>
                            {cheapest && (
                              <span className="shrink-0">
                                <StoreLogo storeId={cheapest.storeId} size="sm" />
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => onCompare(product)}
                            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0A3761] px-3.5 py-2 text-[13px] font-bold text-white transition-colors hover:bg-[#FF6600]"
                          >
                            <span>Vergelijk prijzen</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              /* IDEALO-STYLE HORIZONTAL LIST COMPARISON VIEW */
              <div className="space-y-3">
                {filteredProducts.map((product) => {
                  const isSaved = wishlist.includes(product.id);
                  const cheapest = getCheapestOffer(product);
                  return (
                    <article
                      key={product.id}
                      className="group relative flex flex-col sm:flex-row gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4 transition-all hover:border-[#0A3761]/35 hover:shadow-md"
                    >
                      {/* Thumbnail */}
                      <button
                        type="button"
                        onClick={() => onCompare(product)}
                        className="relative flex sm:w-[168px] shrink-0 aspect-[4/3] items-center justify-center rounded-lg bg-[#F8FAFC] p-2.5 overflow-hidden"
                      >
                        {product.dropPercent > 0 && (
                          <span className="absolute left-2 top-2 rounded-[4px] bg-[#FF6600] px-1.5 py-0.5 text-[10.5px] font-extrabold text-white tabular-nums">
                            -{product.dropPercent}%
                          </span>
                        )}
                        <img
                          src={product.image}
                          alt={product.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                        />
                      </button>

                      {/* Info */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <ProductBrandLogo brand={product.brand} size="xs" />
                            <span className="text-[11.5px] font-medium text-slate-500">
                              {product.categoryLabel}
                            </span>
                          </div>
                          <h2 className="text-[16px] font-extrabold text-[#0F172A] group-hover:text-[#0A3761] leading-snug">
                            <button
                              type="button"
                              onClick={() => onCompare(product)}
                              className="text-left hover:underline underline-offset-2"
                            >
                              {product.title}
                            </button>
                          </h2>
                          <div className="mt-1">
                            <StarRow rating={product.rating} reviewCount={product.reviewCount} />
                          </div>
                          <p className="mt-2 text-[13px] text-slate-600 line-clamp-2">
                            {product.shortDesc}
                          </p>
                        </div>

                        {product.specs.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {product.specs.slice(0, 3).map((spec) => (
                              <span
                                key={spec}
                                className="rounded bg-[#F0F4F8] px-2 py-0.5 text-[11px] font-medium text-[#0A3761]"
                              >
                                {spec}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right Price & Action Block */}
                      <div className="sm:w-[210px] shrink-0 flex sm:flex-col justify-between sm:items-end gap-3 border-t sm:border-t-0 sm:border-l border-slate-100 pt-3 sm:pt-0 sm:pl-4">
                        <div className="sm:text-right">
                          <div className="flex sm:justify-end items-baseline gap-1">
                            <span className="text-[11px] text-slate-500">vanaf</span>
                            <span className="text-[22px] font-extrabold tracking-tight text-[#FF6600] tabular-nums leading-none">
                              {formatNlPrice(product.lowestPrice)}
                            </span>
                          </div>
                          <div className="mt-1 flex sm:justify-end items-center gap-1.5">
                            <ProductBrandLogo brand={product.brand} size="xs" />
                            {product.savingsAmount > 0 && (
                              <span className="text-[11px] font-bold text-[#047857] tabular-nums">
                                -€{product.savingsAmount.toLocaleString('nl-NL')}
                              </span>
                            )}
                          </div>
                          {cheapest && (
                            <div className="mt-2 flex sm:justify-end items-center gap-1.5 text-[11.5px] text-slate-500">
                              <StoreLogo storeId={cheapest.storeId} size="sm" />
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 w-auto sm:w-full">
                          <button
                            type="button"
                            onClick={() => onCompare(product)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13px] font-bold text-white hover:bg-[#E55B00] whitespace-nowrap"
                          >
                            <span>Vergelijk ({product.offers.length})</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleSave(product.id)}
                            aria-label="Opslaan in verlanglijst"
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                              isSaved
                                ? 'border-[#FF6600] bg-[#FFF4EC] text-[#FF6600]'
                                : 'border-slate-200 bg-white text-[#0A3761] hover:border-[#0A3761]'
                            }`}
                          >
                            <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#FF6600]' : ''}`} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Trust Strip */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Onafhankelijke vergelijking',
                  desc: 'Eerlijke sortering op laagste totaalprijs inclusief verzending.',
                },
                {
                  icon: Truck,
                  title: 'Actuele levertijden',
                  desc: 'Direct inzicht in voorraad en bezorgopties in Nederland.',
                },
                {
                  icon: Star,
                  title: 'Topmerken & bouwmarkten',
                  desc: 'Bol.com, Coolblue, Praxis, Hornbach, FonQ en meer.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F0F4F8] text-[#0A3761]">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <h3 className="text-[13px] font-bold text-[#0A3761]">{item.title}</h3>
                      <p className="mt-0.5 text-[12px] text-slate-500 leading-snug">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Category SEO Bottom Content */}
            {category?.bottom_content_nl?.trim() && (
              <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-7">
                <SafeRichText content={category.bottom_content_nl} />
              </div>
            )}

            {/* Category SEO FAQs */}
            <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-6">
              <h2 className="text-[19px] font-extrabold text-[#0A3761]">
                Veelgestelde vragen over {pageTitle}
              </h2>
              <div className="mt-4 divide-y divide-slate-100">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={faq.q} className="py-3">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-3 text-left text-[14px] font-bold text-[#0F172A] hover:text-[#0A3761]"
                        aria-expanded={isOpen}
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${
                            isOpen ? 'rotate-180 text-[#FF6600]' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0A3761]/50 backdrop-blur-[1px]"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-[330px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <span className="inline-flex items-center gap-2 text-[15px] font-extrabold text-[#0A3761]">
                <SlidersHorizontal className="h-4 w-4 text-[#FF6600]" />
                Filters
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Sluit filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{FilterPanel}</div>
            <div className="border-t border-slate-100 p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full rounded-lg bg-[#0A3761] py-2.5 text-[14px] font-bold text-white"
              >
                Toon {filteredProducts.length} {filteredProducts.length === 1 ? 'resultaat' : 'resultaten'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
