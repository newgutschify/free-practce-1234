import { useMemo, useState } from 'react';
import { ArrowLeft, Search, Store, Tag, X } from 'lucide-react';
import { getCategoryIconTheme } from './CategoryIcon';
import { DealTicketRow } from './DealTicketRow';
import { FaqAccordion, type FaqItem } from './FaqAccordion';
import { ShopLogoMark } from './ShopLogoMark';
import type { GutscheinBrand, GutscheinCategory, GutscheinDeal } from './types';

interface CategoryDetailPageProps {
  category: GutscheinCategory;
  deals: GutscheinDeal[];
  brands: GutscheinBrand[];
  otherCategories: GutscheinCategory[];
  onNavigate: (path: string) => void;
  onSelectDeal: (deal: GutscheinDeal) => void;
}

export function CategoryDetailPage({
  category,
  deals,
  brands,
  otherCategories,
  onNavigate,
  onSelectDeal,
}: CategoryDetailPageProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'code' | 'deal'>('all');

  const { Icon, bg, fg, border } = getCategoryIconTheme(category.slug);

  const participatingBrands = useMemo(() => {
    const slugSet = new Set(deals.map((d) => d.brand_slug));
    return brands.filter((b) => slugSet.has(b.slug));
  }, [deals, brands]);

  const filteredDeals = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deals.filter((d) => {
      if (typeFilter !== 'all' && d.deal_type !== typeFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.brand_name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.discount_badge.toLowerCase().includes(q)
      );
    });
  }, [deals, query, typeFilter]);

  const faqs: FaqItem[] = useMemo(
    () => [
      {
        question: `Hoe bespaar ik het meest op ${category.name}?`,
        answer: `Vergelijk de actuele kortingscodes en directe deals op deze ${category.name}-pagina. Controleer altijd of er een minimale bestelwaarde geldt en combineer waar mogelijk met gratis verzending.`,
      },
      {
        question: `Welke winkels bieden korting op ${category.name}?`,
        answer:
          participatingBrands.length > 0
            ? `Op dit moment vind je acties voor ${category.name} bij onder andere ${participatingBrands
                .slice(0, 5)
                .map((b) => b.name)
                .join(', ')}.`
            : `We voegen regelmatig nieuwe Nederlandse webshops toe met acties voor ${category.name}.`,
      },
      {
        question: `Zijn de ${category.name} kortingscodes gecontroleerd?`,
        answer:
          'Ja. Alle codes en deals met het label Geverifieerd worden door onze redactie gecontroleerd op geldigheid en voorwaarden.',
      },
    ],
    [category.name, participatingBrands],
  );

  return (
    <div className="bg-[#F8FAFC]">
      {/* Category hero */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8 sm:py-11">
          <nav aria-label="Breadcrumb" className="text-[12.5px] font-semibold text-slate-500 mb-5 flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => onNavigate('/kortingscode')}
              className="hover:text-[#FF6600]"
            >
              Home
            </button>
            <span className="mx-1 text-slate-300">/</span>
            <button
              type="button"
              onClick={() => onNavigate('/kortingscode/categorieen')}
              className="hover:text-[#FF6600]"
            >
              Categorieën
            </button>
            <span className="mx-1 text-slate-300">/</span>
            <span className="text-[#0A3761]">{category.name}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div
              className={`inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border ${bg} ${fg} ${border}`}
            >
              <Icon className="h-8 w-8" strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[26px] sm:text-[36px] font-extrabold tracking-tight text-[#0A3761] leading-[1.15]">
                {category.name} kortingscodes
              </h1>
              <p className="mt-1.5 text-[15px] text-slate-600 max-w-[68ch] leading-relaxed">
                {category.description ||
                  `Alle actuele kortingscodes en deals voor ${category.name} bij Nederlandse topwinkels.`}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] font-semibold text-slate-600 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="h-4 w-4 text-[#FF6600]" />
                  {deals.length} {deals.length === 1 ? 'actieve actie' : 'actieve acties'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Store className="h-4 w-4 text-[#047857]" />
                  {participatingBrands.length}{' '}
                  {participatingBrands.length === 1 ? 'winkel' : 'winkels'}
                </span>
              </div>
            </div>
          </div>

          {/* Participating brands strip */}
          {participatingBrands.length > 0 && (
            <div className="mt-7 pt-6 border-t border-slate-100">
              <div className="text-[12px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                Winkels met deals in {category.name}
              </div>
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {participatingBrands.map((brand) => (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => onNavigate(`/kortingscode/${brand.slug}`)}
                    className="shrink-0 rounded-xl transition-transform hover:-translate-y-0.5 focus-visible:outline-[#FF6600]"
                    title={`Bekijk alle ${brand.name} kortingscodes`}
                  >
                    <ShopLogoMark
                      name={brand.name}
                      slug={brand.slug}
                      logoUrl={brand.logo_url}
                      size="sm"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8 sm:py-10 space-y-10">
        {/* Search & filter controls */}
        <section aria-label={`Deals in ${category.name}`} className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex h-[46px] w-full md:max-w-[440px] items-center rounded-xl border border-[#E2E8F0] bg-white px-3 shadow-xs focus-within:border-[#0A3761]">
              <Search className="h-4.5 w-4.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Zoek binnen ${category.name}...`}
                aria-label={`Zoek deals binnen ${category.name}`}
                className="w-full bg-transparent px-2.5 text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none min-w-0"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label="Zoekopdracht wissen"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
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
                  onClick={() => setTypeFilter(tab.id)}
                  className={`min-h-[38px] rounded-lg px-3.5 text-[13px] font-bold transition-colors whitespace-nowrap ${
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

          {filteredDeals.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-[15px] font-bold text-[#0A3761]">
                Geen kortingscodes gevonden binnen {category.name}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setTypeFilter('all');
                }}
                className="mt-4 min-h-[42px] rounded-xl bg-[#0A3761] px-5 text-[13.5px] font-bold text-white hover:bg-[#11497D]"
              >
                Filters resetten
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {filteredDeals.map((deal) => (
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

        {/* Other categories quick links */}
        {otherCategories.length > 0 && (
          <section aria-label="Andere categorieën">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-[19px] font-extrabold text-[#0A3761]">
                Ontdek andere categorieën
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/kortingscode/categorieen')}
                className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#FF6600] hover:underline whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Alle categorieën
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {otherCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onNavigate(`/kortingscode/${cat.slug}`)}
                  className="min-h-[42px] rounded-xl border border-[#E2E8F0] bg-white px-4 text-[13.5px] font-bold text-[#0A3761] hover:border-[#FF6600] hover:text-[#FF6600] transition-colors"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Category FAQs with FAQPage JSON-LD */}
        <FaqAccordion
          title={`Veelgestelde vragen over ${category.name}`}
          subtitle="Praktische tips om direct te besparen bij jouw volgende aankoop."
          items={faqs}
          schemaId={`dealyx-cat-${category.slug}-faq-jsonld`}
        />
      </div>
    </div>
  );
}
