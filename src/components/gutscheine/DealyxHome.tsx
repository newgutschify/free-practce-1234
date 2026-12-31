import { FormEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Armchair,
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  ExternalLink,
  Flame,
  Hammer,
  Lamp,
  Minus,
  Plus,
  ShieldCheck,
  Sofa,
  Tag,
  ThumbsDown,
  ThumbsUp,
  Trees,
  UtensilsCrossed,
} from 'lucide-react';
import heroLoungeImg from '../../assets/images/dealyx_hero_lounge_1798650629069.jpg';
import heroToolsImg from '../../assets/images/dealyx_hero_tools_1798650629830.jpg';
import heroBbqImg from '../../assets/images/dealyx_hero_bbq_1798650630512.jpg';
import sponsorLightingImg from '../../assets/images/dealyx_sponsor_lighting_1798650629454.jpg';
import sponsorEnergyImg from '../../assets/images/dealyx_sponsor_energy_1798650630166.jpg';
import aboutSavingImg from '../../assets/images/dealyx_about_saving_1798565626630.jpg';
import { apiRequest } from '../../lib/api';
import { saveNewsletterSubscriberToFirestore } from '../../lib/firebaseSync';
import {
  formatDutchDate,
  formatDutchExpiry,
  getBrandWordmarkClass,
  parseDiscountParts,
} from './brandStyles';
import type {
  GutscheinBlogPost,
  GutscheinBrand,
  GutscheinCategory,
  GutscheinDeal,
  GutscheinSponsoredOffer,
} from './types';

interface DealyxHomeProps {
  brands: GutscheinBrand[];
  categories: GutscheinCategory[];
  deals: GutscheinDeal[];
  sponsoredOffers: GutscheinSponsoredOffer[];
  blogPosts: GutscheinBlogPost[];
  searchQuery: string;
  onClearSearch: () => void;
  onNavigate: (path: string) => void;
  onSelectDeal: (deal: GutscheinDeal) => void;
  onVote: (dealId: string, worked: boolean) => void;
}

const SLIDE_INTERVAL_MS = 7000;

const DEFAULT_HERO_SLIDES: GutscheinSponsoredOffer[] = [
  {
    id: 'cpn_home_hero_1',
    badge: 'Gesponsord',
    title: 'Voorjaarsdeals: Tot 30% korting op loungesets & overkappingen',
    subtitle: 'Ontdek geverifieerde seizoensacties op stijlvolle tuinmeubelen bij topmerken in Nederland.',
    shop_name: 'fonQ',
    shop_slug: 'fonq',
    discount_text: 'Tot -30%',
    image_url: heroLoungeImg,
    affiliate_url: 'https://www.fonq.nl',
    placement: 'hero',
    is_sponsored: true,
    is_active: true,
  },
  {
    id: 'cpn_home_hero_2',
    badge: 'HOT DEAL',
    title: '20% keuzekorting op accugereedschap & klusprojecten',
    subtitle: 'Pak direct kassavoordeel bij bouwmarkten op boormachines, hout, verf en tuinmachines.',
    shop_name: 'Praxis',
    shop_slug: 'praxis',
    discount_text: '-20%',
    image_url: heroToolsImg,
    affiliate_url: 'https://www.praxis.nl',
    placement: 'hero',
    is_sponsored: false,
    is_active: true,
  },
  {
    id: 'cpn_home_hero_3',
    badge: 'HOT DEAL',
    title: 'Buitenseizoen: Bespaar tot 18% op kamado’s & buitenkeukens',
    subtitle: 'Start het barbecueseizoen voordelig met gecontroleerde acties en bundelvoordeel.',
    shop_name: 'Hornbach',
    shop_slug: 'hornbach',
    discount_text: 'Tot -18%',
    image_url: heroBbqImg,
    affiliate_url: 'https://www.hornbach.nl',
    placement: 'hero',
    is_sponsored: false,
    is_active: true,
  },
];

const DEFAULT_SPONSORED_BANNERS: GutscheinSponsoredOffer[] = [
  {
    id: 'hl-lighting-1',
    badge: 'Gesponsord',
    title: 'Slimme LED-tuinverlichting & gevelspots met €25,- voordeel',
    subtitle: 'Maak je tuin en oprit direct sfeervol en energiezuinig met betrouwbare buitenlampen.',
    shop_name: 'Karwei',
    shop_slug: 'karwei',
    discount_text: '€25,-',
    image_url: sponsorLightingImg,
    affiliate_url: 'https://www.karwei.nl',
    placement: 'highlight',
    is_sponsored: true,
    is_active: true,
  },
  {
    id: 'hl-energy-2',
    badge: 'Gesponsord',
    title: 'Duurzaam wonen: Tot €110,- korting op smart energy & powerstations',
    subtitle: 'Verlaag je energiekosten met slimme thermostaten en draagbare zonne-energie bundels.',
    shop_name: 'Allpowers',
    shop_slug: 'allpowers',
    discount_text: 'Tot €110,-',
    image_url: sponsorEnergyImg,
    affiliate_url: 'https://www.allpowers.eu',
    placement: 'highlight',
    is_sponsored: true,
    is_active: true,
  },
];

