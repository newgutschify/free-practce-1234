import { useMemo, useState } from 'react';
import { ExternalLink, Flame, Search, Sparkles, Tag, X } from 'lucide-react';
import { SafeRichText } from '../SafeRichText';
import { DealTicketRow } from './DealTicketRow';
import { FaqAccordion, type FaqItem } from './FaqAccordion';
import type {
  GutscheinCategory,
  GutscheinDeal,
  GutscheinPage,
  GutscheinSponsoredOffer,
} from './types';

interface SpecialeAanbiedingenPageProps {
  deals: GutscheinDeal[];
  categories: GutscheinCategory[];
  sponsoredOffers: GutscheinSponsoredOffer[];
  seoPage?: GutscheinPage | null;
  onNavigate: (path: string) => void;
  onSelectDeal: (deal: GutscheinDeal) => void;
}

function getDutchSeasonLabel(): { label: string; headline: string } {
  const month = new Date().getMonth(); // 0-11
  const year = new Date().getFullYear();
  if (month >= 2 && month <= 4) {
    return {
      label: `Voorjaarsacties ${year}`,
      headline: 'Speciale voorjaarsaanbiedingen & topdeals',
    };
  }
  if (month >= 5 && month <= 7) {
    return {
      label: `Zomerdeals ${year}`,
      headline: 'Speciale zomeraanbiedingen & hete deals',
    };
  }
  if (month >= 8 && month <= 10) {
    return {
      label: `Najaarsacties ${year}`,
      headline: 'Speciale najaarsaanbiedingen & kortingsweken',
    };
  }
  return {
    label: `Winterdeals ${year}`,
    headline: 'Speciale winteraanbiedingen & seizoensdeals',
  };
}

const OFFERS_FAQS: FaqItem[] = [
  {
    question: 'Hoe selecteert Dealyx de speciale seizoensaanbiedingen?',
    answer:
      'Onze redactie bundelt tijdelijke acties, bundelvoordelen en exclusieve kortingscodes van betrouwbare Nederlandse winkels. We geven voorrang aan deals met een hoog kortingspercentage en duidelijke voorwaarden.',
  },
  {
    question: 'Kan ik speciale aanbiedingen filteren op categorie?',
    answer:
      'Ja. Gebruik de categorieknoppen direct boven het aanbiedingenoverzicht om snel te schakelen tussen bijvoorbeeld Tuinmeubelen, Gereedschap, Barbecues, Verlichting of Wonen & Meubels.',
  },
  {
    question: 'Wat is het verschil tussen een kortingscode en een directe deal?',
    answer:
      'Bij een kortingscode kopieer je een unieke code die je invult bij het afrekenen. Bij een directe deal is de korting al automatisch verrekend op de actiepagina van de webshop.',
  },
  {
    question: 'Hoe lang blijven tijdelijke acties geldig?',
    answer:
      'De geldigheidsduur verschilt per webshop en staat altijd bij de deal vermeld. Populaire seizoensaanbiedingen zijn vaak geldig zolang de voorraad strekt, dus wacht niet te lang bij een goede deal.',
  },
];

