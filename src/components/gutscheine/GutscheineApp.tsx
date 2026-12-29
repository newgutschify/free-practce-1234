import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  ExternalLink,
  Home,
  Minus,
  Plane,
  Plus,
  Search,
  ShieldCheck,
  Shirt,
  Smartphone,
  Sparkles,
  Store,
  Tag,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { SafeRichText } from '../SafeRichText';
import { BrandStorePage } from './BrandStorePage';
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

const DEALYX_FAQS = [
  {
    q: 'Wie löse ich einen Gutscheincode auf Dealyx ein?',
    a: 'Klicke bei einem gewünschten Angebot auf „Code anzeigen“, kopiere den angezeigten Gutscheincode und füge ihn beim Bezahlen im Online-Shop in das vorgesehene Gutscheinfeld ein.',
  },
  {
    q: 'Sind alle Gutscheine und Deals auf Dealyx kostenlos?',
    a: 'Ja, die Nutzung von Dealyx ist für Verbraucher vollständig kostenlos und ohne verpflichtende Registrierung möglich. Alle Gutscheincodes und Direkt-Deals stehen dir sofort offen.',
  },
  {
    q: 'Wie oft werden die Rabattcodes geprüft und aktualisiert?',
    a: 'Unsere Redaktion prüft täglich aktive Gutscheine, Ablaufdaten und Mindestbestellwerte. Abgelaufene Codes werden zeitnah entfernt oder durch aktuelle Angebote ersetzt.',
  },
  {
    q: 'Warum funktioniert ein Rabattcode manchmal nicht im Warenkorb?',
    a: 'Häufig liegt dies an einem noch nicht erreichten Mindestbestellwert, ausgeschlossenen Marken oder daran, dass ein Code nur für Neukunden bzw. nicht auf Sale-Artikel gilt.',
  },
  {
    q: 'Wie finanziert sich Dealyx?',
    a: 'Bei einigen Weiterleitungen zu Partnershops (* Affiliate-Links) erhalten wir eine kleine Provision vom Händler. Für dich bleibt der Preis im Shop selbstverständlich unverändert.',
  },
];

function getCategoryIcon(slug: string) {
  switch (slug) {
    case 'mode':
      return Shirt;
    case 'elektronik':
      return Smartphone;
    case 'wohnen':
      return Home;
    case 'reisen':
      return Plane;
    case 'beauty':
      return Sparkles;
    case 'sport':
      return Dumbbell;
    default:
      return Tag;
  }
}

function getBrandWordmarkStyle(slug: string): string {
  switch (slug) {
    case 'zalando':
      return 'text-[#FF6600] tracking-tight font-black';
    case 'mediamarkt':
      return 'text-[#DC2626] tracking-tight font-extrabold';
    case 'ikea':
      return 'text-[#0058A3] tracking-wider font-black';
    case 'douglas':
      return 'text-[#0F172A] tracking-widest font-semibold uppercase';
    case 'adidas':
      return 'text-[#0F172A] tracking-tight font-extrabold lowercase';
    case 'booking-com':
      return 'text-[#003580] tracking-tight font-extrabold';
    case 'home24':
      return 'text-[#0A3761] tracking-tight font-extrabold lowercase';
    case 'nike':
      return 'text-[#0F172A] tracking-widest font-black uppercase italic';
    default:
      return 'text-[#0A3761] font-extrabold';
  }
}

function formatGermanDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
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
  return (
    <article className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 transition-all hover:border-[#FF6600]/40 hover:shadow-md">
      <button
        type="button"
        onClick={() => onBrandClick(deal.brand_slug)}
        className="sm:w-[132px] shrink-0 rounded-xl bg-[#FFF4EC] border border-[#FF6600]/20 px-3 py-4 text-center hover:bg-[#FF6600]/10 transition-colors"
      >
        <div className="text-[18px] font-extrabold text-[#C2410C] leading-tight tabular-nums">
          {deal.discount_badge}
        </div>
        <div className="mt-1 text-[12px] font-semibold text-[#0A3761] truncate">
          {deal.brand_name}
        </div>
      </button>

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
        <h3 className="mt-1.5 text-[16px] font-bold text-[#0A3761] leading-snug">{deal.title}</h3>
        <p className="mt-1 text-[13.5px] text-slate-600 line-clamp-2">{deal.description}</p>
      </div>

      <div className="sm:w-[172px] shrink-0">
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
  const [heroSuggestOpen, setHeroSuggestOpen] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState<GutscheinDeal | null>(null);
  const [letterFilter, setLetterFilter] = useState<string>('ALL');
  const [dealTypeFilter, setDealTypeFilter] = useState<'all' | 'code' | 'deal'>('all');
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [brandOffset, setBrandOffset] = useState(0);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);

  const heroSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (heroSearchRef.current && !heroSearchRef.current.contains(e.target as Node)) {
        setHeroSuggestOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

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

  // Route parsing strictly under /gutscheine
  const brandMatch = pathname.match(/^\/gutscheine\/brands\/([^/]+)$/);
  const categoryMatch = pathname.match(/^\/gutscheine\/category\/([^/]+)$/);
  const blogDetailMatch = pathname.match(/^\/gutscheine\/blog\/([^/]+)$/);
  const isBrandsDirectory = pathname === '/gutscheine/brands';
  const isDealsDirectory = pathname === '/gutscheine/deals';
  const isBlogDirectory = pathname === '/gutscheine/blog';
  const isHomepage = pathname === '/gutscheine' || pathname === '/gutscheine/';

  const pageSlug =
    !isHomepage &&
    !brandMatch &&
    !categoryMatch &&
    !blogDetailMatch &&
    !isBrandsDirectory &&
    !isDealsDirectory &&
    !isBlogDirectory &&
    pathname.startsWith('/gutscheine/')
      ? pathname.slice('/gutscheine/'.length)
      : null;

  const activeBrand = brandMatch ? brands.find((b) => b.slug === brandMatch[1]) : null;
  const activeCategory = categoryMatch ? categories.find((c) => c.slug === categoryMatch[1]) : null;
  const activeBlogPost = blogDetailMatch
    ? blogPosts.find((p) => p.slug === blogDetailMatch[1])
    : null;
  const activePage = pageSlug ? pages.find((p) => p.slug === pageSlug) : null;

  // Independent SEO metadata for Dealyx
  useEffect(() => {
    let title = 'Dealyx – Sparen mit geprüften Gutscheinen & Deals';
    let desc =
      'Täglich geprüfte Gutscheincodes, exklusive Deals und Spartipps bei führenden Online-Shops auf Dealyx.';
    if (activeBrand) {
      title = activeBrand.meta_title || `${activeBrand.name} Gutscheine & Rabattcodes | Dealyx`;
      desc = activeBrand.meta_description || activeBrand.description;
    } else if (activeCategory) {
      title = activeCategory.meta_title || `${activeCategory.name} Gutscheine | Dealyx`;
      desc = activeCategory.meta_description || activeCategory.description;
    } else if (activeBlogPost) {
      title = activeBlogPost.meta_title || `${activeBlogPost.title} | Dealyx Blog`;
      desc = activeBlogPost.meta_description || activeBlogPost.excerpt;
    } else if (isBrandsDirectory) {
      title = 'Alle Shops von A–Z | Dealyx';
    } else if (isDealsDirectory) {
      title = 'Alle Gutscheine & Deals | Dealyx';
    } else if (isBlogDirectory) {
      title = 'Spartipps & Blog | Dealyx';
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

  const handleNewsletterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNewsletterStatus(null);
    if (!newsletterEmail.trim()) {
      setNewsletterStatus({ type: 'error', message: 'Bitte gib eine gültige E-Mail-Adresse ein.' });
      return;
    }
    if (!newsletterConsent) {
      setNewsletterStatus({
        type: 'error',
        message: 'Bitte stimme der Datenschutzerklärung zu.',
      });
      return;
    }
    setNewsletterSubmitting(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>(
        '/api/public/coupons/newsletter',
        {
          method: 'POST',
          body: JSON.stringify({ email: newsletterEmail.trim(), consent: true }),
        },
      );
      setNewsletterStatus({ type: 'success', message: res.message });
      setNewsletterEmail('');
      setNewsletterConsent(false);
    } catch (err) {
      setNewsletterStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Anmeldung fehlgeschlagen. Bitte versuche es erneut.',
      });
    } finally {
      setNewsletterSubmitting(false);
    }
  };

  const heroSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        brands: brands.slice(0, 4),
        categories: categories.slice(0, 3),
        deals: deals.slice(0, 3),
      };
    }
    return {
      brands: brands.filter((b) => b.name.toLowerCase().includes(q)).slice(0, 4),
      categories: categories.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 3),
      deals: deals
        .filter(
          (d) =>
            d.title.toLowerCase().includes(q) ||
            d.brand_name.toLowerCase().includes(q) ||
            d.discount_badge.toLowerCase().includes(q),
        )
        .slice(0, 4),
    };
  }, [brands, categories, deals, searchQuery]);

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deals.filter((d) => {
      if (dealTypeFilter !== 'all' && d.deal_type !== dealTypeFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.brand_name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.discount_badge.toLowerCase().includes(q)
      );
    });
  }, [deals, searchQuery, dealTypeFilter]);

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const filteredBrands = useMemo(() => {
    if (letterFilter === 'ALL') return brands;
    return brands.filter((b) => b.name.toUpperCase().startsWith(letterFilter));
  }, [brands, letterFilter]);

  // Rotate trusted brands array when user clicks manual left/right slider arrows
  const sliderBrands = useMemo(() => {
    if (brands.length === 0) return [];
    const shift = ((brandOffset % brands.length) + brands.length) % brands.length;
    return [...brands.slice(shift), ...brands.slice(0, shift)];
  }, [brands, brandOffset]);

  // Safe FAQPage JSON-LD schema for Google rich results
  const faqJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: DEALYX_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    }),
    [],
  );

  const handleHeroSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setHeroSuggestOpen(false);
    onNavigate('/gutscheine/deals');
  };

  return (
    <GutscheineLayout
      brands={brands}
      categories={categories}
      deals={deals}
      pages={pages}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onNavigate={onNavigate}
      onSelectDeal={setSelectedDeal}
    >
      {loading ? (
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-24 text-center text-slate-500 font-semibold">
          Gutscheine werden geladen...
        </div>
      ) : activeBrand ? (
        /* BRAND STORE PAGE: /gutscheine/brands/:slug */
        <BrandStorePage
          brand={activeBrand}
          deals={deals.filter((d) => d.brand_id === activeBrand.id)}
          onBack={() => onNavigate('/gutscheine/brands')}
          onSelectDeal={setSelectedDeal}
          onVote={handleVote}
        />
      ) : activeCategory ? (
        /* CATEGORY VIEW: /gutscheine/category/:slug */
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
          <button
            type="button"
            onClick={() => onNavigate('/gutscheine')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:text-[#FF6600] mb-5"
          >
            <ArrowLeft className="h-4 w-4" /> Zurück zu Dealyx
          </button>

          <h1 className="text-[30px] font-extrabold text-[#0A3761]">
            {activeCategory.name} Gutscheine
          </h1>
          <p className="mt-1.5 text-[15px] text-slate-600">{activeCategory.description}</p>

          <div className="mt-7 space-y-4">
            {deals.filter((d) => d.category_ids.includes(activeCategory.id)).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
                Keine aktiven Gutscheine in dieser Kategorie.
              </div>
            ) : (
              deals
                .filter((d) => d.category_ids.includes(activeCategory.id))
                .map((deal) => (
                  <HorizontalDealRow
                    key={deal.id}
                    deal={deal}
                    onSelect={setSelectedDeal}
                    onBrandClick={(slug) => onNavigate(`/gutscheine/brands/${slug}`)}
                  />
                ))
            )}
          </div>
        </div>
      ) : isDealsDirectory ? (
        /* DEALS DIRECTORY: /gutscheine/deals */
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-[30px] font-extrabold text-[#0A3761]">
                {searchQuery.trim()
                  ? `Suchergebnisse für „${searchQuery.trim()}“`
                  : 'Alle Gutscheine & Deals'}
              </h1>
              <p className="mt-1 text-[14.5px] text-slate-600">
                {filteredDeals.length} geprüfte Angebote stehen sofort zum Einlösen bereit.
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white p-1 self-start">
              {(
                [
                  { id: 'all', label: 'Alle' },
                  { id: 'code', label: 'Nur Codes' },
                  { id: 'deal', label: 'Direkt-Deals' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDealTypeFilter(tab.id)}
                  className={`rounded-md px-3.5 py-1.5 text-[13px] font-bold transition-colors ${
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
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
                Keine passenden Gutscheine gefunden.
              </div>
            ) : (
              filteredDeals.map((deal) => (
                <HorizontalDealRow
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
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
          <h1 className="text-[30px] font-extrabold text-[#0A3761]">Alle Shops von A–Z</h1>
          <p className="mt-1 text-[14.5px] text-slate-600">
            Wähle deinen Lieblingsshop und entdecke alle aktuell geprüften Rabattcodes.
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
                onClick={() => onNavigate(`/gutscheine/brands/${brand.slug}`)}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 text-left hover:border-[#FF6600] hover:shadow-sm transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-[74px] rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center px-2 shrink-0">
                    <span className={`text-[13px] truncate ${getBrandWordmarkStyle(brand.slug)}`}>
                      {brand.name}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[#0A3761] truncate">{brand.name}</div>
                    <div className="text-[12px] text-[#047857] font-semibold tabular-nums">
                      {brand.active_deal_count ?? 0}{' '}
                      {(brand.active_deal_count ?? 0) === 1 ? 'Gutschein' : 'Gutscheine'}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      ) : activeBlogPost ? (
        /* BLOG DETAIL VIEW: /gutscheine/blog/:slug */
        <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10">
          <button
            type="button"
            onClick={() => onNavigate('/gutscheine/blog')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:text-[#FF6600] mb-5"
          >
            <ArrowLeft className="h-4 w-4" /> Alle Beiträge
          </button>
          <article className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="aspect-video w-full bg-slate-100 overflow-hidden">
              <img
                src={activeBlogPost.cover_image_url}
                alt={activeBlogPost.title}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-7 sm:p-10">
              <div className="text-[12px] font-bold uppercase tracking-wider text-[#FF6600]">
                {activeBlogPost.category_label}
                <span className="mx-2 text-slate-300">|</span>
                <span className="text-slate-500 font-semibold normal-case tracking-normal">
                  {formatGermanDate(activeBlogPost.published_at)}
                </span>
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
        /* BLOG DIRECTORY: /gutscheine/blog */
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
          <h1 className="text-[30px] font-extrabold text-[#0A3761]">Spartipps &amp; Blog</h1>
          <p className="mt-1.5 text-[15px] text-slate-600">
            Ratgeber, Einkaufstipps und Tricks für maximales Sparen beim Online-Shopping.
          </p>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {blogPosts.map((post) => (
              <article
                key={post.id}
                onClick={() => onNavigate(`/gutscheine/blog/${post.slug}`)}
                className="group cursor-pointer rounded-xl border border-[#E2E8F0] bg-white overflow-hidden transition-all hover:border-[#FF6600] hover:shadow-md"
              >
                <div className="aspect-video w-full overflow-hidden bg-slate-100">
                  <img
                    src={post.cover_image_url}
                    alt={post.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5">
                  <div className="text-[11.5px] font-bold uppercase tracking-wider text-[#FF6600]">
                    {post.category_label}
                    <span className="mx-1.5 text-slate-300">|</span>
                    <span className="text-slate-500 font-semibold normal-case tracking-normal">
                      {formatGermanDate(post.published_at)}
                    </span>
                  </div>
                  <h2 className="mt-2 text-[17px] font-bold text-[#0A3761] leading-snug group-hover:text-[#FF6600] transition-colors">
                    {post.title}
                  </h2>
                  <p className="mt-2 text-[13.5px] text-slate-600 line-clamp-2">{post.excerpt}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : activePage ? (
        /* STATIC PAGE: /gutscheine/:pageSlug */
        <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10">
          <button
            type="button"
            onClick={() => onNavigate('/gutscheine')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:text-[#FF6600] mb-5"
          >
            <ArrowLeft className="h-4 w-4" /> Zurück zur Übersicht
          </button>
          <article className="rounded-2xl border border-[#E2E8F0] bg-white p-7 sm:p-10">
            <h1 className="text-[28px] font-extrabold text-[#0A3761] mb-6">{activePage.title}</h1>
            <SafeRichText content={activePage.content_mdx_or_html} />
          </article>
        </div>
      ) : (
        /* ==============================================================
           HOMEPAGE (/gutscheine) — EXACT WIREFRAME SECTIONS 02 TO 08
           ============================================================== */
        <div>
          {/* FAQPage JSON-LD structured data for Google rich results */}
          <script
            type="application/ld+json"
            // eslint-disable-next-line react/no-danger
            dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
          />

          {/* 02 HERO */}
          <section className="bg-white border-b border-[#E2E8F0]">
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8 sm:py-10 space-y-8">
              {/* Heading + Subtitle + Hero Search */}
              <div className="max-w-[700px]">
                <h1 className="text-[clamp(1.9rem,3.4vw,2.65rem)] font-extrabold tracking-tight text-[#0A3761] leading-[1.12]">
                  Sparen mit geprüften Gutscheinen
                </h1>
                <p className="mt-2.5 text-[15.5px] text-slate-600">
                  Täglich geprüfte Rabattcodes, exklusive Angebote und sofort einlösbare Deals für
                  deine Lieblingsshops.
                </p>

                <div ref={heroSearchRef} className="relative mt-5 max-w-[560px]">
                  <form
                    onSubmit={handleHeroSearchSubmit}
                    className="flex items-center rounded-full border border-[#CBD5E1] bg-white p-1.5 shadow-sm focus-within:border-[#FF6600] transition-colors"
                    role="search"
                  >
                    <Search className="ml-3.5 h-4.5 w-4.5 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onFocus={() => setHeroSuggestOpen(true)}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setHeroSuggestOpen(true);
                      }}
                      placeholder="Shop, Marke oder Kategorie suchen..."
                      className="w-full bg-transparent px-3 py-2 text-[14.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none min-w-0"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-full bg-[#FF6600] px-6 py-2.5 text-[14px] font-bold text-white hover:bg-[#E55B00] transition-colors"
                    >
                      Suchen
                    </button>
                  </form>

                  {heroSuggestOpen &&
                    (heroSuggestions.brands.length > 0 ||
                      heroSuggestions.categories.length > 0 ||
                      heroSuggestions.deals.length > 0) && (
                      <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl border border-[#E2E8F0] bg-white p-2.5 shadow-xl z-30">
                        {heroSuggestions.brands.length > 0 && (
                          <div className="mb-1.5">
                            <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              Shops
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                              {heroSuggestions.brands.map((b) => (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={() => {
                                    setHeroSuggestOpen(false);
                                    onNavigate(`/gutscheine/brands/${b.slug}`);
                                  }}
                                  className="flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13.5px] hover:bg-[#F8FAFC]"
                                >
                                  <span className="inline-flex items-center gap-2 font-semibold text-[#0A3761]">
                                    <Store className="h-3.5 w-3.5 text-slate-400" />
                                    {b.name}
                                  </span>
                                  <span className="text-[11.5px] font-semibold text-[#047857]">
                                    {b.active_deal_count ?? 0} Deals
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        {heroSuggestions.deals.length > 0 && (
                          <div className="border-t border-slate-100 pt-1.5">
                            <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              Top-Gutscheine
                            </div>
                            {heroSuggestions.deals.map((d) => (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => {
                                  setHeroSuggestOpen(false);
                                  setSelectedDeal(d);
                                }}
                                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[#FFF4EC]"
                              >
                                <span className="rounded bg-[#FFF4EC] px-2 py-0.5 text-[11.5px] font-extrabold text-[#C2410C] shrink-0 tabular-nums">
                                  {d.discount_badge}
                                </span>
                                <span className="truncate text-[13.5px] font-medium text-[#0A3761]">
                                  {d.brand_name}: {d.title}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                </div>
              </div>

              {/* Trusted Brands (logo slider) */}
              <div>
                <div className="text-[12px] font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Trusted Brands
                </div>
                <div className="relative flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBrandOffset((o) => o - 1)}
                    className="hidden sm:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0A3761] hover:border-[#FF6600] hover:text-[#FF6600] transition-colors"
                    aria-label="Vorherige Marken"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="dealyx-marquee-wrap flex-1 overflow-hidden">
                    <div className="animate-dealyx-marquee flex w-max gap-3">
                      {[...sliderBrands, ...sliderBrands].map((brand, idx) => (
                        <button
                          key={`${brand.id}-${idx}`}
                          type="button"
                          onClick={() => onNavigate(`/gutscheine/brands/${brand.slug}`)}
                          className="flex h-[48px] w-[140px] shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 hover:border-[#FF6600] hover:bg-white transition-colors"
                          title={`${brand.name} Gutscheine`}
                        >
                          <span className={`text-[15px] truncate ${getBrandWordmarkStyle(brand.slug)}`}>
                            {brand.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setBrandOffset((o) => o + 1)}
                    className="hidden sm:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0A3761] hover:border-[#FF6600] hover:text-[#FF6600] transition-colors"
                    aria-label="Nächste Marken"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Categories (6 cards) */}
              <div id="kategorien">
                <div className="text-[12px] font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Kategorien
                </div>
                <div className="flex sm:grid sm:grid-cols-3 lg:grid-cols-6 gap-3.5 overflow-x-auto pb-1 sm:pb-0">
                  {categories.slice(0, 6).map((cat) => {
                    const Icon = getCategoryIcon(cat.slug);
                    const count = cat.active_deal_count ?? 0;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => onNavigate(`/gutscheine/category/${cat.slug}`)}
                        className="group min-w-[140px] sm:min-w-0 flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 py-5 text-center transition-all hover:-translate-y-0.5 hover:border-[#FF6600] hover:shadow-md"
                      >
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F0F4F8] text-[#0A3761] transition-colors group-hover:bg-[#FFF4EC] group-hover:text-[#FF6600]">
                          <Icon className="h-5 w-5" strokeWidth={2} />
                        </span>
                        <span className="mt-3 text-[14.5px] font-bold text-[#0A3761] group-hover:text-[#FF6600] transition-colors">
                          {cat.name}
                        </span>
                        <span className="mt-0.5 text-[12px] text-slate-500 tabular-nums">
                          {count} {count === 1 ? 'Angebot' : 'Angebote'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sponsored / Hot Offers (2 side-by-side split cards) */}
              {sponsoredOffers.length > 0 && (
                <div>
                  <div className="text-[12px] font-bold uppercase tracking-wider text-slate-500 mb-3">
                    Aktuelle Highlights
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {sponsoredOffers.slice(0, 2).map((offer) => (
                      <article
                        key={offer.id}
                        className="flex flex-col sm:flex-row rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden hover:border-[#FF6600]/50 hover:shadow-md transition-all"
                      >
                        <div className="sm:w-[46%] aspect-video sm:aspect-auto bg-slate-200 overflow-hidden shrink-0">
                          <img
                            src={offer.image_url}
                            alt={offer.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-5 bg-white">
                          <div>
                            <span
                              className={`inline-block rounded px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${
                                offer.badge === 'GESPONSERT'
                                  ? 'bg-[#0A3761] text-white'
                                  : 'bg-[#FF6600] text-white'
                              }`}
                            >
                              {offer.badge}
                            </span>
                            <h3 className="mt-3 text-[18px] font-extrabold text-[#0A3761] leading-snug">
                              {offer.title}
                            </h3>
                          </div>

                          <div className="mt-5 pt-4 border-t border-slate-100">
                            <div className="text-[13px] font-semibold text-slate-600">
                              {offer.shop_name}{' '}
                              <span className="mx-1.5 text-slate-300">|</span>
                              <span className="text-[#C2410C] font-bold">{offer.discount_text}</span>
                            </div>
                            <a
                              href={offer.affiliate_url}
                              target="_blank"
                              rel="noopener sponsored nofollow"
                              className="mt-3 inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#0A3761] px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#FF6600] transition-colors"
                            >
                              <span>Zum Angebot</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 03 DEALS — Aktuelle Coupons & Deals (8 items, 4x2 grid) */}
          <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-12">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="text-[22px] sm:text-[24px] font-extrabold text-[#0A3761]">
                Aktuelle Coupons &amp; Deals
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/gutscheine/deals')}
                className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[#FF6600] hover:underline whitespace-nowrap"
              >
                <span>Alle Deals ansehen</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {deals.slice(0, 8).map((deal) => (
                <article
                  key={deal.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 transition-all hover:border-[#FF6600] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/gutscheine/brands/${deal.brand_slug}`)}
                        className="flex h-10 max-w-[125px] items-center justify-center rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 hover:bg-white"
                      >
                        <span
                          className={`text-[13px] truncate ${getBrandWordmarkStyle(deal.brand_slug)}`}
                        >
                          {deal.brand_name}
                        </span>
                      </button>
                      <span className="inline-flex items-center rounded-full bg-[#FFF4EC] border border-[#FF6600]/25 px-2.5 py-0.5 text-[12px] font-extrabold text-[#C2410C] tabular-nums shrink-0">
                        {deal.discount_badge}
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-[14.5px] font-bold text-[#0A3761] leading-snug line-clamp-2 min-h-[40px]">
                      {deal.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedDeal(deal)}
                    className={`mt-4 w-full rounded-lg border px-3 py-2 text-[13px] font-bold transition-colors ${
                      deal.deal_type === 'code'
                        ? 'border-[#FF6600] bg-white text-[#FF6600] hover:bg-[#FF6600] hover:text-white'
                        : 'border-[#0A3761] bg-white text-[#0A3761] hover:bg-[#0A3761] hover:text-white'
                    }`}
                  >
                    {deal.deal_type === 'code' ? 'Code anzeigen' : 'Zum Deal'}
                  </button>
                </article>
              ))}
            </div>
          </section>

          {/* 04 SHOPS — Trusted Brands & Shops (5 tiles in 1 row) */}
          <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-12">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="text-[22px] sm:text-[24px] font-extrabold text-[#0A3761]">
                Trusted Brands &amp; Shops
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/gutscheine/brands')}
                className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[#FF6600] hover:underline whitespace-nowrap"
              >
                <span>Alle Shops</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {brands.slice(0, 5).map((brand) => {
                const count = brand.active_deal_count ?? 0;
                return (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => onNavigate(`/gutscheine/brands/${brand.slug}`)}
                    className="group rounded-xl border border-[#E2E8F0] bg-white p-5 text-center transition-all hover:border-[#FF6600] hover:shadow-md"
                  >
                    <div className="mx-auto flex h-14 w-full max-w-[140px] items-center justify-center rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 group-hover:bg-white">
                      <span className={`text-[16px] truncate ${getBrandWordmarkStyle(brand.slug)}`}>
                        {brand.name}
                      </span>
                    </div>
                    <div className="mt-3 text-[14.5px] font-bold text-[#0A3761] group-hover:text-[#FF6600] transition-colors">
                      {brand.name}
                    </div>
                    <div className="mt-0.5 text-[12px] text-[#047857] font-semibold tabular-nums">
                      {count} {count === 1 ? 'Gutschein' : 'Gutscheine'}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 05 BLOGS — Spartipps & Blog (3 posts, 3-col grid) */}
          {blogPosts.length > 0 && (
            <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-12">
              <div className="flex items-center justify-between gap-4 mb-5">
                <h2 className="text-[22px] sm:text-[24px] font-extrabold text-[#0A3761]">
                  Spartipps &amp; Blog
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('/gutscheine/blog')}
                  className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[#FF6600] hover:underline whitespace-nowrap"
                >
                  <span>Alle Beiträge</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {blogPosts.slice(0, 3).map((post) => (
                  <article
                    key={post.id}
                    onClick={() => onNavigate(`/gutscheine/blog/${post.slug}`)}
                    className="group cursor-pointer rounded-xl border border-[#E2E8F0] bg-white overflow-hidden transition-all hover:border-[#FF6600] hover:shadow-md"
                  >
                    <div className="aspect-video w-full bg-slate-100 overflow-hidden">
                      <img
                        src={post.cover_image_url}
                        alt={post.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF6600]">
                        {post.category_label}
                        <span className="mx-1.5 text-slate-300">|</span>
                        <span className="text-slate-500 font-semibold normal-case tracking-normal">
                          {formatGermanDate(post.published_at)}
                        </span>
                      </div>
                      <h3 className="mt-2 text-[16.5px] font-bold text-[#0A3761] leading-snug group-hover:text-[#FF6600] transition-colors">
                        {post.title}
                      </h3>
                      <p className="mt-1.5 text-[13.5px] text-slate-600 line-clamp-2">
                        {post.excerpt}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* 06 CONTENT — Über Dealyx (image left, text right, expandable Mehr lesen) */}
          <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-12">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
                <div className="md:col-span-5">
                  <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-slate-100">
                    <img
                      src="/src/assets/images/dealyx_about_saving_1798565626630.jpg"
                      alt="Über Dealyx – Clever sparen mit geprüften Gutscheincodes"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <div className="md:col-span-7">
                  <div className="text-[12px] font-bold uppercase tracking-wider text-[#FF6600]">
                    Über Dealyx
                  </div>
                  <h2 className="mt-1.5 text-[24px] sm:text-[26px] font-extrabold text-[#0A3761] leading-tight">
                    Geprüfte Gutscheine, Rabattcodes &amp; Deals für cleveres Online-Shopping
                  </h2>
                  <p className="mt-3 text-[14.5px] text-slate-600 leading-relaxed">
                    Bei Dealyx findest du täglich geprüfte Gutscheincodes, exklusive Vouchers und
                    sofort einlösbare Rabattaktionen führender Online-Shops aus Mode, Elektronik,
                    Wohnen, Reisen, Beauty und Sport.
                  </p>
                  <p className="mt-3 text-[14.5px] text-slate-600 leading-relaxed">
                    Bevor ein Gutschein online geht, kontrolliert unsere Redaktion Laufzeit,
                    Mindestbestellwert und Einlösebedingungen – damit du an der Kasse keine
                    Überraschungen erlebst und zuverlässig Geld sparst.
                  </p>

                  {aboutExpanded && (
                    <div className="mt-3 space-y-3 text-[14.5px] text-slate-600 leading-relaxed">
                      <p>
                        Egal ob prozentualer Rabattcode, fester Euro-Gutschein oder automatischer
                        Sofortrabatt ohne Code: Dealyx bündelt aktuelle Sparaktionen übersichtlich
                        pro Shop und Kategorie. Mit einem Klick kopierst du den passenden Code und
                        gelangst direkt zur richtigen Aktionsseite.
                      </p>
                      <p>
                        Zusätzlich liefert unser Blog praxisnahe Spartipps rund um saisonale Sales,
                        richtiges Timing beim Elektronikkauf und die Kombination von Gutscheinen
                        mit bestehenden Shop-Aktionen.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setAboutExpanded((v) => !v)}
                    className="mt-5 inline-flex items-center justify-center rounded-lg border-2 border-[#0A3761] px-5 py-2 text-[13.5px] font-bold text-[#0A3761] hover:bg-[#0A3761] hover:text-white transition-colors"
                  >
                    {aboutExpanded ? 'Weniger anzeigen' : 'Mehr lesen'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 07 FAQS — Häufige Fragen (5 questions, 1 open at a time, first open by default) */}
          <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-12 pb-12">
            <h2 className="text-[22px] sm:text-[24px] font-extrabold text-[#0A3761] mb-5">
              Häufige Fragen
            </h2>
            <div className="space-y-3">
              {DEALYX_FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.q}
                    className={`rounded-xl border bg-white transition-colors ${
                      isOpen ? 'border-[#0A3761]/40' : 'border-[#E2E8F0]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="text-[15px] font-bold text-[#0A3761]">{item.q}</span>
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F8FAFC] text-[#FF6600]">
                        {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-[14px] text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* 08 NEWSLETTER — Full-width band */}
          <section className="w-full bg-white border-t border-[#E2E8F0]">
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-[420px]">
                  <h2 className="text-[22px] sm:text-[24px] font-extrabold text-[#0A3761]">
                    Keine Deals verpassen
                  </h2>
                  <p className="mt-1 text-[14px] text-slate-600">
                    Erhalte die besten Gutscheincodes und exklusive Dealyx-Angebote direkt ins
                    Postfach.
                  </p>
                </div>

                <form onSubmit={handleNewsletterSubmit} className="flex-1 max-w-[600px]">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="email"
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="E-Mail-Adresse"
                      aria-label="E-Mail-Adresse"
                      className="flex-1 h-11 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#FF6600] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={newsletterSubmitting}
                      className="h-11 rounded-lg bg-[#FF6600] px-6 text-[14px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60 transition-colors shrink-0"
                    >
                      {newsletterSubmitting ? 'Wird gesendet...' : 'Abonnieren'}
                    </button>
                  </div>

                  <label className="mt-2.5 flex items-center gap-2 text-[12.5px] text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={newsletterConsent}
                      onChange={(e) => setNewsletterConsent(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-[#FF6600] focus:ring-[#FF6600]"
                    />
                    <span>
                      Ich stimme der{' '}
                      <button
                        type="button"
                        onClick={() => onNavigate('/gutscheine/datenschutz')}
                        className="font-semibold text-[#0A3761] underline hover:text-[#FF6600]"
                      >
                        Datenschutzerklärung
                      </button>{' '}
                      zu.
                    </span>
                  </label>

                  {newsletterStatus && (
                    <div
                      className={`mt-2.5 rounded-lg px-3.5 py-2 text-[13px] font-semibold ${
                        newsletterStatus.type === 'success'
                          ? 'bg-emerald-50 border border-emerald-200 text-[#047857]'
                          : 'bg-rose-50 border border-rose-200 text-rose-700'
                      }`}
                    >
                      {newsletterStatus.message}
                    </div>
                  )}
                </form>
              </div>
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