const BUNDLED_IMAGE_MAP: Record<string, string> = {
  '/src/assets/images/dealyx_hero_lounge_1798650629069.jpg': heroLoungeImg,
  '/src/assets/images/dealyx_hero_tools_1798650629830.jpg': heroToolsImg,
  '/src/assets/images/dealyx_hero_bbq_1798650630512.jpg': heroBbqImg,
  '/src/assets/images/dealyx_sponsor_lighting_1798650629454.jpg': sponsorLightingImg,
  '/src/assets/images/dealyx_sponsor_energy_1798650630166.jpg': sponsorEnergyImg,
  '/src/assets/images/dealyx_about_saving_1798565626630.jpg': aboutSavingImg,
};

function resolveAssetUrl(url: string | undefined, fallback: string): string {
  if (!url) return fallback;
  return BUNDLED_IMAGE_MAP[url] || url;
}

const DEALYX_NL_FAQS = [
  {
    q: 'Hoe gebruik ik een kortingscode via Dealyx?',
    a: 'Klik bij een actie op „Toon code“, kopieer de getoonde kortingscode en plak deze tijdens het afrekenen in het kortingscodeveld van de webshop. De korting wordt direct verrekend.',
  },
  {
    q: 'Zijn alle kortingscodes en deals op Dealyx gratis?',
    a: 'Ja, Dealyx is volledig gratis te gebruiken en je hebt geen verplicht account nodig. Alle gecontroleerde kortingscodes en directe aanbiedingen zijn direct beschikbaar.',
  },
  {
    q: 'Hoe vaak worden de kortingscodes voor Wonen & Tuin gecontroleerd?',
    a: 'Onze redactie controleert dagelijks actieve codes, geldigheidsdata en minimale bestelbedragen bij Nederlandse bouwmarkten, woonwinkels en tuinspecialisten.',
  },
  {
    q: 'Waarom werkt mijn kortingscode soms niet in de winkelwagen?',
    a: 'Meestal komt dat door een minimaal bestelbedrag dat nog niet is bereikt, een uitgesloten merk of omdat de code alleen geldig is op geselecteerde categorieën.',
  },
  {
    q: 'Hoe verdient Dealyx geld en wat betekent „Gesponsord“?',
    a: 'Via sommige partnerlinks ontvangen wij een kleine vergoeding van de winkel zonder dat dit jou iets extra kost. Betaalde plaatsingen herken je altijd duidelijk aan het label „Gesponsord“.',
  },
];

function getCategoryTheme(slug: string) {
  switch (slug) {
    case 'tuinmeubelen':
      return {
        icon: Armchair,
        badgeBg: 'bg-gradient-to-br from-emerald-50 to-teal-100/80',
        iconColor: 'text-emerald-700',
        ringColor: 'ring-emerald-200/70',
        hoverBorder: 'hover:border-emerald-400',
      };
    case 'gereedschap-klussen':
      return {
        icon: Hammer,
        badgeBg: 'bg-gradient-to-br from-amber-50 to-orange-100/80',
        iconColor: 'text-[#C2410C]',
        ringColor: 'ring-orange-200/70',
        hoverBorder: 'hover:border-[#FF6600]',
      };
    case 'barbecues-buiten':
      return {
        icon: Flame,
        badgeBg: 'bg-gradient-to-br from-rose-50 to-orange-100/80',
        iconColor: 'text-rose-600',
        ringColor: 'ring-rose-200/70',
        hoverBorder: 'hover:border-rose-400',
      };
    case 'verlichting':
      return {
        icon: Lamp,
        badgeBg: 'bg-gradient-to-br from-yellow-50 to-amber-100/90',
        iconColor: 'text-amber-600',
        ringColor: 'ring-amber-200/70',
        hoverBorder: 'hover:border-amber-400',
      };
    case 'wonen-meubels':
      return {
        icon: Sofa,
        badgeBg: 'bg-gradient-to-br from-sky-50 to-blue-100/80',
        iconColor: 'text-[#0A3761]',
        ringColor: 'ring-sky-200/70',
        hoverBorder: 'hover:border-[#0A3761]',
      };
    case 'keuken-huishouden':
      return {
        icon: UtensilsCrossed,
        badgeBg: 'bg-gradient-to-br from-indigo-50 to-slate-100',
        iconColor: 'text-indigo-700',
        ringColor: 'ring-indigo-200/70',
        hoverBorder: 'hover:border-indigo-400',
      };
    case 'smart-home-energie':
      return {
        icon: Cpu,
        badgeBg: 'bg-gradient-to-br from-cyan-50 to-sky-100/80',
        iconColor: 'text-cyan-700',
        ringColor: 'ring-cyan-200/70',
        hoverBorder: 'hover:border-cyan-400',
      };
    case 'tuinhuisjes-buitenleven':
      return {
        icon: Trees,
        badgeBg: 'bg-gradient-to-br from-lime-50 to-emerald-100/80',
        iconColor: 'text-green-700',
        ringColor: 'ring-green-200/70',
        hoverBorder: 'hover:border-green-400',
      };
    default:
      return {
        icon: Tag,
        badgeBg: 'bg-gradient-to-br from-[#F0F4F8] to-slate-100',
        iconColor: 'text-[#0A3761]',
        ringColor: 'ring-slate-200/70',
        hoverBorder: 'hover:border-[#FF6600]',
      };
  }
}

