import { useMemo, useState } from 'react';
import { ArrowRight, FolderTree, Search, Store, Tag, X } from 'lucide-react';
import { SafeRichText } from '../SafeRichText';
import { FaqAccordion, type FaqItem } from './FaqAccordion';
import { ShopLogoMark } from './ShopLogoMark';
import type { GutscheinBrand, GutscheinCategory, GutscheinDeal, GutscheinPage } from './types';

interface BedrijvenPageProps {
  brands: GutscheinBrand[];
  categories: GutscheinCategory[];
  deals: GutscheinDeal[];
  seoPage?: GutscheinPage | null;
  onNavigate: (path: string) => void;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const BEDRIJVEN_FAQS: FaqItem[] = [
  {
    question: 'Hoe vind ik snel kortingscodes voor mijn favoriete winkel?',
    answer:
      'Gebruik de zoekbalk bovenaan deze pagina of filter alfabetisch met de A–Z knoppen. Klik vervolgens op het logo of de naam van de winkel om direct alle actieve kortingscodes en deals te bekijken.',
  },
  {
    question: 'Zijn alle winkels en kortingscodes op Dealyx gratis te gebruiken?',
    answer:
      'Ja. Alle winkels, kortingscodes en directe aanbiedingen op Dealyx.nl zijn 100% gratis en zonder verplicht account beschikbaar. Je klikt direct door naar de officiële webshop.',
  },
  {
    question: 'Hoe vaak worden winkelpagina’s en actieve codes bijgewerkt?',
    answer:
      'Ons team controleert en actualiseert dagelijks de actieve acties van aangesloten winkels. Verlopen codes worden automatisch opgeruimd zodat je niet voor verrassingen staat bij het afrekenen.',
  },
  {
    question: 'Mijn webshop staat er nog niet bij, kan ik die aanmelden?',
    answer:
      'Zeker. Neem contact op via onze contactpagina onderaan de website met de naam en URL van de webshop. Wij beoordelen graag nieuwe Nederlandse partners binnen Wonen & Tuin.',
  },
];

export function BedrijvenPage({
  brands,
  categories,
  deals,
  seoPage,
  onNavigate,
}: BedrijvenPageProps) {
  const [query, setQuery] = useState('');
  const [letter, setLetter] = useState<string>('ALL');

  const sortedBrands = useMemo(
    () => [...brands].sort((a, b) => a.name.localeCompare(b.name, 'nl')),
    [brands],
  );

  const availableLetters = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of sortedBrands) {
      const first = b.name.trim().charAt(0).toUpperCase();
      const key = /[A-Z]/.test(first) ? first : '#';
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [sortedBrands]);

