import { useMemo, useState } from 'react';
import { ArrowRight, FolderTree, Search, Store, Tag, X } from 'lucide-react';
import { SafeRichText } from '../SafeRichText';
import { getCategoryIconTheme } from './CategoryIcon';
import { FaqAccordion, type FaqItem } from './FaqAccordion';
import type { GutscheinCategory, GutscheinDeal, GutscheinPage } from './types';

interface CategorieenPageProps {
  categories: GutscheinCategory[];
  deals: GutscheinDeal[];
  seoPage?: GutscheinPage | null;
  onNavigate: (path: string) => void;
}

const CATEGORIEEN_FAQS: FaqItem[] = [
  {
    question: 'Hoe werken de aparte categoriepagina’s op Dealyx?',
    answer:
      'Elke categorie heeft een eigen overzichtspagina met alleen de kortingscodes en deals die bij dat onderwerp horen. Je ziet direct welke winkels deelnemen en kunt binnen de categorie verder zoeken of filteren.',
  },
  {
    question: 'Kan ik binnen een categorie meerdere winkels vergelijken?',
    answer:
      'Ja. Op elke categoriepagina staan de aanbiedingen van alle aangesloten webshops overzichtelijk onder elkaar, zodat je direct het beste voordeel kiest.',
  },
  {
    question: 'Worden er regelmatig nieuwe categorieën en deals toegevoegd?',
    answer:
      'Zeker. Zodra er nieuwe acties of seizoensgroepen beschikbaar zijn, voegen wij deze toe via ons redactiesysteem en verschijnen ze automatisch op deze pagina.',
  },
  {
    question: 'Waarom staat bij sommige categorieën zowel code als directe deal?',
    answer:
      'Sommige webshops geven korting met een vouchercode bij het afrekenen, terwijl andere winkels een directe prijsverlaging tonen. Op Dealyx vind je beide vormen duidelijk gelabeld terug.',
  },
];

export function CategorieenPage({
  categories,
  deals,
  seoPage,
  onNavigate,
}: CategorieenPageProps) {
  const [query, setQuery] = useState('');

  const enrichedCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...categories]
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, 'nl'))
      .map((cat) => {
        const catDeals = deals.filter((d) => d.category_ids.includes(cat.id));
        const brandNames = Array.from(new Set(catDeals.map((d) => d.brand_name)));
        return {
          ...cat,
          dealCount: catDeals.length,
          brandNames,
        };
      })
      .filter((cat) => {
        if (!q) return true;
        return (
          cat.name.toLowerCase().includes(q) ||
          cat.description.toLowerCase().includes(q) ||
          cat.brandNames.some((n) => n.toLowerCase().includes(q))
        );
      });
  }, [categories, deals, query]);

  const totalBrandsWithDeals = useMemo(
    () => new Set(deals.map((d) => d.brand_slug)).size,
    [deals],
  );

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0A3761] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 25%, rgba(16,185,129,0.45) 0%, transparent 45%), radial-gradient(circle at 18% 85%, rgba(255,102,0,0.38) 0%, transparent 42%)',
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
            <span className="text-white">Categorieën</span>
          </nav>

          <h1 className="text-[28px] sm:text-[40px] font-extrabold tracking-tight leading-[1.12] max-w-[760px] [text-wrap:balance]">
            Alle categorieën met kortingscodes
          </h1>
          <p className="mt-3 text-[15px] sm:text-[16.5px] text-white/80 leading-relaxed max-w-[62ch]">
            Kies een categorie en bekijk een eigen overzichtspagina vol gecontroleerde deals,
            actuele kortingscodes en deelnemende winkels.
          </p>

          {/* Search categories */}
          <div className="mt-6 flex h-[50px] max-w-[560px] items-center rounded-xl bg-white px-3 shadow-lg focus-within:ring-2 focus-within:ring-[#FF6600]">
            <Search className="h-5 w-5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Zoek categorie of winkel (bijv. Tuin, Verlichting, Praxis)..."
              aria-label="Zoek een categorie"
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

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] font-semibold text-white/85">
            <span className="inline-flex items-center gap-2 tabular-nums">
              <FolderTree className="h-4 w-4 text-[#10B981]" />
              {categories.length} categorieën
            </span>
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Tag className="h-4 w-4 text-[#FF6600]" />
              {deals.length} actieve deals
            </span>
            <span className="inline-flex items-center gap-2 tabular-nums">
              <Store className="h-4 w-4 text-[#FACC15]" />
              {totalBrandsWithDeals} actieve winkels
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8 sm:py-10 space-y-10">
        <section aria-label="Overzicht van categorieën">
          {enrichedCategories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <FolderTree className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-3 text-[15px] font-bold text-[#0A3761]">
                Geen categorieën gevonden
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-4 min-h-[42px] rounded-xl bg-[#0A3761] px-5 text-[13.5px] font-bold text-white hover:bg-[#11497D]"
              >
                Toon alle categorieën
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {enrichedCategories.map((cat) => {
                const { Icon, bg, fg, border } = getCategoryIconTheme(cat.slug);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onNavigate(`/kortingscode/${cat.slug}`)}
                    className="group flex flex-col justify-between gap-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 text-left transition-all hover:-translate-y-0.5 hover:border-[#FF6600] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border ${bg} ${fg} ${border}`}
                        >
                          <Icon className="h-6 w-6" strokeWidth={2} />
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF6600] mt-1" />
                      </div>
                      <h2 className="mt-4 text-[17.5px] font-extrabold text-[#0A3761] leading-snug group-hover:text-[#FF6600] transition-colors">
                        {cat.name}
                      </h2>
                      <p className="mt-1.5 text-[13.5px] text-slate-600 line-clamp-2 leading-relaxed">
                        {cat.description || 'Ontdek actuele kortingscodes en deals in deze categorie.'}
                      </p>
                    </div>

                    <div className="border-t border-slate-100 pt-3.5 w-full">
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="font-bold text-[#047857] tabular-nums">
                          {cat.dealCount} {cat.dealCount === 1 ? 'actieve deal' : 'actieve deals'}
                        </span>
                        <span className="font-semibold text-slate-500 group-hover:text-[#FF6600]">
                          Bekijk deals
                        </span>
                      </div>
                      {cat.brandNames.length > 0 && (
                        <p className="mt-1.5 text-[12px] text-slate-400 truncate">
                          o.a. {cat.brandNames.slice(0, 3).join(' · ')}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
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
                Kortingscodes overzichtelijk per categorie
              </h2>
              <p>
                Door te bladeren per categorie vergelijk je eenvoudig meerdere aanbiedingen van
                verschillende Nederlandse winkels op één pagina.
              </p>
            </div>
          )}
        </section>

        {/* FAQs with FAQPage JSON-LD */}
        <FaqAccordion
          title="Veelgestelde vragen over categorieën"
          subtitle="Zo haal je het maximale voordeel uit onze categoriepagina’s."
          items={CATEGORIEEN_FAQS}
          schemaId="dealyx-categorieen-faq-jsonld"
        />
      </div>
    </div>
  );
}