export function DealyxHome({
  brands,
  categories,
  deals,
  sponsoredOffers,
  blogPosts,
  searchQuery,
  onClearSearch,
  onNavigate,
  onSelectDeal,
  onVote,
}: DealyxHomeProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const dragStartX = useRef<number | null>(null);

  const [localVotes, setLocalVotes] = useState<Record<string, 'up' | 'down'>>({});
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // 3 Hero Slider Banners (uses admin hero entries when available, padded to 3 with Dutch defaults)
  const heroSlides = useMemo(() => {
    const adminHero = sponsoredOffers
      .filter((o) => o.is_active !== false && (o.placement === 'hero' || o.id.startsWith('cpn_home_hero')))
      .slice(0, 3)
      .map((item, idx) => ({
        ...item,
        image_url: resolveAssetUrl(item.image_url, DEFAULT_HERO_SLIDES[idx % 3].image_url),
      }));

    if (adminHero.length >= 3) return adminHero;
    const merged = [...adminHero];
    for (const fallback of DEFAULT_HERO_SLIDES) {
      if (merged.length >= 3) break;
      if (!merged.some((m) => m.id === fallback.id)) {
        merged.push(fallback);
      }
    }
    return merged.slice(0, 3);
  }, [sponsoredOffers]);

  // 2 Full-Width Sponsored Banners right after categories
  const sponsoredBanners = useMemo(() => {
    const adminHighlights = sponsoredOffers
      .filter((o) => o.is_active !== false && o.placement === 'highlight')
      .slice(0, 2)
      .map((item, idx) => ({
        ...item,
        image_url: resolveAssetUrl(item.image_url, DEFAULT_SPONSORED_BANNERS[idx % 2].image_url),
      }));

    if (adminHighlights.length >= 2) return adminHighlights;
    const merged = [...adminHighlights];
    for (const fallback of DEFAULT_SPONSORED_BANNERS) {
      if (merged.length >= 2) break;
      if (!merged.some((m) => m.id === fallback.id)) {
        merged.push(fallback);
      }
    }
    return merged.slice(0, 2);
  }, [sponsoredOffers]);

  // Auto-advance hero slider every 7 seconds
  useEffect(() => {
    if (sliderPaused || heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [sliderPaused, heroSlides.length, activeSlide]);

  const goToSlide = (index: number) => {
    const total = heroSlides.length;
    setActiveSlide(((index % total) + total) % total);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    dragStartX.current = e.clientX;
    setSliderPaused(true);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    setSliderPaused(false);
    if (Math.abs(delta) > 48) {
      if (delta < 0) {
        goToSlide(activeSlide + 1);
      } else {
        goToSlide(activeSlide - 1);
      }
    }
  };

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return deals;
    return deals.filter(
      (deal) =>
        deal.title.toLowerCase().includes(q) ||
        deal.brand_name.toLowerCase().includes(q) ||
        deal.description.toLowerCase().includes(q) ||
        deal.discount_badge.toLowerCase().includes(q) ||
        deal.categories.some((c) => c.name.toLowerCase().includes(q)),
    );
  }, [deals, searchQuery]);

  const visibleDeals = filteredDeals.slice(0, 8);

  const handleVoteClick = (deal: GutscheinDeal, worked: boolean) => {
    if (localVotes[deal.id]) return;
    setLocalVotes((prev) => ({ ...prev, [deal.id]: worked ? 'up' : 'down' }));
    onVote(deal.id, worked);
  };

  const getVoteCounts = (deal: GutscheinDeal) => {
    const baseUp = Math.max(8, Math.round(((deal.click_count || 120) % 90) + 14));
    const baseDown = Math.max(0, Math.round((100 - (deal.success_rate || 97)) * 0.4));
    const mine = localVotes[deal.id];
    return {
      up: baseUp + (mine === 'up' ? 1 : 0),
      down: baseDown + (mine === 'down' ? 1 : 0),
    };
  };

  const handleNewsletterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNewsletterStatus(null);
    if (!newsletterEmail.trim()) {
      setNewsletterStatus({ type: 'error', message: 'Vul een geldig e-mailadres in.' });
      return;
    }
    if (!newsletterConsent) {
      setNewsletterStatus({
        type: 'error',
        message: 'Ga akkoord met het privacybeleid om je in te schrijven.',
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
      void saveNewsletterSubscriberToFirestore(newsletterEmail.trim(), true);
      setNewsletterStatus({ type: 'success', message: res.message });
      setNewsletterEmail('');
      setNewsletterConsent(false);
    } catch (err) {
      setNewsletterStatus({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Inschrijven is niet gelukt. Probeer het later opnieuw.',
      });
    } finally {
      setNewsletterSubmitting(false);
    }
  };

  const faqJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: DEALYX_NL_FAQS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    }),
    [],
  );

  // Marquee items: always dynamically includes every active store added in Admin
  const marqueeBrands = useMemo(() => {
    const active = brands.filter((b) => b.is_active !== false);
    if (active.length === 0) return [];
    // Repeat base list if very few stores so strip stays full width
    let base = [...active];
    while (base.length < 8) {
      base = [...base, ...active];
    }
    return base;
  }, [brands]);

  return (
    <div className="overflow-x-hidden">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* 1. HERO SECTION — 3-BANNER MOVEABLE SLIDER (auto-advances every 7 seconds) */}
      <section className="bg-white border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-[1280px] px-3 sm:px-6 py-4 sm:py-6">
          <div
            className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#0A3761] shadow-sm select-none touch-pan-y"
            onMouseEnter={() => setSliderPaused(true)}
            onMouseLeave={() => {
              dragStartX.current = null;
              setSliderPaused(false);
            }}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              dragStartX.current = null;
              setSliderPaused(false);
            }}
            role="region"
            aria-roledescription="carousel"
            aria-label="Uitgelichte Wonen & Tuin banners"
          >
            {/* Moving slider track */}
            <div
              className="flex transition-transform duration-700 ease-out"
              style={{ transform: `translateX(-${activeSlide * 100}%)` }}
            >
              {heroSlides.map((slide, idx) => {
                const isSponsored =
                  slide.is_sponsored ||
                  slide.badge === 'Gesponsord' ||
                  slide.badge === 'GESPONSERT';
                return (
                  <div
                    key={slide.id}
                    className="relative min-w-full h-[270px] sm:h-[380px] lg:h-[440px] flex items-end sm:items-center"
                    aria-hidden={activeSlide !== idx}
                  >
                    <img
                      src={slide.image_url}
                      alt={slide.title}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-r from-[#072746]/92 via-[#072746]/62 to-[#072746]/15"
                      aria-hidden="true"
                    />

                    <div className="relative z-10 w-full max-w-[640px] px-6 sm:px-12 lg:px-14 pb-12 sm:pb-0 text-white">
                      <div className="inline-flex flex-wrap items-center gap-2 text-[12px] font-bold">
                        <span
                          className={`rounded px-2.5 py-0.5 ${
                            isSponsored
                              ? 'bg-white text-[#0A3761]'
                              : 'bg-[#FF6600] text-white'
                          }`}
                        >
                          {isSponsored ? 'Gesponsord' : 'HOT DEAL'}
                        </span>
                        <span className="rounded bg-white/15 backdrop-blur-sm px-2.5 py-0.5 text-amber-300 tabular-nums">
                          {slide.discount_text}
                        </span>
                        <span className="text-white/95 font-semibold">{slide.shop_name}</span>
                      </div>

                      {idx === 0 ? (
                        <h1 className="mt-3.5 text-[clamp(1.65rem,3.4vw,2.75rem)] font-extrabold leading-[1.1] tracking-tight [text-wrap:balance]">
                          {slide.title}
                        </h1>
                      ) : (
                        <h2 className="mt-3.5 text-[clamp(1.65rem,3.4vw,2.75rem)] font-extrabold leading-[1.1] tracking-tight [text-wrap:balance]">
                          {slide.title}
                        </h2>
                      )}

                      {slide.subtitle && (
                        <p className="mt-3 text-[14.5px] sm:text-[16px] leading-relaxed text-slate-100/95 max-w-[50ch] hidden sm:block">
                          {slide.subtitle}
                        </p>
                      )}

                      <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-3">
                        <a
                          href={slide.affiliate_url}
                          target="_blank"
                          rel={isSponsored ? 'sponsored nofollow noopener' : 'nofollow noopener'}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#FF6600] px-5 sm:px-6 py-2.5 sm:py-3 text-[14px] font-bold text-white hover:bg-[#E55B00] transition-colors whitespace-nowrap shadow-lg shadow-black/15"
                        >
                          <span>Bekijk aanbieding</span>
                          <ExternalLink className="h-4 w-4" />
                        </a>
                        {slide.shop_slug && (
                          <button
                            type="button"
                            onClick={() => onNavigate(`/kortingscode/${slide.shop_slug}`)}
                            className="inline-flex items-center rounded-xl border border-white/40 bg-white/10 backdrop-blur-sm px-4 sm:px-5 py-2.5 sm:py-3 text-[14px] font-bold text-white hover:bg-white hover:text-[#0A3761] transition-colors whitespace-nowrap"
                          >
                            Alle {slide.shop_name} deals
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Previous / Next manual slider arrows */}
            <button
              type="button"
              onClick={() => goToSlide(activeSlide - 1)}
              aria-label="Vorige banner"
              className="hidden sm:inline-flex absolute left-3.5 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-white/85 text-[#0A3761] shadow-md hover:bg-white hover:text-[#FF6600] transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => goToSlide(activeSlide + 1)}
              aria-label="Volgende banner"
              className="hidden sm:inline-flex absolute right-3.5 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-white/85 text-[#0A3761] shadow-md hover:bg-white hover:text-[#FF6600] transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {/* Bottom slide indicators */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-full bg-[#072746]/55 backdrop-blur-sm px-3 py-1.5">
              {heroSlides.map((slide, idx) => {
                const active = activeSlide === idx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`Ga naar banner ${idx + 1}: ${slide.shop_name}`}
                    aria-current={active ? 'true' : undefined}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      active ? 'w-7 bg-[#FF6600]' : 'w-2 bg-white/60 hover:bg-white'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. NETHERLANDS LOCAL BRANDS LOGO MARQUEE (right to left, synced live with added stores) */}
      {marqueeBrands.length > 0 && (
        <section
          className="w-full bg-white border-b border-[#E2E8F0] py-3.5 sm:py-4 overflow-hidden"
          aria-label="Nederlandse winkels en merken"
        >
          <div className="dealyx-marquee-wrap relative w-full overflow-hidden">
            <div
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 sm:w-24 bg-gradient-to-r from-white to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 sm:w-24 bg-gradient-to-l from-white to-transparent"
              aria-hidden="true"
            />

            <div className="animate-dealyx-marquee flex w-max items-center">
              {[0, 1].map((dup) => (
                <div
                  key={dup}
                  className="flex shrink-0 items-center gap-3 sm:gap-4 pr-3 sm:pr-4"
                  aria-hidden={dup === 1}
                >
                  {marqueeBrands.map((brand, idx) => (
                    <button
                      key={`${dup}-${brand.id}-${idx}`}
                      type="button"
                      tabIndex={dup === 1 ? -1 : 0}
                      onClick={() => onNavigate(`/kortingscode/${brand.slug}`)}
                      className="group flex h-[46px] sm:h-[54px] min-w-[122px] sm:min-w-[144px] shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 sm:px-5 transition-all duration-150 hover:border-[#FF6600] hover:bg-white hover:shadow-sm"
                    >
                      {brand.logo_url ? (
                        <img
                          src={brand.logo_url}
                          alt={brand.name}
                          referrerPolicy="no-referrer"
                          className="max-h-6 sm:max-h-7 w-auto max-w-[100px] sm:max-w-[112px] object-contain grayscale group-hover:grayscale-0 transition-all"
                        />
                      ) : (
                        <span
                          className={`text-[13.5px] sm:text-[15px] whitespace-nowrap ${getBrandWordmarkClass(brand.slug)}`}
                        >
                          {brand.name}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. CATEGORIES GRID (shows all active categories added in Admin) */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-6 pt-10 sm:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <h2 className="text-[21px] sm:text-[25px] font-extrabold text-[#0A3761] tracking-tight">
            Populaire categorieën
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/kortingscode/categorieen')}
            className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[#FF6600] hover:underline whitespace-nowrap"
          >
            <span>Alle categorieën</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-3.5">
          {categories.map((cat) => {
            const theme = getCategoryTheme(cat.slug);
            const Icon = theme.icon;
            const count = cat.active_deal_count ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigate(`/kortingscode/${cat.slug}`)}
                className={`group flex flex-col items-center justify-start rounded-2xl border border-[#E2E8F0] bg-white px-2.5 py-4 sm:px-3 sm:py-5 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${theme.hoverBorder}`}
              >
                <span
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl ring-1 shadow-xs transition-transform duration-200 group-hover:scale-110 ${theme.badgeBg} ${theme.ringColor} ${theme.iconColor}`}
                >
                  <Icon className="h-6 w-6" strokeWidth={2.1} />
                </span>
                <span className="mt-3 text-[13px] sm:text-[13.5px] font-bold text-[#0A3761] leading-snug group-hover:text-[#FF6600] transition-colors">
                  {cat.name}
                </span>
                <span className="mt-1 text-[11.5px] font-medium text-slate-500 tabular-nums">
                  {count} {count === 1 ? 'deal' : 'deals'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. TWO FULL-WIDTH SPONSORED BANNERS */}
      {sponsoredBanners.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-6 pt-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {sponsoredBanners.map((banner) => {
              const isSponsored =
                banner.is_sponsored !== false ||
                banner.badge === 'Gesponsord' ||
                banner.badge === 'GESPONSERT';
              return (
                <article
                  key={banner.id}
                  className="group relative flex min-h-[260px] sm:min-h-[300px] w-full flex-col justify-end overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#0A3761] shadow-sm transition-shadow hover:shadow-lg"
                >
                  <img
                    src={banner.image_url}
                    alt={banner.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#072746]/95 via-[#072746]/58 to-[#072746]/15"
                    aria-hidden="true"
                  />

                  <div className="relative z-10 p-6 sm:p-8 text-white">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold">
                      <span
                        className={`rounded px-2.5 py-0.5 ${
                          isSponsored
                            ? 'bg-white text-[#0A3761]'
                            : 'bg-[#FF6600] text-white'
                        }`}
                      >
                        {isSponsored ? 'Gesponsord' : 'HOT DEAL'}
                      </span>
                      <span className="rounded bg-[#FF6600]/95 px-2.5 py-0.5 text-white tabular-nums">
                        {banner.discount_text}
                      </span>
                      <span className="text-white/95 font-semibold">{banner.shop_name}</span>
                    </div>

                    <h3 className="mt-3 text-[20px] sm:text-[24px] font-extrabold leading-snug max-w-[34ch]">
                      {banner.title}
                    </h3>
                    {banner.subtitle && (
                      <p className="mt-1.5 text-[13.5px] sm:text-[14px] text-slate-200 max-w-[48ch] line-clamp-2">
                        {banner.subtitle}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap items-center gap-4">
                      <a
                        href={banner.affiliate_url}
                        target="_blank"
                        rel={isSponsored ? 'sponsored nofollow noopener' : 'nofollow noopener'}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#FF6600] px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#E55B00] transition-colors whitespace-nowrap"
                      >
                        <span>Bekijk deal</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      {banner.shop_slug && (
                        <button
                          type="button"
                          onClick={() => onNavigate(`/kortingscode/${banner.shop_slug}`)}
                          className="text-[13.5px] font-semibold text-white/90 underline underline-offset-4 hover:text-white whitespace-nowrap"
                        >
                          Meer {banner.shop_name} codes
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. LATEST COUPONS & DEALS — CLEAN HEADING + ATTRACTIVE TICKET CARD GRID */}
      <section
        id="actuele-kortingscodes"
        className="mx-auto max-w-[1280px] px-4 sm:px-6 pt-12 sm:pt-14 scroll-mt-24"
      >
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="text-[22px] sm:text-[26px] font-extrabold text-[#0A3761] tracking-tight flex items-center gap-2.5">
            <span className="inline-block h-6 w-1.5 rounded-full bg-[#FF6600]" aria-hidden="true" />
            <span>Laatste kortingscodes &amp; deals</span>
          </h2>
          {searchQuery.trim() && (
            <button
              type="button"
              onClick={onClearSearch}
              className="text-[13px] font-bold text-[#FF6600] hover:underline whitespace-nowrap shrink-0"
            >
              Wis zoekopdracht
            </button>
          )}
        </div>

        {visibleDeals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 sm:p-12 text-center">
            <p className="text-[15px] font-bold text-[#0A3761]">
              Geen kortingscodes gevonden voor „{searchQuery.trim()}“.
            </p>
            <button
              type="button"
              onClick={onClearSearch}
              className="mt-3 text-[13.5px] font-bold text-[#FF6600] hover:underline"
            >
              Toon alle kortingscodes
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {visibleDeals.map((deal) => {
              const isCode = deal.deal_type === 'code' && Boolean(deal.code);
              const badge = parseDiscountParts(deal.discount_badge, deal.deal_type);
              const codeTail = deal.code ? deal.code.slice(-3) : 'NL';
              const votes = getVoteCounts(deal);
              const myVote = localVotes[deal.id];

              return (
                <article
                  key={deal.id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#FF6600]/60 hover:shadow-xl"
                >
                  {/* Vibrant top accent strip */}
                  <div
                    className={`h-1.5 w-full ${
                      isCode
                        ? 'bg-gradient-to-r from-[#FF6600] via-[#FF8533] to-amber-400'
                        : 'bg-gradient-to-r from-[#0A3761] via-[#11497D] to-[#10B981]'
                    }`}
                  />

                  {/* Ticket top zone: Brand tile + Standout Discount Badge */}
                  <div className="flex items-center justify-between gap-2.5 px-5 pt-4 pb-4">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/kortingscode/${deal.brand_slug}`)}
                      className="flex h-11 max-w-[140px] items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 shadow-2xs transition-colors hover:border-[#0A3761]/40 hover:bg-white"
                    >
                      <span
                        className={`text-[13.5px] truncate ${getBrandWordmarkClass(deal.brand_slug)}`}
                      >
                        {deal.brand_name}
                      </span>
                    </button>

                    <div
                      className={`flex flex-col items-end justify-center rounded-xl px-3 py-1.5 shrink-0 ${
                        isCode
                          ? 'bg-[#FFF4EC] border border-[#FF6600]/25'
                          : 'bg-[#F0F4F8] border border-[#0A3761]/15'
                      }`}
                    >
                      <span
                        className={`text-[18px] font-extrabold leading-none tabular-nums ${
                          isCode ? 'text-[#C2410C]' : 'text-[#0A3761]'
                        }`}
                      >
                        {badge.value}
                      </span>
                      <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {isCode ? 'Korting' : 'Actie'}
                      </span>
                    </div>
                  </div>

                  {/* Classic coupon perforation line with subtle cutout notches */}
                  <div className="relative flex items-center px-5">
                    <span
                      className="absolute -left-2.5 h-5 w-5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC]"
                      aria-hidden="true"
                    />
                    <div className="w-full border-t border-dashed border-[#CBD5E1]" />
                    <span
                      className="absolute -right-2.5 h-5 w-5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC]"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Card Body */}
                  <div className="flex-1 px-5 pt-4 pb-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wide text-white ${
                          isCode ? 'bg-[#0A3761]' : 'bg-[#047857]'
                        }`}
                      >
                        {isCode ? 'Code' : 'Deal'}
                      </span>
                      {deal.verified_at && (
                        <span className="inline-flex items-center gap-1 font-bold text-[#047857]">
                          <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
                          Geverifieerd
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-[15.5px] font-extrabold text-[#0A3761] leading-snug line-clamp-2 min-h-[42px] group-hover:text-[#FF6600] transition-colors">
                      {deal.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] text-slate-600 line-clamp-2 leading-relaxed">
                      {deal.description}
                    </p>
                  </div>

                  {/* Card Footer: Tactile CTA + Meta */}
                  <div className="px-5 pt-3 pb-4 space-y-2.5">
                    {isCode ? (
                      <button
                        type="button"
                        onClick={() => onSelectDeal(deal)}
                        className="group/btn flex h-[44px] w-full items-stretch overflow-hidden rounded-xl border-2 border-dashed border-[#FF6600]/45 bg-[#FFF9F4] shadow-xs transition-all hover:border-[#FF6600] hover:shadow-md"
                      >
                        <span className="flex flex-1 items-center justify-center bg-[#FF6600] px-3 text-[13.5px] font-extrabold text-white transition-colors group-hover/btn:bg-[#E55B00] whitespace-nowrap rounded-l-[9px]">
                          Toon code
                        </span>
                        <span className="flex w-[58px] shrink-0 items-center justify-center bg-[#FFF4EC] font-mono text-[12px] font-extrabold text-[#0A3761] tracking-wider">
                          {codeTail}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectDeal(deal)}
                        className="flex h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A3761] px-4 text-[13.5px] font-extrabold text-white shadow-xs transition-colors hover:bg-[#11497D] whitespace-nowrap"
                      >
                        <span>Bekijk deal</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-0.5 text-[11.5px] text-slate-500">
                      <span className="truncate">{formatDutchExpiry(deal.expires_at)}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleVoteClick(deal, true)}
                          disabled={Boolean(myVote)}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-bold tabular-nums transition-colors ${
                            myVote === 'up'
                              ? 'border-emerald-300 bg-emerald-50 text-[#047857]'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:border-emerald-300 hover:text-[#047857]'
                          }`}
                          aria-label={`Code voor ${deal.brand_name} werkte`}
                        >
                          <ThumbsUp className="h-3 w-3" />
                          <span>{votes.up}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVoteClick(deal, false)}
                          disabled={Boolean(myVote)}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-bold tabular-nums transition-colors ${
                            myVote === 'down'
                              ? 'border-rose-300 bg-rose-50 text-rose-700'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:border-rose-300 hover:text-rose-600'
                          }`}
                          aria-label={`Code voor ${deal.brand_name} werkte niet`}
                        >
                          <ThumbsDown className="h-3 w-3" />
                          <span>{votes.down}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => onNavigate('/kortingscode/deals')}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border-2 border-[#0A3761] bg-white px-6 py-3 text-[14px] font-bold text-[#0A3761] hover:bg-[#0A3761] hover:text-white transition-colors"
          >
            <span>Bekijk alle {deals.length} kortingscodes &amp; deals</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* 6. TRUSTED SHOPS (Vertrouwde winkels) */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-6 pt-14">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-[22px] sm:text-[25px] font-extrabold text-[#0A3761] tracking-tight">
              Vertrouwde winkels
            </h2>
            <p className="mt-1 text-[14px] text-slate-600">
              Direct naar geverifieerde kortingscodes van bekende Nederlandse Wonen &amp; Tuin shops.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/kortingscode/bedrijven')}
            className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[#FF6600] hover:underline whitespace-nowrap"
          >
            <span>Alle bedrijven</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {brands.slice(0, 12).map((brand) => {
            const count = brand.active_deal_count ?? 0;
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => onNavigate(`/kortingscode/${brand.slug}`)}
                className="group flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 py-5 text-center transition-all duration-150 hover:-translate-y-0.5 hover:border-[#FF6600] hover:shadow-md"
              >
                <div className="flex h-11 w-full items-center justify-center rounded-lg bg-[#F8FAFC] px-2 group-hover:bg-white transition-colors">
                  {brand.logo_url ? (
                    <img
                      src={brand.logo_url}
                      alt={brand.name}
                      referrerPolicy="no-referrer"
                      className="max-h-7 w-auto max-w-[110px] object-contain"
                    />
                  ) : (
                    <span className={`text-[15px] truncate ${getBrandWordmarkClass(brand.slug)}`}>
                      {brand.name}
                    </span>
                  )}
                </div>
                <span className="mt-2.5 text-[12px] font-semibold text-[#047857] tabular-nums">
                  {count} {count === 1 ? 'actie' : 'acties'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 7. BESPAARTIPS & BLOG (3 guides) */}
      {blogPosts.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-6 pt-14">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="text-[22px] sm:text-[25px] font-extrabold text-[#0A3761] tracking-tight">
                Bespaartips &amp; Blog
              </h2>
              <p className="mt-1 text-[14px] text-slate-600">
                Praktische koopgidsen om slimmer te kopen voor huis en tuin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/kortingscode/bespaartips')}
              className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[#FF6600] hover:underline whitespace-nowrap"
            >
              <span>Alle artikelen</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {blogPosts.slice(0, 3).map((post) => (
              <article
                key={post.id}
                onClick={() => onNavigate(`/kortingscode/bespaartips/${post.slug}`)}
                className="group cursor-pointer rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:border-[#FF6600] hover:shadow-md"
              >
                <div className="aspect-video w-full bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden">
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
                  <h3 className="mt-2 text-[16.5px] font-extrabold text-[#0A3761] leading-snug group-hover:text-[#FF6600] transition-colors">
                    {post.title}
                  </h3>
                  <p className="mt-2 text-[13.5px] text-slate-600 line-clamp-2 leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 8. CONTENT BLOCK (Over Dealyx) + 9. FAQs */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-6 pt-14 pb-14 space-y-12">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
            <div className="md:col-span-5">
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-slate-100">
                <img
                  src={aboutSavingImg}
                  alt="Over Dealyx — slim besparen op Wonen en Tuin"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="md:col-span-7">
              <p className="text-[12.5px] font-bold text-[#FF6600]">Over Dealyx</p>
              <h2 className="mt-1.5 text-[24px] sm:text-[26px] font-extrabold text-[#0A3761] leading-tight [text-wrap:balance]">
                Altijd een geverifieerde kortingscode voor jouw huis- en tuinproject
              </h2>
              <p className="mt-3 text-[14.5px] text-slate-600 leading-relaxed">
                Dealyx is het onafhankelijke Nederlandse kortingsplatform gericht op Wonen &amp;
                Tuin. Elke dag speuren we bouwmarkten, tuincentra en woonwebshops af naar
                werkende kortingscodes, vouchercodes en directe seizoensacties.
              </p>
              <p className="mt-3 text-[14.5px] text-slate-600 leading-relaxed">
                Vóór een code online verschijnt, controleren we geldigheid, minimumbesteding en
                voorwaarden. Zo bespaar je zonder frustratie aan de kassa op loungesets,
                gereedschap, verlichting en slimme energie-upgrades.
              </p>

              {aboutExpanded && (
                <div className="mt-3 space-y-3 text-[14.5px] text-slate-600 leading-relaxed">
                  <p>
                    Of je nu een voorjaarsklus bij Praxis of Gamma plant, een nieuwe BBQ zoekt bij
                    Hornbach of een loungeset bestelt bij fonQ of bol.com: op één overzichtelijke
                    winkelpagina zie je direct alle actieve codes, deals en slimme bespaartips.
                  </p>
                  <p>
                    Gebruik van Dealyx is 100% gratis. Gesponsorde bannerposities en betaalde
                    highlights worden altijd transparant gemarkeerd als „Gesponsord“.
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setAboutExpanded((v) => !v)}
                className="mt-5 inline-flex items-center justify-center rounded-lg border border-[#0A3761] px-5 py-2 text-[13.5px] font-bold text-[#0A3761] hover:bg-[#0A3761] hover:text-white transition-colors"
              >
                {aboutExpanded ? 'Toon minder' : 'Lees meer'}
              </button>
            </div>
          </div>
        </div>

        {/* 9. FAQs */}
        <div>
          <h2 className="text-[22px] sm:text-[25px] font-extrabold text-[#0A3761] tracking-tight mb-5">
            Veelgestelde vragen
          </h2>
          <div className="space-y-3">
            {DEALYX_NL_FAQS.map((item, idx) => {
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
        </div>
      </section>

      {/* 10. EMAIL SUBSCRIBER — "Mis geen enkele deal" */}
      <section className="w-full bg-white border-t border-[#E2E8F0]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-11">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-[440px]">
              <h2 className="text-[22px] sm:text-[24px] font-extrabold text-[#0A3761]">
                Mis geen enkele deal
              </h2>
              <p className="mt-1 text-[14px] text-slate-600">
                Ontvang wekelijks de beste geverifieerde kortingscodes voor Wonen &amp; Tuin direct
                in je mailbox.
              </p>
            </div>

            <form onSubmit={handleNewsletterSubmit} className="flex-1 max-w-[600px]">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="jouw@emailadres.nl"
                  aria-label="E-mailadres"
                  className="flex-1 h-11 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#FF6600] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={newsletterSubmitting}
                  className="h-11 rounded-lg bg-[#FF6600] px-6 text-[14px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60 transition-colors shrink-0 whitespace-nowrap"
                >
                  {newsletterSubmitting ? 'Aanmelden...' : 'Aanmelden'}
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
                  Ik ga akkoord met het{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('/kortingscode/privacybeleid')}
                    className="font-semibold text-[#0A3761] underline hover:text-[#FF6600]"
                  >
                    privacybeleid
                  </button>
                  .
                </span>
              </label>

              {newsletterStatus && (
                <div
                  className={`mt-2.5 inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-semibold ${
                    newsletterStatus.type === 'success'
                      ? 'bg-emerald-50 border border-emerald-200 text-[#047857]'
                      : 'bg-rose-50 border border-rose-200 text-rose-700'
                  }`}
                >
                  {newsletterStatus.type === 'success' && <ShieldCheck className="h-4 w-4 shrink-0" />}
                  <span>{newsletterStatus.message}</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