  const filteredBrands = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedBrands.filter((b) => {
      if (letter !== 'ALL') {
        const first = b.name.trim().charAt(0).toUpperCase();
        const key = /[A-Z]/.test(first) ? first : '#';
        if (key !== letter) return false;
      }
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.slug.toLowerCase().includes(q)
      );
    });
  }, [sortedBrands, letter, query]);

  const hasNumeric = (availableLetters.get('#') ?? 0) > 0;

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero section with live stats + search */}
      <section className="relative overflow-hidden bg-[#0A3761] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, rgba(255,102,0,0.45) 0%, transparent 45%), radial-gradient(circle at 12% 88%, rgba(16,185,129,0.35) 0%, transparent 42%)',
          }}
        />
        <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 py-10 sm:py-14">
          <div className="max-w-[760px]">
            <nav aria-label="Breadcrumb" className="text-[12.5px] font-semibold text-white/70 mb-3">
              <button
                type="button"
                onClick={() => onNavigate('/kortingscode')}
                className="hover:text-white transition-colors"
              >
                Home
              </button>
              <span className="mx-2 text-white/40">/</span>
              <span className="text-white">Bedrijven</span>
            </nav>

            <h1 className="text-[28px] sm:text-[40px] font-extrabold tracking-tight leading-[1.12] [text-wrap:balance]">
              Alle bedrijven &amp; winkels A–Z
            </h1>
            <p className="mt-3 text-[15px] sm:text-[16.5px] text-white/80 leading-relaxed max-w-[62ch]">
              Ontdek gecontroleerde kortingscodes en seizoensdeals bij vertrouwde Nederlandse
              winkels. Filter op letter of zoek direct naar jouw favoriete merk.
            </p>

            {/* Instant store search */}
            <div className="mt-6 flex h-[50px] max-w-[560px] items-center rounded-xl bg-white px-3 shadow-lg focus-within:ring-2 focus-within:ring-[#FF6600]">
              <Search className="h-5 w-5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value.trim() && letter !== 'ALL') setLetter('ALL');
                }}
                placeholder="Zoek winkel of merk (bijv. Praxis, Bol.com, IKEA)..."
                aria-label="Zoek een bedrijf of winkel"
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
          </div>

          {/* Live stats row */}
          <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-5 max-w-[640px]">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3.5 sm:px-5 sm:py-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-white/75 text-[11.5px] sm:text-[12.5px] font-semibold">
                <Store className="h-4 w-4 text-[#FF6600] shrink-0" />
                <span>Winkels</span>
              </div>
              <div className="mt-1 text-[24px] sm:text-[32px] font-extrabold leading-none tabular-nums">
                {brands.length}
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3.5 sm:px-5 sm:py-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-white/75 text-[11.5px] sm:text-[12.5px] font-semibold">
                <Tag className="h-4 w-4 text-[#10B981] shrink-0" />
                <span>Actieve deals</span>
              </div>
              <div className="mt-1 text-[24px] sm:text-[32px] font-extrabold leading-none tabular-nums">
                {deals.length}
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3.5 sm:px-5 sm:py-4 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-white/75 text-[11.5px] sm:text-[12.5px] font-semibold">
                <FolderTree className="h-4 w-4 text-[#FACC15] shrink-0" />
                <span>Categorieën</span>
              </div>
              <div className="mt-1 text-[24px] sm:text-[32px] font-extrabold leading-none tabular-nums">
                {categories.length}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main directory */}
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-8 sm:py-10 space-y-10">
        {/* A–Z Filter Bar */}
        <section aria-label="Alfabetisch filter">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3 sm:p-4 shadow-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              <button
                type="button"
                onClick={() => setLetter('ALL')}
                className={`min-h-[40px] px-3.5 rounded-lg text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                  letter === 'ALL'
                    ? 'bg-[#0A3761] text-white'
                    : 'bg-[#F8FAFC] text-[#0A3761] hover:bg-[#FFF4EC] hover:text-[#FF6600]'
                }`}
              >
                Alle ({sortedBrands.length})
              </button>
              {ALPHABET.map((l) => {
                const count = availableLetters.get(l) ?? 0;
                const active = letter === l;
                return (
                  <button
                    key={l}
                    type="button"
                    disabled={count === 0}
                    onClick={() => setLetter(l)}
                    className={`min-h-[40px] min-w-[38px] px-2 rounded-lg text-[13px] font-bold transition-colors shrink-0 ${
                      active
                        ? 'bg-[#FF6600] text-white shadow-xs'
                        : count === 0
                          ? 'text-slate-300 cursor-not-allowed'
                          : 'bg-[#F8FAFC] text-[#0A3761] hover:bg-[#FFF4EC] hover:text-[#FF6600]'
                    }`}
                    aria-label={count > 0 ? `Letter ${l}, ${count} winkels` : `Geen winkels met ${l}`}
                  >
                    {l}
                  </button>
                );
              })}
              {hasNumeric && (
                <button
                  type="button"
                  onClick={() => setLetter('#')}
                  className={`min-h-[40px] min-w-[38px] px-2 rounded-lg text-[13px] font-bold transition-colors shrink-0 ${
                    letter === '#'
                      ? 'bg-[#FF6600] text-white'
                      : 'bg-[#F8FAFC] text-[#0A3761] hover:bg-[#FFF4EC] hover:text-[#FF6600]'
                  }`}
                >
                  #
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4 text-[13.5px] text-slate-600">
            <p className="tabular-nums">
              <strong className="text-[#0A3761]">{filteredBrands.length}</strong>{' '}
              {filteredBrands.length === 1 ? 'winkel gevonden' : 'winkels gevonden'}
              {letter !== 'ALL' ? ` met letter ${letter}` : ''}
              {query.trim() ? ` voor “${query.trim()}”` : ''}
            </p>
            {(letter !== 'ALL' || query.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setLetter('ALL');
                  setQuery('');
                }}
                className="font-bold text-[#FF6600] hover:underline whitespace-nowrap"
              >
                Filters wissen
              </button>
            )}
          </div>

          {/* Store cards grid */}
          {filteredBrands.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Store className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-3 text-[15px] font-bold text-[#0A3761]">Geen winkels gevonden</p>
              <p className="mt-1 text-[13.5px] text-slate-500">
                Probeer een andere letter of zoekterm.
              </p>
              <button
                type="button"
                onClick={() => {
                  setLetter('ALL');
                  setQuery('');
                }}
                className="mt-4 min-h-[42px] rounded-xl bg-[#0A3761] px-5 text-[13.5px] font-bold text-white hover:bg-[#11497D]"
              >
                Toon alle winkels
              </button>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredBrands.map((brand) => {
                const count =
                  brand.active_deal_count ??
                  deals.filter((d) => d.brand_id === brand.id).length;
                return (
                  <button
                    key={brand.id}
                    type="button"
                    onClick={() => onNavigate(`/kortingscode/${brand.slug}`)}
                    className="group flex flex-col justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#FF6600] hover:shadow-md min-h-[120px]"
                  >
                    <div className="flex items-start justify-between gap-3 w-full">
                      <ShopLogoMark
                        name={brand.name}
                        slug={brand.slug}
                        logoUrl={brand.logo_url}
                        size="md"
                      />
                      <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF6600] shrink-0 mt-1" />
                    </div>
                    <div className="flex items-end justify-between gap-2 w-full">
                      <div className="min-w-0">
                        <div className="text-[16px] font-extrabold text-[#0A3761] truncate group-hover:text-[#FF6600] transition-colors">
                          {brand.name}
                        </div>
                        <div className="mt-0.5 text-[12.5px] font-semibold text-[#047857] tabular-nums">
                          {count} {count === 1 ? 'actieve actie' : 'actieve acties'}
                        </div>
                      </div>
                      {brand.is_featured && (
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                          Populair
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom SEO editorial content (editable from Admin -> Statische pagina's) */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-9">
          {seoPage?.content_mdx_or_html ? (
            <SafeRichText content={seoPage.content_mdx_or_html} />
          ) : (
            <div className="space-y-3 text-[14.5px] leading-relaxed text-slate-600 max-w-[75ch]">
              <h2 className="text-[22px] font-extrabold text-[#0A3761]">
                Besparen bij betrouwbare Nederlandse webshops
              </h2>
              <p>
                Op Dealyx bundelen wij actuele kortingscodes en directe aanbiedingen van bekende
                Nederlandse woon-, tuin- en kluswinkels. Gebruik het alfabetische A–Z overzicht of
                de zoekbalk om snel jouw favoriete winkel te openen.
              </p>
            </div>
          )}
        </section>

        {/* FAQ Section with FAQPage JSON-LD */}
        <FaqAccordion
          title="Veelgestelde vragen over winkels & bedrijven"
          subtitle="Alles wat je moet weten over het vinden en gebruiken van winkelkortingen op Dealyx."
          items={BEDRIJVEN_FAQS}
          schemaId="dealyx-bedrijven-faq-jsonld"
        />
      </div>
    </div>
  );
}