export function SpecialeAanbiedingenPage({
  deals,
  categories,
  sponsoredOffers,
  seoPage,
  onNavigate,
  onSelectDeal,
}: SpecialeAanbiedingenPageProps) {
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<'all' | 'code' | 'deal' | 'exclusive'>('all');

  const season = useMemo(() => getDutchSeasonLabel(), []);

  const orderedDeals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...deals]
      .sort((a, b) => {
        const aScore = (a.is_exclusive ? 4 : 0) + (a.is_featured ? 2 : 0) + a.priority / 100;
        const bScore = (b.is_exclusive ? 4 : 0) + (b.is_featured ? 2 : 0) + b.priority / 100;
        return bScore - aScore;
      })
      .filter((d) => {
        if (categoryId !== 'ALL' && !d.category_ids.includes(categoryId)) return false;
        if (typeFilter === 'code' && d.deal_type !== 'code') return false;
        if (typeFilter === 'deal' && d.deal_type !== 'deal') return false;
        if (typeFilter === 'exclusive' && !d.is_exclusive) return false;
        if (!q) return true;
        return (
          d.title.toLowerCase().includes(q) ||
          d.brand_name.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          d.discount_badge.toLowerCase().includes(q) ||
          d.categories.some((c) => c.name.toLowerCase().includes(q))
        );
      });
  }, [deals, categoryId, typeFilter, query]);

  const featuredCount = useMemo(
    () => deals.filter((d) => d.is_featured || d.is_exclusive).length,
    [deals],
  );
  const exclusiveCount = useMemo(() => deals.filter((d) => d.is_exclusive).length, [deals]);
  const highlightCards = useMemo(() => sponsoredOffers.slice(0, 3), [sponsoredOffers]);

  return (
    <div className="bg-[#F8FAFC]">
      {/* Seasonal Hero */}
      <section className="relative overflow-hidden bg-[#0A3761] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 82% 22%, rgba(255,102,0,0.55) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(16,185,129,0.35) 0%, transparent 40%)',
          }}
        />
        <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="text-[12.5px] font-semibold text-white/70 mb-3">
            <button
              type="button"
              onClick={() => onNavigate('/kortingscode')}
              className="hover:text-white transition-colors"
            >
              Home
            </button>
            <span className="mx-2 text-white/40">/</span>
            <span className="text-white">Speciale aanbiedingen</span>
          </nav>

          <div className="inline-flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-[#FDBA74] mb-2">
            <Flame className="h-4 w-4 text-[#FF6600]" />
            <span>{season.label}</span>
          </div>

          <h1 className="text-[28px] sm:text-[40px] font-extrabold tracking-tight leading-[1.12] max-w-[780px] [text-wrap:balance]">
            {season.headline}
          </h1>
          <p className="mt-3 text-[15px] sm:text-[16.5px] text-white/80 leading-relaxed max-w-[62ch]">
            Ontdek tijdelijke acties, bundelvoordeel en exclusieve kortingscodes bij bekende merken.
            Filter op categorie en pak direct het hoogste seizoensvoordeel.
          </p>

          {/* Search bar */}
          <div className="mt-6 flex h-[50px] max-w-[560px] items-center rounded-xl bg-white px-3 shadow-lg focus-within:ring-2 focus-within:ring-[#FF6600]">
            <Search className="h-5 w-5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Zoek aanbieding, merk of productgroep..."
              aria-label="Zoek speciale aanbiedingen"
              className="w-full bg-transparent px-3 text-[14.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none min-w-0"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                aria-label="Zoekopdracht wissen"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Unboxed clean metadata stats */}
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] font-semibold text-white/85">
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Tag className="h-4 w-4 text-[#FF6600]" />
              {deals.length} actieve deals
            </span>
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Flame className="h-4 w-4 text-[#FACC15]" />
              {featuredCount} uitgelichte seizoensacties
            </span>
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Sparkles className="h-4 w-4 text-[#10B981]" />
              {exclusiveCount} exclusief via Dealyx
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8 sm:py-10 space-y-10">
        {/* Highlight banners from backend */}
        {highlightCards.length > 0 && (
          <section aria-label="Uitgelichte seizoenscampagnes">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {highlightCards.map((offer) => (
                <a
                  key={offer.id}
                  href={offer.affiliate_url}
                  target="_blank"
                  rel={offer.is_sponsored ? 'sponsored nofollow noopener' : 'nofollow noopener'}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition-all hover:-translate-y-0.5 hover:border-[#FF6600] hover:shadow-md"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
                    <img
                      src={offer.image_url}
                      alt={offer.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A3761]/80 via-[#0A3761]/20 to-transparent" />
                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
                      <span className="text-[12px] font-bold uppercase tracking-wider text-white/90">
                        {offer.shop_name}
                      </span>
                      <span className="rounded-lg bg-[#FF6600] px-2.5 py-1 text-[13px] font-extrabold tabular-nums">
                        {offer.discount_text}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {offer.is_sponsored ? 'Gesponsorde actie' : 'Uitgelichte seizoensdeal'}
                      </div>
                      <h2 className="mt-1 text-[15.5px] font-extrabold text-[#0A3761] leading-snug line-clamp-2 group-hover:text-[#FF6600] transition-colors">
                        {offer.title}
                      </h2>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0A3761] group-hover:text-[#FF6600]">
                      Bekijk actie <ExternalLink className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Filters + Deals list */}
        <section aria-label="Filterbare seizoensaanbiedingen" className="space-y-5">
          {/* Category filter row (scrollable on mobile) */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
              <button
                type="button"
                onClick={() => setCategoryId('ALL')}
                className={`min-h-[40px] rounded-lg px-3.5 text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                  categoryId === 'ALL'
                    ? 'bg-[#0A3761] text-white'
                    : 'border border-[#E2E8F0] bg-white text-[#0A3761] hover:border-[#FF6600]'
                }`}
              >
                Alle categorieën
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`min-h-[40px] rounded-lg px-3.5 text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                    categoryId === cat.id
                      ? 'bg-[#FF6600] text-white'
                      : 'border border-[#E2E8F0] bg-white text-[#0A3761] hover:border-[#FF6600]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Type filter segmented control */}
            <div className="flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white p-1 self-start shrink-0 overflow-x-auto max-w-full">
              {(
                [
                  { id: 'all', label: 'Alles' },
                  { id: 'code', label: 'Codes' },
                  { id: 'deal', label: 'Deals' },
                  { id: 'exclusive', label: 'Exclusief' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`min-h-[36px] rounded-lg px-3 text-[12.5px] font-bold transition-colors whitespace-nowrap ${
                    typeFilter === tab.id
                      ? 'bg-[#0A3761] text-white'
                      : 'text-slate-600 hover:text-[#0A3761]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[13.5px] text-slate-600">
            <p className="tabular-nums">
              <strong className="text-[#0A3761]">{orderedDeals.length}</strong>{' '}
              {orderedDeals.length === 1 ? 'aanbieding gevonden' : 'aanbiedingen gevonden'}
            </p>
            {(categoryId !== 'ALL' || typeFilter !== 'all' || query.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setCategoryId('ALL');
                  setTypeFilter('all');
                  setQuery('');
                }}
                className="font-bold text-[#FF6600] hover:underline"
              >
                Filters wissen
              </button>
            )}
          </div>

          {orderedDeals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Flame className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-3 text-[15px] font-bold text-[#0A3761]">
                Geen aanbiedingen gevonden met deze filters
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategoryId('ALL');
                  setTypeFilter('all');
                  setQuery('');
                }}
                className="mt-4 min-h-[42px] rounded-xl bg-[#0A3761] px-5 text-[13.5px] font-bold text-white hover:bg-[#11497D]"
              >
                Toon alle aanbiedingen
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {orderedDeals.map((deal) => (
                <DealTicketRow
                  key={deal.id}
                  deal={deal}
                  onSelect={onSelectDeal}
                  onBrandClick={(slug) => onNavigate(`/kortingscode/${slug}`)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Bottom SEO editorial content */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-9">
          {seoPage?.content_mdx_or_html ? (
            <SafeRichText content={seoPage.content_mdx_or_html} />
          ) : (
            <div className="space-y-3 text-[14.5px] leading-relaxed text-slate-600 max-w-[75ch]">
              <h2 className="text-[22px] font-extrabold text-[#0A3761]">
                Seizoensacties en tijdelijke topdeals
              </h2>
              <p>
                Op Dealyx verzamelen wij het hele jaar door de scherpste tijdelijke deals voor
                huis, tuin en klussen. Gebruik de filters om direct de juiste categorie te vinden.
              </p>
            </div>
          )}
        </section>

        {/* FAQs with FAQPage JSON-LD */}
        <FaqAccordion
          title="Veelgestelde vragen over speciale aanbiedingen"
          subtitle="Antwoorden over seizoensacties, voorwaarden en het verzilveren van korting."
          items={OFFERS_FAQS}
          schemaId="dealyx-speciale-aanbiedingen-faq-jsonld"
        />
      </div>
    </div>
  );
}
