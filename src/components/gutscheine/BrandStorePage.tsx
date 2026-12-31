import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  Flame,
  Mail,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { saveNewsletterSubscriberToFirestore } from '../../lib/firebaseSync';
import { ShopLogoMark } from './ShopLogoMark';
import type { GutscheinBrand, GutscheinDeal } from './types';

interface BrandStorePageProps {
  brand: GutscheinBrand;
  deals: GutscheinDeal[];
  expiredDeals?: GutscheinDeal[];
  allBrands?: GutscheinBrand[];
  allDeals?: GutscheinDeal[];
  onBack: () => void;
  onNavigate?: (path: string) => void;
  onSelectDeal: (deal: GutscheinDeal) => void;
  onVote: (dealId: string, worked: boolean) => void;
}

type DealFilterTab = 'all' | 'code' | 'deal';

interface BrandEditorialContent {
  rating: string;
  ratingLabel: string;
  domainLabel: string;
  aboutIntro: string;
  aboutMore: string;
  tips: string[];
}

const MAX_DISPLAY_EXPIRED = 4;

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] || 'webshop.nl';
  }
}

function getCurrentMonthYearNl(): string {
  return new Date().toLocaleDateString('nl-NL', {
    month: 'long',
    year: 'numeric',
  });
}

function formatDutchExpiry(expiresAt: string | null): string {
  if (!expiresAt) return 'Doorlopend geldig';
  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) return `Geldig t/m ${expiresAt}`;
  return `Geldig t/m ${parsed.toLocaleDateString('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;
}

function formatExpiredDate(expiresAt: string | null): string {
  if (!expiresAt) return 'Onlangs verlopen';
  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) return `Verlopen op ${expiresAt}`;
  return `Verlopen op ${parsed.toLocaleDateString('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;
}

function parseDiscountScore(badge: string): number {
  const pct = badge.match(/(\d+(?:[.,]\d+)?)\s*%/);
  if (pct) return 1000 + parseFloat(pct[1].replace(',', '.'));
  const eur = badge.match(/€\s*(\d+(?:[.,]\d+)?)/);
  if (eur) return parseFloat(eur[1].replace(',', '.'));
  const num = badge.match(/(\d+)/);
  return num ? parseFloat(num[1]) : 0;
}

function buildBrandEditorial(brand: GutscheinBrand): BrandEditorialContent {
  const domain = getHostname(brand.website_url);

  if (brand.slug === 'bol-com') {
    return {
      rating: '4.8',
      ratingLabel: 'Uitstekend',
      domainLabel: domain,
      aboutIntro:
        'bol.com is één van de grootste online warenhuizen van Nederland met miljoenen artikelen voor wonen, tuin, keuken, klussen en elektronica. Met actuele dagdeals, bundelaanbiedingen en tijdelijke kortingscodes bespaar je snel op grote en kleine aankopen.',
      aboutMore:
        'Naast reguliere kortingscodes biedt bol.com regelmatig stapelkortingen en seizoensacties zoals de Vakantiegeld Deals, Zomerdeals en Black Friday. Controleer altijd of jouw bestelling in aanmerking komt voor gratis bezorging of Select-voordeel voordat je afrekent.',
      tips: [
        'Vergelijk prijzen tijdens de wekelijkse bol.com Dagdeals voor tijdelijke kortingen tot 30%.',
        'Combineer stapelacties op tuin- en woonartikelen om per product extra korting te pakken.',
        'Bestel vanaf €20,- of gebruik Select om onnodige verzendkosten te vermijden.',
        'Zet favoriete producten op je verlanglijstje en check regelmatig prijsdalingen.',
      ],
    };
  }

  if (brand.slug === 'praxis') {
    return {
      rating: '4.8',
      ratingLabel: 'Zeer goed',
      domainLabel: domain,
      aboutIntro:
        'Praxis is één van de bekendste bouwmarkten van Nederland met een groot assortiment in verf, laminaat, gereedschap, verlichting en tuinartikelen. Met gecontroleerde kortingscodes en actiecoupons bespaar je eenvoudig op elke klus.',
      aboutMore:
        'Praxis biedt regelmatig 15% of 20% keuzekorting op één artikel of productcategorie, plus online voordeelcodes bij grotere projectbestellingen. Vergelijk de voorwaarden per code om het hoogste voordeel te pakken.',
      tips: [
        'Gebruik 20% keuzekorting op het duurste losse artikel in je winkelwagen voor maximaal euro-voordeel.',
        'Laat zware bestellingen gratis afhalen in de dichtstbijzijnde Praxis-bouwmarkt.',
        'Controleer altijd of huismerken, A-merken of reeds afgeprijsde folders zijn uitgesloten.',
        'Let op stapelacties rond verf, laminaat en tuinhout in het voor- en najaar.',
      ],
    };
  }

  if (brand.slug === 'allpowers') {
    return {
      rating: '4.9',
      ratingLabel: 'Uitstekend',
      domainLabel: domain,
      aboutIntro:
        'Allpowers is specialist in draagbare powerstations, opvouwbare zonnepanelen en slimme thuisaccu’s voor kamperen, reizen en noodstroom. In de officiële webshop vind je regelmatig bundelaanbiedingen en tijdelijke kortingscodes.',
      aboutMore:
        'Door een powerstation te combineren met een zonnepaneel in één pakket bespaar je doorgaans direct 15% tot 30% op de losse adviesprijs. Extra vouchercodes zorgen bij grotere bestellingen voor nog meer voordeel.',
      tips: [
        'Kies voor een bundelset (powerstation + zonnepaneel) — pakketkorting loopt vaak op tot 20–30%.',
        'Combineer kortingscodes met flitsacties tijdens seizoenssales voor extra voordeel.',
        'Bestel via het EU-magazijn om verzendkosten en onverwachte invoerrechten te voorkomen.',
        'Schrijf je in voor de nieuwsbrief vóór je eerste aankoop voor mogelijke extra korting.',
      ],
    };
  }

  return {
    rating: '4.7',
    ratingLabel: 'Zeer goed',
    domainLabel: domain,
    aboutIntro:
      brand.description ||
      `Ontdek actuele en geverifieerde kortingscodes, vouchercodes en directe aanbiedingen voor ${brand.name}.`,
    aboutMore: `Bij ${brand.name} kun je gedurende het hele jaar extra besparen met tijdelijke promotiecodes, exclusieve acties en seizoensuitverkopen. Check altijd deze pagina voordat je afrekent zodat je geen actief voordeel mist.`,
    tips: [
      `Vergelijk eerst procentuele kortingscodes met vaste euro-vouchers bij ${brand.name}.`,
      'Controleer altijd het minimale bestelbedrag voordat je de code in de checkout invult.',
      'Let op seizoensacties rond voorjaar, zomer en november voor de hoogste kortingen.',
      'Kopieer de code rechtstreeks via de knop om typefouten of extra spaties te voorkomen.',
    ],
  };
}

export function BrandStorePage({
  brand,
  deals,
  expiredDeals = [],
  allBrands = [],
  allDeals = [],
  onBack,
  onNavigate,
  onSelectDeal,
  onVote,
}: BrandStorePageProps) {
  const editorial = useMemo(() => buildBrandEditorial(brand), [brand]);
  const monthYear = useMemo(() => getCurrentMonthYearNl(), []);

  const [filterTab, setFilterTab] = useState<DealFilterTab>('all');
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [localVotes, setLocalVotes] = useState<Record<string, 'up' | 'down'>>({});
  const [expandedDeals, setExpandedDeals] = useState<Record<string, boolean>>({});

  // Real newsletter signup state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Reset filter when navigating between stores
  useEffect(() => {
    setFilterTab('all');
    setAboutExpanded(false);
    setOpenFaq(0);
    setExpandedDeals({});
  }, [brand.slug]);

  const toggleDealDetails = (dealId: string) => {
    setExpandedDeals((prev) => ({ ...prev, [dealId]: !prev[dealId] }));
  };

  const codeDeals = useMemo(
    () => deals.filter((d) => d.deal_type === 'code' && Boolean(d.code)),
    [deals],
  );
  const directDeals = useMemo(
    () => deals.filter((d) => !(d.deal_type === 'code' && Boolean(d.code))),
    [deals],
  );

  const visibleDeals = useMemo(() => {
    if (filterTab === 'code') return codeDeals;
    if (filterTab === 'deal') return directDeals;
    return deals;
  }, [filterTab, deals, codeDeals, directDeals]);

  // Max 4 recently expired deals (backend already retains only 2-5 day window & max 4 per brand)
  const visibleExpiredDeals = useMemo(
    () =>
      [...expiredDeals]
        .sort((a, b) => (b.expires_at ?? '').localeCompare(a.expires_at ?? ''))
        .slice(0, MAX_DISPLAY_EXPIRED),
    [expiredDeals],
  );

  // Biggest code & biggest deal for sidebar highlights
  const biggestCode = useMemo(() => {
    if (codeDeals.length === 0) return null;
    return [...codeDeals].sort(
      (a, b) => parseDiscountScore(b.discount_badge) - parseDiscountScore(a.discount_badge),
    )[0];
  }, [codeDeals]);

  const biggestDeal = useMemo(() => {
    if (directDeals.length === 0) return null;
    return [...directDeals].sort(
      (a, b) => parseDiscountScore(b.discount_badge) - parseDiscountScore(a.discount_badge),
    )[0];
  }, [directDeals]);

  // Related stores sharing categories first, falling back to other active stores
  const relatedStores = useMemo(() => {
    const brandCategoryIds = new Set(deals.flatMap((d) => d.category_ids));
    const others = allBrands.filter((b) => b.id !== brand.id && b.is_active);
    const scored = others.map((other) => {
      const otherDeals = allDeals.filter((d) => d.brand_id === other.id);
      const sharedCats = otherDeals.reduce(
        (count, d) => count + d.category_ids.filter((id) => brandCategoryIds.has(id)).length,
        0,
      );
      return {
        brand: other,
        dealCount: other.active_deal_count ?? otherDeals.length,
        score: sharedCats * 10 + (other.is_featured ? 3 : 0) + (other.active_deal_count ?? 0),
      };
    });
    return scored
      .sort((a, b) => b.score - a.score || a.brand.name.localeCompare(b.brand.name))
      .slice(0, 6);
  }, [allBrands, allDeals, brand.id, deals]);

  const lastCheckedLabel = useMemo(
    () =>
      new Date().toLocaleDateString('nl-NL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    [],
  );

  const highestHighlight = useMemo(() => {
    const pool = [...deals].sort(
      (a, b) => parseDiscountScore(b.discount_badge) - parseDiscountScore(a.discount_badge),
    );
    return pool[0]?.discount_badge ?? null;
  }, [deals]);

  const faqs = useMemo(
    () => [
      {
        q: `Hoe gebruik ik een ${brand.name} kortingscode in ${monthYear}?`,
        a: `Klik bij de gewenste code op „Toon code“, kopieer de vouchercode en plak deze tijdens het afrekenen bij ${brand.name} in het veld „Kortingscode“. De korting wordt direct verrekend op je bestelling.`,
      },
      {
        q: `Zijn de ${brand.name} aanbiedingen op Dealyx gecontroleerd?`,
        a: `Ja, alle actieve kortingscodes en deals voor ${brand.name} worden regelmatig gecontroleerd op geldigheid, minimumbestelbedrag en voorwaarden. Verlopen acties worden automatisch verplaatst en na enkele dagen verwijderd.`,
      },
      {
        q: `Waarom werkt mijn ${brand.name} kortingscode soms niet?`,
        a: 'Controleer of het minimale bestelbedrag is bereikt, of de code nog geldig is en of de artikelen in je winkelwagen niet zijn uitgesloten van korting.',
      },
      {
        q: `Wat is momenteel de hoogste korting bij ${brand.name}?`,
        a: highestHighlight
          ? `Op dit moment vind je op deze pagina een geverifieerde aanbieding met ${highestHighlight} korting bij ${brand.name}.`
          : `Bekijk de lijst hierboven voor het actuele aanbod van ${brand.name} in ${monthYear}.`,
      },
    ],
    [brand.name, monthYear, highestHighlight],
  );

  const faqJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    }),
    [faqs],
  );

  const handleVoteClick = (deal: GutscheinDeal, worked: boolean) => {
    if (localVotes[deal.id]) return;
    setLocalVotes((prev) => ({ ...prev, [deal.id]: worked ? 'up' : 'down' }));
    onVote(deal.id, worked);
  };

  const getVoteCounts = (deal: GutscheinDeal) => {
    const baseUp = Math.max(4, Math.round(((deal.click_count || 120) % 90) + 12));
    const baseDown = Math.max(0, Math.round((100 - (deal.success_rate || 97)) * 0.4));
    const mine = localVotes[deal.id];
    return {
      up: baseUp + (mine === 'up' ? 1 : 0),
      down: baseDown + (mine === 'down' ? 1 : 0),
    };
  };

  const navigateToBrand = (slug: string) => {
    if (onNavigate) {
      onNavigate(`/kortingscode/${slug}`);
    } else {
      window.location.href = `/kortingscode/${slug}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  const relatedStoresGrid = (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {relatedStores.map(({ brand: other, dealCount }) => (
        <button
          key={other.id}
          type="button"
          onClick={() => navigateToBrand(other.slug)}
          className="flex flex-col items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-colors hover:border-[#0A3761]"
        >
          <ShopLogoMark name={other.name} slug={other.slug} logoUrl={other.logo_url} size="sm" />
          <div className="min-w-0 w-full">
            <div className="truncate text-[13.5px] font-bold text-[#0A3761]">{other.name}</div>
            <div className="text-[12px] text-slate-500 tabular-nums">
              {dealCount} {dealCount === 1 ? 'actie' : 'acties'}
            </div>
          </div>
        </button>
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-4 pb-14">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Quiet top breadcrumb */}
      <nav
        aria-label="Kruimelpad"
        className="mb-4 flex items-center gap-2 text-[13px] text-slate-500 min-w-0"
      >
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 font-semibold text-[#0A3761] hover:text-[#FF6600] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Alle winkels</span>
        </button>
        <span aria-hidden="true">/</span>
        <span className="truncate font-medium text-slate-600">{brand.name}</span>
      </nav>

      {/* Main 2-column layout (Desktop: Sticky left sidebar + Right main column) */}
      <div className="grid grid-cols-1 lg:grid-cols-[296px_minmax(0,1fr)] gap-6 items-start">
        {/* ================= DESKTOP LEFT STICKY SIDEBAR ================= */}
        <aside className="hidden lg:block space-y-4 lg:sticky lg:top-[88px]">
          {/* Single Store Logo, Rating & Prominent Official Store Button */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 text-center">
            <a
              href={brand.affiliate_url}
              target="_blank"
              rel="noopener sponsored nofollow"
              className="inline-flex justify-center focus-visible:outline-[#FF6600] rounded-lg"
              aria-label={`Bezoek ${brand.name} (${editorial.domainLabel})`}
            >
              <ShopLogoMark
                name={brand.name}
                slug={brand.slug}
                logoUrl={brand.logo_url}
                size="lg"
              />
            </a>

            <div className="mt-3.5 flex items-center justify-center gap-1.5 text-[13px]">
              <div
                className="flex items-center gap-0.5"
                aria-label={`Beoordeling ${editorial.rating} uit 5`}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="h-3.5 w-3.5 text-[#F59E0B] fill-[#F59E0B]" />
                ))}
              </div>
              <span className="font-bold text-[#0A3761] tabular-nums">{editorial.rating}</span>
              <span className="text-slate-500">· {editorial.ratingLabel}</span>
            </div>

            <a
              href={brand.affiliate_url}
              target="_blank"
              rel="noopener sponsored nofollow"
              className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A3761] px-4 text-[13.5px] font-bold text-white shadow-xs transition-colors hover:bg-[#11497D]"
            >
              <span>Bezoek {editorial.domainLabel}</span>
              <ExternalLink className="h-4 w-4 shrink-0" />
            </a>
          </section>

          {/* 1. Overzicht */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-[14px] font-bold text-[#0A3761]">Overzicht</h2>
            <dl className="mt-3 divide-y divide-slate-100 text-[13px]">
              <div className="flex items-center justify-between py-2">
                <dt className="text-slate-600">Actieve acties</dt>
                <dd className="font-bold text-[#0A3761] tabular-nums">{deals.length}</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-slate-600">Kortingscodes</dt>
                <dd className="font-bold text-[#C2410C] tabular-nums">{codeDeals.length}</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-slate-600">Directe deals</dt>
                <dd className="font-bold text-[#0A3761] tabular-nums">{directDeals.length}</dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-slate-600">Gecontroleerd</dt>
                <dd className="font-medium text-slate-700">{lastCheckedLabel}</dd>
              </div>
            </dl>
            <nav
              aria-label="Snel navigeren"
              className="mt-3 flex flex-col border-t border-slate-100 pt-3 space-y-1.5 text-[13px] font-medium"
            >
              <button
                type="button"
                onClick={() => scrollToSection('actieve-acties')}
                className="text-left text-slate-600 hover:text-[#FF6600] transition-colors"
              >
                Actieve aanbiedingen
              </button>
              {visibleExpiredDeals.length > 0 && (
                <button
                  type="button"
                  onClick={() => scrollToSection('verlopen-acties')}
                  className="text-left text-slate-600 hover:text-[#FF6600] transition-colors"
                >
                  Onlangs verlopen ({visibleExpiredDeals.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => scrollToSection('over-winkel')}
                className="text-left text-slate-600 hover:text-[#FF6600] transition-colors"
              >
                Over {brand.name}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('bespaartips')}
                className="text-left text-slate-600 hover:text-[#FF6600] transition-colors"
              >
                Bespaartips
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('faq')}
                className="text-left text-slate-600 hover:text-[#FF6600] transition-colors"
              >
                Veelgestelde vragen
              </button>
            </nav>
          </section>

          {/* 2. Grootste deal */}
          {biggestDeal && (
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-[14px] font-bold text-[#0A3761]">Grootste deal</h2>
              <div className="mt-2.5 text-[24px] font-extrabold tracking-tight text-[#0A3761] tabular-nums leading-none">
                {biggestDeal.discount_badge}
              </div>
              <p className="mt-2 text-[13px] text-slate-600 leading-snug">{biggestDeal.title}</p>
              <button
                type="button"
                onClick={() => onSelectDeal(biggestDeal)}
                className="mt-3.5 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#0A3761] px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#11497D]"
              >
                <span>Bekijk deal</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </section>
          )}

          {/* 3. Grootste code */}
          {biggestCode && (
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-[14px] font-bold text-[#0A3761]">Grootste code</h2>
              <div className="mt-2.5 text-[24px] font-extrabold tracking-tight text-[#C2410C] tabular-nums leading-none">
                {biggestCode.discount_badge}
              </div>
              <p className="mt-2 text-[13px] text-slate-600 leading-snug">{biggestCode.title}</p>
              <button
                type="button"
                onClick={() => onSelectDeal(biggestCode)}
                className="mt-3.5 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#FF6600] px-4 text-[13px] font-bold text-white transition-colors hover:bg-[#E55B00]"
              >
                <span>Toon code</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </section>
          )}

          {/* 4. Gerelateerde winkels */}
          {relatedStores.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-[14px] font-bold text-[#0A3761]">Gerelateerde winkels</h2>
              <ul className="mt-3 divide-y divide-slate-100">
                {relatedStores.slice(0, 5).map(({ brand: other, dealCount }) => (
                  <li key={other.id}>
                    <button
                      type="button"
                      onClick={() => navigateToBrand(other.slug)}
                      className="flex w-full items-center justify-between gap-2.5 py-2.5 text-left transition-colors hover:text-[#FF6600]"
                    >
                      <span className="truncate text-[13.5px] font-semibold text-[#0A3761] hover:text-[#FF6600]">
                        {other.name}
                      </span>
                      <span className="text-[12px] text-slate-500 tabular-nums shrink-0">
                        {dealCount} {dealCount === 1 ? 'actie' : 'acties'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 5. Bespaartips (short sidebar summary + jump) */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-[14px] font-bold text-[#0A3761]">Bespaartips</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-slate-600">{editorial.tips[0]}</p>
            <button
              type="button"
              onClick={() => scrollToSection('bespaartips')}
              className="mt-3 inline-flex items-center gap-1 text-[13px] font-bold text-[#FF6600] hover:underline"
            >
              <span>Alle {editorial.tips.length} tips bekijken</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </section>
        </aside>

        {/* ================= MAIN CONTENT COLUMN ================= */}
        <div className="flex flex-col space-y-6 min-w-0">
          {/* 1. Store Header: Centered Logo -> Heading (Name + auto Month Year) -> Ratings -> Big Colored Store Button */}
          <section className="order-1 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            {/* Mobile centered layout */}
            <div className="flex flex-col items-center text-center lg:hidden">
              <a
                href={brand.affiliate_url}
                target="_blank"
                rel="noopener sponsored nofollow"
                className="focus-visible:outline-[#FF6600] rounded-xl"
                aria-label={`Bezoek ${brand.name}`}
              >
                <ShopLogoMark
                  name={brand.name}
                  slug={brand.slug}
                  logoUrl={brand.logo_url}
                  size="lg"
                />
              </a>

              <h1 className="mt-4 text-[24px] font-extrabold tracking-tight text-[#0A3761] leading-tight [text-wrap:balance]">
                {brand.name} kortingscodes {monthYear}
              </h1>

              {/* Ratings right below heading */}
              <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[13.5px]">
                <div
                  className="flex items-center gap-0.5"
                  aria-label={`Beoordeling ${editorial.rating} uit 5`}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="h-4 w-4 text-[#F59E0B] fill-[#F59E0B]" />
                  ))}
                </div>
                <span className="font-extrabold text-[#0A3761] tabular-nums">{editorial.rating}</span>
                <span className="text-slate-500">· {editorial.ratingLabel}</span>
              </div>

              {/* Big prominent colored store CTA button below ratings */}
              <a
                href={brand.affiliate_url}
                target="_blank"
                rel="noopener sponsored nofollow"
                className="mt-4 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A3761] px-6 text-[15px] font-extrabold text-white shadow-sm transition-colors hover:bg-[#11497D]"
              >
                <span>Bezoek {editorial.domainLabel}</span>
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>
            </div>

            {/* Desktop header */}
            <div className="hidden lg:block">
              <h1 className="text-[30px] font-extrabold tracking-tight text-[#0A3761] leading-tight [text-wrap:balance]">
                {brand.name} kortingscodes {monthYear}
              </h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-slate-500">
                <span className="font-semibold text-[#0A3761] tabular-nums">
                  {deals.length} actieve {deals.length === 1 ? 'aanbieding' : 'aanbiedingen'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {codeDeals.length} {codeDeals.length === 1 ? 'code' : 'codes'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#047857] font-semibold">
                  <ShieldCheck className="h-4 w-4" />
                  Gecontroleerd in {monthYear}
                </span>
              </p>
            </div>
          </section>

          {/* Swipeable Horizontal Text Filter Strip (hand-scrollable right-to-left on mobile & desktop) */}
          <div className="order-1 -mt-2 border-b border-slate-200">
            <div
              role="tablist"
              aria-label="Filter aanbiedingen en secties"
              className="flex items-center gap-6 overflow-x-auto px-1 pb-0 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden touch-pan-x"
            >
              {(
                [
                  { id: 'all' as const, label: `Alles (${deals.length})` },
                  { id: 'code' as const, label: `Kortingscodes (${codeDeals.length})` },
                  { id: 'deal' as const, label: `Directe deals (${directDeals.length})` },
                ] as const
              ).map((tab) => {
                const active = filterTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilterTab(tab.id)}
                    className={`relative min-h-[44px] pb-3 pt-1 text-[14px] whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                      active
                        ? 'font-extrabold text-[#0A3761] border-b-2 border-[#FF6600]'
                        : 'font-semibold text-slate-500 border-b-2 border-transparent hover:text-[#0A3761]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}

              {visibleExpiredDeals.length > 0 && (
                <button
                  type="button"
                  onClick={() => scrollToSection('verlopen-acties')}
                  className="min-h-[44px] pb-3 pt-1 text-[14px] font-semibold text-slate-500 border-b-2 border-transparent hover:text-[#0A3761] whitespace-nowrap shrink-0 tabular-nums transition-colors"
                >
                  Verlopen ({visibleExpiredDeals.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => scrollToSection('bespaartips')}
                className="min-h-[44px] pb-3 pt-1 text-[14px] font-semibold text-slate-500 border-b-2 border-transparent hover:text-[#0A3761] whitespace-nowrap shrink-0 transition-colors"
              >
                Bespaartips
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('faq')}
                className="min-h-[44px] pb-3 pt-1 text-[14px] font-semibold text-slate-500 border-b-2 border-transparent hover:text-[#0A3761] whitespace-nowrap shrink-0 transition-colors"
              >
                Veelgestelde vragen
              </button>
            </div>
          </div>

          {/* 2. Active Coupon Deals List */}
          <section id="actieve-acties" className="order-2 scroll-mt-24 space-y-3">
            {visibleDeals.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
                <p className="text-[14.5px] font-medium text-slate-600">
                  {filterTab === 'code'
                    ? `Momenteel zijn er geen actieve kortingscodes voor ${brand.name}.`
                    : filterTab === 'deal'
                      ? `Momenteel zijn er geen directe deals voor ${brand.name}.`
                      : `Momenteel zijn er geen actieve aanbiedingen voor ${brand.name}.`}
                </p>
                {filterTab !== 'all' && deals.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFilterTab('all')}
                    className="mt-3 text-[13.5px] font-bold text-[#FF6600] hover:underline"
                  >
                    Toon alle {deals.length} aanbiedingen
                  </button>
                )}
              </div>
            ) : (
              visibleDeals.map((deal, idx) => {
                const isCode = deal.deal_type === 'code' && Boolean(deal.code);
                const codeTail = deal.code ? deal.code.slice(-3) : 'NL';
                const votes = getVoteCounts(deal);
                const myVote = localVotes[deal.id];
                const isTopOffer = idx === 0 && filterTab === 'all';
                const isExpanded = Boolean(expandedDeals[deal.id]);
                const hasDetails =
                  Boolean(deal.description?.trim()) ||
                  deal.min_spend_eur !== null ||
                  (deal.terms && deal.terms.length > 0);

                return (
                  <article
                    key={deal.id}
                    className={`overflow-hidden rounded-2xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                      isCode
                        ? 'border-orange-200/90 hover:border-[#FF6600]'
                        : isTopOffer
                          ? 'border-[#0A3761]/35 shadow-sm hover:border-[#0A3761]'
                          : 'border-slate-200 hover:border-[#0A3761]/50'
                    }`}
                  >
                    {/* Distinct top accent strip: Top offer bar on first card, thin color bar on others */}
                    {isTopOffer ? (
                      <div className="flex items-center justify-between gap-2 bg-[#0A3761] px-4 sm:px-5 py-2 text-white">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-extrabold tracking-wide">
                          <Flame className="h-3.5 w-3.5 text-[#FF6600] shrink-0" />
                          <span>Top aanbieding van vandaag</span>
                        </span>
                        <span className="text-[11.5px] font-medium text-white/80 whitespace-nowrap">
                          Meest gebruikt
                        </span>
                      </div>
                    ) : (
                      <div
                        className={`h-1 w-full ${
                          isCode
                            ? 'bg-gradient-to-r from-[#FF6600] to-amber-400'
                            : 'bg-gradient-to-r from-[#0A3761] to-[#10B981]'
                        }`}
                        aria-hidden="true"
                      />
                    )}

                    {/* Product-card-style Mobile Layout + Perforated Ticket Desktop Layout */}
                    <div className="flex flex-col sm:flex-row sm:items-stretch">
                      {/* DISCOUNT HIGHLIGHT BLOCK (Mobile: Centered hero block with trust badge below; Desktop: Full-height left tinted stub) */}
                      <div
                        className={`flex flex-col items-center justify-center px-5 pt-5 pb-4 sm:p-5 sm:w-[164px] shrink-0 text-center ${
                          isCode ? 'bg-[#FFF5EC]' : 'bg-[#EEF5FA]'
                        }`}
                      >
                        <span
                          className={`text-[34px] sm:text-[32px] font-black tracking-tight tabular-nums leading-none ${
                            isCode ? 'text-[#C2410C]' : 'text-[#0A3761]'
                          }`}
                        >
                          {deal.discount_badge}
                        </span>
                        <span
                          className={`mt-1.5 text-[13px] font-extrabold leading-none ${
                            isCode ? 'text-[#EA580C]' : 'text-[#0A3761]'
                          }`}
                        >
                          {isCode ? 'Kortingscode' : 'Directe deal'}
                        </span>

                        {/* Trust badge directly below highlighted discount */}
                        {deal.verified_at && (
                          <span className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-bold text-[#047857]">
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                            <span>Geverifieerd</span>
                          </span>
                        )}
                      </div>

                      {/* Desktop dashed perforation divider with semicircular top/bottom notches */}
                      <div className="relative hidden sm:flex items-center shrink-0" aria-hidden="true">
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full border border-slate-200 bg-[#F8FAFC]" />
                        <div
                          className={`h-full border-l-2 border-dashed ${
                            isCode ? 'border-orange-200' : 'border-slate-200'
                          }`}
                        />
                        <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 h-5 w-5 rounded-full border border-slate-200 bg-[#F8FAFC]" />
                      </div>

                      {/* CENTER HEADING + RIGHT CTA (Expiry BELOW button!) */}
                      <div className="flex flex-1 flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white px-5 py-5 sm:px-6 min-w-0">
                        <div className="min-w-0 flex-1 text-center sm:text-left">
                          {deal.is_exclusive && (
                            <div className="mb-1 text-[12px] font-extrabold text-[#C2410C]">
                              Exclusieve aanbieding
                            </div>
                          )}

                          <h2 className="text-[18px] sm:text-[18.5px] font-extrabold text-[#0A3761] leading-snug [text-wrap:balance]">
                            {deal.title}
                          </h2>
                        </div>

                        {/* CTA Button + Expiry Date BELOW Button + Compact utility row */}
                        <div className="sm:w-[216px] shrink-0 flex flex-col items-center gap-2.5">
                          {isCode ? (
                            <button
                              type="button"
                              onClick={() => onSelectDeal(deal)}
                              className="group relative flex min-h-[50px] w-full items-stretch overflow-hidden rounded-xl border border-dashed border-[#C2410C]/45 bg-[#FFF7EF] shadow-xs transition-all hover:border-[#FF6600] hover:shadow-sm"
                            >
                              <span className="relative z-10 flex flex-1 items-center justify-center bg-[#FF6600] px-4 text-[14.5px] font-extrabold text-white transition-colors group-hover:bg-[#E55B00] whitespace-nowrap">
                                Toon code
                                <span
                                  aria-hidden="true"
                                  className="absolute -right-[7px] top-0 bottom-0 w-3.5 -skew-x-[12deg] bg-[#FF6600] group-hover:bg-[#E55B00] transition-colors"
                                />
                              </span>
                              <span className="flex w-[66px] shrink-0 items-center justify-center pl-2.5 pr-1.5 font-mono text-[12.5px] font-extrabold text-[#9A3412] tracking-wider select-none">
                                {codeTail}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSelectDeal(deal)}
                              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A3761] px-5 text-[14.5px] font-extrabold text-white shadow-xs transition-colors hover:bg-[#11497D] whitespace-nowrap"
                            >
                              <span>Bekijk deal</span>
                              <ExternalLink className="h-4 w-4" />
                            </button>
                          )}

                          {/* Expiry date BELOW button */}
                          <span className="text-[12px] font-medium text-slate-500 tabular-nums text-center">
                            {formatDutchExpiry(deal.expires_at)}
                          </span>

                          {/* Bottom compact controls: Meer info + Joined Vote Control */}
                          <div className="mt-0.5 flex w-full items-center justify-between sm:justify-center gap-3 pt-1">
                            {hasDetails ? (
                              <button
                                type="button"
                                onClick={() => toggleDealDetails(deal.id)}
                                aria-expanded={isExpanded}
                                className="inline-flex min-h-[34px] items-center gap-1 text-[12.5px] font-semibold text-slate-500 hover:text-[#0A3761] transition-colors"
                              >
                                <span>{isExpanded ? 'Minder info' : 'Meer info'}</span>
                                <ChevronDown
                                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                                    isExpanded ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                            ) : (
                              <span className="sm:hidden" />
                            )}

                            <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white divide-x divide-slate-200">
                              <button
                                type="button"
                                onClick={() => handleVoteClick(deal, true)}
                                disabled={Boolean(myVote)}
                                aria-label="Actie werkte"
                                className={`inline-flex min-h-[34px] items-center gap-1 px-2.5 text-[12px] font-semibold tabular-nums transition-colors ${
                                  myVote === 'up'
                                    ? 'bg-emerald-50 text-[#047857]'
                                    : 'text-slate-600 hover:bg-emerald-50/70 hover:text-[#047857]'
                                }`}
                              >
                                <ThumbsUp className="h-3.5 w-3.5" />
                                <span>{votes.up}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleVoteClick(deal, false)}
                                disabled={Boolean(myVote)}
                                aria-label="Actie werkte niet"
                                className={`inline-flex min-h-[34px] items-center gap-1 px-2.5 text-[12px] font-semibold tabular-nums transition-colors ${
                                  myVote === 'down'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'text-slate-600 hover:bg-rose-50/70 hover:text-rose-600'
                                }`}
                              >
                                <ThumbsDown className="h-3.5 w-3.5" />
                                <span>{votes.down}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Description / Terms drawer (hidden by default!) */}
                    {hasDetails && isExpanded && (
                      <div className="border-t border-slate-100 bg-slate-50/80 px-5 sm:px-6 py-4 text-[13.5px] leading-relaxed text-slate-600 space-y-2">
                        {deal.description?.trim() && <p>{deal.description}</p>}
                        {deal.min_spend_eur !== null && (
                          <p className="text-[12.5px] font-semibold text-[#0A3761] tabular-nums">
                            Minimaal bestelbedrag: €{deal.min_spend_eur},-
                          </p>
                        )}
                        {deal.terms && deal.terms.length > 0 && (
                          <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-slate-500">
                            {deal.terms.map((term) => (
                              <li key={term}>{term}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </section>

          {/* 3. Recently Expired Deals (max 4, expired within 2-5 days; older/excess auto-deleted) */}
          {visibleExpiredDeals.length > 0 && (
            <section id="verlopen-acties" className="order-3 scroll-mt-24 pt-2">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[18px] font-bold text-slate-700">
                  Onlangs verlopen {brand.name} aanbiedingen
                </h2>
                <span className="text-[12.5px] text-slate-500">
                  Maximaal {MAX_DISPLAY_EXPIRED} recente verlopen acties
                </span>
              </div>

              <div className="space-y-2.5">
                {visibleExpiredDeals.map((deal) => {
                  const isCode = deal.deal_type === 'code' && Boolean(deal.code);
                  return (
                    <article
                      key={deal.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 opacity-80"
                    >
                      <div className="flex sm:flex-col sm:w-[116px] shrink-0 items-baseline sm:items-center justify-between sm:justify-center gap-1 sm:border-r sm:border-slate-200 sm:pr-4 text-center">
                        <span className="text-[20px] font-bold tracking-tight text-slate-500 tabular-nums leading-none line-through decoration-slate-400">
                          {deal.discount_badge}
                        </span>
                        <span className="text-[11.5px] font-medium text-slate-500">
                          {isCode ? 'Code' : 'Deal'}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-[15.5px] font-semibold text-slate-600 leading-snug">
                          {deal.title}
                        </h3>
                        <p className="mt-1 text-[12.5px] text-slate-500 tabular-nums">
                          {formatExpiredDate(deal.expires_at)}
                        </p>
                      </div>

                      <div className="sm:w-[160px] shrink-0 text-[12.5px] font-semibold text-slate-500 sm:text-center">
                        Verlopen
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Mobile-only Related Stores section right after expired coupons */}
          {relatedStores.length > 0 && (
            <section className="order-4 lg:hidden pt-1">
              <h2 className="text-[19px] font-bold text-[#0A3761] mb-3">Gerelateerde winkels</h2>
              {relatedStoresGrid}
            </section>
          )}

          {/* Bottom Content (Desktop: right after expired deals; Mobile: after saving tips) */}
          <section
            id="over-winkel"
            className="order-6 lg:order-4 scroll-mt-24 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <h2 className="text-[20px] font-extrabold text-[#0A3761]">
              Over {brand.name} kortingscodes
            </h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600 max-w-[72ch]">
              {editorial.aboutIntro}
            </p>
            {aboutExpanded && (
              <p className="mt-3 text-[14.5px] leading-relaxed text-slate-600 max-w-[72ch]">
                {editorial.aboutMore}
              </p>
            )}
            <button
              type="button"
              onClick={() => setAboutExpanded((v) => !v)}
              className="mt-3 text-[13.5px] font-bold text-[#0A3761] hover:text-[#FF6600] transition-colors"
            >
              {aboutExpanded ? 'Toon minder' : 'Lees meer'}
            </button>

            <dl className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-100 pt-5 text-[13px]">
              <div>
                <dt className="text-slate-500">Actieve acties</dt>
                <dd className="mt-1 text-[16px] font-bold text-[#0A3761] tabular-nums">
                  {deals.length}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Kortingscodes</dt>
                <dd className="mt-1 text-[16px] font-bold text-[#C2410C] tabular-nums">
                  {codeDeals.length}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Website</dt>
                <dd className="mt-1 truncate">
                  <a
                    href={brand.affiliate_url}
                    target="_blank"
                    rel="noopener sponsored nofollow"
                    className="font-bold text-[#0A3761] hover:text-[#FF6600] hover:underline"
                  >
                    {editorial.domainLabel}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Laatst gecheckt</dt>
                <dd className="mt-1 font-bold text-[#047857]">{monthYear}</dd>
              </div>
            </dl>
          </section>

          {/* Saving Tips (Desktop: after Bottom Content; Mobile: right after Related Stores) */}
          <section
            id="bespaartips"
            className="order-5 lg:order-5 scroll-mt-24 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <h2 className="text-[20px] font-extrabold text-[#0A3761]">
              Slimme bespaartips voor {brand.name}
            </h2>
            <ol className="mt-4 divide-y divide-slate-100">
              {editorial.tips.map((tip, idx) => (
                <li
                  key={tip}
                  className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-0 text-[14px] leading-relaxed text-slate-600"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[12px] font-bold text-[#0A3761] tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* FAQs */}
          <section
            id="faq"
            className="order-7 scroll-mt-24 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <h2 className="text-[20px] font-extrabold text-[#0A3761] mb-3">
              Veelgestelde vragen over {brand.name}
            </h2>
            <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left"
                    >
                      <span className="text-[14.5px] font-bold text-[#0A3761] leading-snug">
                        {item.q}
                      </span>
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 text-[#FF6600]">
                        {isOpen ? (
                          <Minus className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="pb-4 pr-8 text-[14px] leading-relaxed text-slate-600">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Email Subscriber Box */}
          <section
            id="nieuwsbrief"
            className="order-8 scroll-mt-24 rounded-xl border border-slate-200 bg-[#0A3761] p-5 sm:p-7 text-white"
          >
            <div className="max-w-[600px]">
              <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-orange-300">
                <Mail className="h-4 w-4" />
                <span>Dealyx deal-alerts</span>
              </div>
              <h2 className="mt-2 text-[21px] sm:text-[24px] font-extrabold tracking-tight leading-snug">
                Mis geen nieuwe {brand.name} kortingscodes
              </h2>
              <p className="mt-1.5 text-[14px] text-slate-200 leading-relaxed">
                Ontvang gratis de beste nieuwe kortingscodes en seizoensdeals van {brand.name} en
                vergelijkbare Nederlandse winkels in je inbox.
              </p>

              <form onSubmit={handleNewsletterSubmit} className="mt-5 space-y-3">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="jouw@emailadres.nl"
                    aria-label="E-mailadres voor kortingscodes"
                    required
                    className="h-[46px] flex-1 rounded-lg bg-white px-4 text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                  />
                  <button
                    type="submit"
                    disabled={newsletterSubmitting}
                    className="min-h-[46px] shrink-0 rounded-lg bg-[#FF6600] px-6 text-[14px] font-bold text-white transition-colors hover:bg-[#E55B00] disabled:opacity-70 whitespace-nowrap"
                  >
                    {newsletterSubmitting ? 'Aanmelden...' : 'Aanmelden'}
                  </button>
                </div>

                <label className="flex items-start gap-2.5 text-[12.5px] text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newsletterConsent}
                    onChange={(e) => setNewsletterConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-white/30 accent-[#FF6600]"
                  />
                  <span>
                    Ja, stuur mij gratis kortingscodes en aanbiedingen. Ik ga akkoord met het{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate?.('/privacybeleid')}
                      className="underline text-white hover:text-orange-300"
                    >
                      privacybeleid
                    </button>
                    .
                  </span>
                </label>

                {newsletterStatus && (
                  <p
                    role="status"
                    className={`flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-[13px] font-semibold ${
                      newsletterStatus.type === 'success'
                        ? 'bg-emerald-500/20 text-emerald-100'
                        : 'bg-rose-500/25 text-rose-100'
                    }`}
                  >
                    {newsletterStatus.type === 'success' && (
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                    )}
                    <span>{newsletterStatus.message}</span>
                  </p>
                )}
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
