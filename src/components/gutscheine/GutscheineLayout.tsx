import { FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Menu, Search, Store, Tag, X } from 'lucide-react';
import type { GutscheinBrand, GutscheinCategory, GutscheinDeal, GutscheinPage } from './types';

interface GutscheineLayoutProps {
  children: ReactNode;
  brands: GutscheinBrand[];
  categories: GutscheinCategory[];
  deals: GutscheinDeal[];
  pages: GutscheinPage[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onQuickSearch: (value: string) => void;
  onNavigate: (path: string) => void;
  onSelectDeal: (deal: GutscheinDeal) => void;
}

const QUICK_SEARCH_CHIPS = [
  { label: 'Praxis', query: 'Praxis' },
  { label: 'bol.com', query: 'bol.com' },
  { label: 'Robotmaaier', query: 'robotmaaier' },
  { label: 'Loungeset', query: 'loungeset' },
];

export { DealyxLogo } from '../DealyxLogo';
import { DealyxLogo } from '../DealyxLogo';

export function GutscheineLayout({
  children,
  brands,
  categories,
  deals,
  pages,
  searchQuery,
  onSearchChange,
  onQuickSearch,
  onNavigate,
  onSelectDeal,
}: GutscheineLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);

  const searchWrapRef = useRef<HTMLDivElement>(null);
  const catMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSuggestOpen(false);
      }
      if (catMenuRef.current && !catMenuRef.current.contains(e.target as Node)) {
        setCatMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        brands: brands.slice(0, 4),
        deals: deals.slice(0, 3),
      };
    }
    return {
      brands: brands
        .filter((b) => b.name.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q))
        .slice(0, 5),
      deals: deals
        .filter(
          (d) =>
            d.title.toLowerCase().includes(q) ||
            d.brand_name.toLowerCase().includes(q) ||
            d.discount_badge.toLowerCase().includes(q) ||
            d.description.toLowerCase().includes(q),
        )
        .slice(0, 4),
    };
  }, [brands, deals, searchQuery]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSuggestOpen(false);
    setMobileOpen(false);
    onNavigate('/kortingscode/deals');
  };

  const go = (path: string) => {
    setMobileOpen(false);
    setCatMenuOpen(false);
    setSuggestOpen(false);
    onNavigate(path);
  };

  const legalLinks = [
    { slug: 'over-ons', fallbackTitle: 'Over Dealyx' },
    { slug: 'privacybeleid', fallbackTitle: 'Privacybeleid' },
    { slug: 'cookieverklaring', fallbackTitle: 'Cookieverklaring' },
    { slug: 'affiliate-verklaring', fallbackTitle: 'Affiliate-verklaring' },
    { slug: 'contact', fallbackTitle: 'Contact' },
  ];

  const popularBrands = brands.slice(0, 6);
  const footerCategories = categories.slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] overflow-x-clip">
      {/* 01 HEADER & SEARCH BAR — Deep Navy #0A3761 */}
      <header className="sticky top-0 z-40 w-full bg-[#0A3761] text-white border-b border-white/10">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          {/* Primary row: Brand | Search + Quick chips | Coupon-only nav */}
          <div className="flex items-center justify-between gap-4 lg:gap-8 min-h-[72px] py-2.5">
            <button
              type="button"
              onClick={() => go('/kortingscode')}
              className="focus-visible:outline-[#FF6600] rounded-lg py-1 shrink-0"
              aria-label="Dealyx home"
            >
              <DealyxLogo dark />
            </button>

            {/* Wide Dutch Search Bar */}
            <div ref={searchWrapRef} className="relative hidden md:block flex-1 max-w-[540px]">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center h-[44px] w-full rounded-xl bg-white px-2 shadow-sm focus-within:ring-2 focus-within:ring-[#FF6600]"
                role="search"
              >
                <Search className="ml-2 h-4.5 w-4.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSuggestOpen(true)}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setSuggestOpen(true);
                  }}
                  placeholder="Waar ben je naar op zoek vandaag?"
                  className="w-full bg-transparent px-2.5 text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none min-w-0"
                  aria-label="Zoek winkels, merken of deals"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="p-1 text-slate-400 hover:text-slate-700"
                    aria-label="Zoekopdracht wissen"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-[#FF6600] px-4 py-1.5 text-[13px] font-bold text-white hover:bg-[#E55B00] transition-colors whitespace-nowrap"
                >
                  Zoeken
                </button>
              </form>

              {suggestOpen && (suggestions.brands.length > 0 || suggestions.deals.length > 0) && (
                <div className="absolute left-0 right-0 top-full mt-2 rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-[#0F172A] shadow-2xl z-50">
                  {suggestions.brands.length > 0 && (
                    <div>
                      <div className="px-2.5 py-1 text-[11px] font-bold text-slate-400">
                        Winkels &amp; merken
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                        {suggestions.brands.map((brand) => (
                          <button
                            key={brand.id}
                            type="button"
                            onClick={() => go(`/kortingscode/${brand.slug}`)}
                            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13.5px] hover:bg-[#F8FAFC]"
                          >
                            <span className="inline-flex items-center gap-2 font-semibold text-[#0A3761] truncate">
                              <Store className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">{brand.name}</span>
                            </span>
                            <span className="text-[12px] font-semibold text-[#047857] tabular-nums shrink-0 ml-2">
                              {brand.active_deal_count ?? 0} deals
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {suggestions.deals.length > 0 && (
                    <div className={suggestions.brands.length > 0 ? 'mt-2 border-t border-slate-100 pt-2' : ''}>
                      <div className="px-2.5 py-1 text-[11px] font-bold text-slate-400">
                        Actuele kortingscodes
                      </div>
                      {suggestions.deals.map((deal) => (
                        <button
                          key={deal.id}
                          type="button"
                          onClick={() => {
                            setSuggestOpen(false);
                            onSelectDeal(deal);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[#FFF4EC]"
                        >
                          <Tag className="h-3.5 w-3.5 text-[#FF6600] shrink-0" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-bold text-[#0A3761]">
                              {deal.brand_name} · {deal.discount_badge}
                            </span>
                            <span className="block truncate text-[12px] text-slate-500">
                              {deal.title}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Single-line Dutch navigation for Dealyx */}
            <nav
              className="hidden lg:flex items-center gap-5 text-[13.5px] font-semibold text-white/90 shrink-0"
              aria-label="Hoofdnavigatie"
            >
              <div ref={catMenuRef} className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => go('/kortingscode/categorieen')}
                  className="hover:text-[#FF6600] transition-colors whitespace-nowrap shrink-0"
                >
                  Categorieën
                </button>
                <button
                  type="button"
                  onClick={() => setCatMenuOpen((v) => !v)}
                  className="ml-0.5 inline-flex h-7 w-6 items-center justify-center rounded text-white/80 hover:text-[#FF6600] transition-colors shrink-0"
                  aria-expanded={catMenuOpen}
                  aria-label="Toon categorieën menu"
                >
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      catMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {catMenuOpen && (
                  <div className="absolute right-0 top-full mt-2.5 w-[264px] rounded-xl border border-[#E2E8F0] bg-white p-1.5 text-[#0F172A] shadow-2xl z-50">
                    <button
                      type="button"
                      onClick={() => go('/kortingscode/categorieen')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] font-extrabold text-[#FF6600] hover:bg-[#FFF4EC] border-b border-slate-100 mb-1 pb-2"
                    >
                      <span>Alle categorieën bekijken</span>
                      <span className="text-[11.5px] tabular-nums">{categories.length}</span>
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => go(`/kortingscode/${cat.slug}`)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13.5px] font-semibold text-[#0A3761] hover:bg-[#FFF4EC] hover:text-[#FF6600]"
                      >
                        <span className="truncate">{cat.name}</span>
                        <span className="text-[12px] text-slate-400 tabular-nums ml-2 shrink-0">
                          {cat.active_deal_count ?? 0}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => go('/kortingscode/speciale-aanbiedingen')}
                className="hover:text-[#FF6600] transition-colors whitespace-nowrap shrink-0"
              >
                Speciale aanbiedingen
              </button>
              <button
                type="button"
                onClick={() => go('/kortingscode/bedrijven')}
                className="hover:text-[#FF6600] transition-colors whitespace-nowrap shrink-0"
              >
                Bedrijven
              </button>
              <button
                type="button"
                onClick={() => go('/kortingscode/bespaartips')}
                className="hover:text-[#FF6600] transition-colors whitespace-nowrap shrink-0"
              >
                Bespaartips
              </button>
            </nav>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 shrink-0"
              aria-label="Menu openen"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#072B4D] px-4 py-4 space-y-4">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center h-11 rounded-xl bg-white px-2.5"
              role="search"
            >
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Waar ben je naar op zoek vandaag?"
                className="w-full bg-transparent px-2.5 text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#FF6600] px-3.5 py-1.5 text-[12.5px] font-bold text-white shrink-0"
              >
                Zoek
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {QUICK_SEARCH_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onQuickSearch(chip.query);
                  }}
                  className="rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-[12px] font-semibold text-white"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-1 text-[14.5px] font-semibold text-white">
              <button
                type="button"
                onClick={() => go('/kortingscode/categorieen')}
                className="min-h-[44px] rounded-lg px-3 text-left hover:bg-white/10"
              >
                Categorieën
              </button>
              <button
                type="button"
                onClick={() => go('/kortingscode/speciale-aanbiedingen')}
                className="min-h-[44px] rounded-lg px-3 text-left hover:bg-white/10"
              >
                Speciale aanbiedingen
              </button>
              <button
                type="button"
                onClick={() => go('/kortingscode/bedrijven')}
                className="min-h-[44px] rounded-lg px-3 text-left hover:bg-white/10"
              >
                Bedrijven A–Z
              </button>
              <button
                type="button"
                onClick={() => go('/kortingscode/bespaartips')}
                className="min-h-[44px] rounded-lg px-3 text-left hover:bg-white/10"
              >
                Bespaartips
              </button>
            </div>

            <div className="border-t border-white/10 pt-3">
              <div className="flex items-center justify-between px-3 mb-2">
                <span className="text-[11.5px] font-bold uppercase tracking-wider text-white/60">
                  Populaire categorieën
                </span>
                <button
                  type="button"
                  onClick={() => go('/kortingscode/categorieen')}
                  className="text-[12px] font-bold text-[#FDBA74] hover:underline"
                >
                  Alles ({categories.length})
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => go(`/kortingscode/${cat.slug}`)}
                    className="min-h-[40px] rounded-lg px-3 py-1.5 text-left text-[13px] text-white/85 hover:bg-white/10 hover:text-white truncate"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* STANDALONE PROFESSIONAL DEALYX FOOTER — Deep Navy #0A3761 */}
      <footer className="bg-[#0A3761] text-slate-200 border-t-[3px] border-[#FF6600]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 pt-10 sm:pt-14 pb-8 sm:pb-9">
          <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-6 gap-y-8 lg:gap-10 pb-10 sm:pb-12 border-b border-white/15">
            {/* Brand column: Logo + Description + Social Icons */}
            <div className="col-span-2 lg:col-span-4 space-y-4">
              <button
                type="button"
                onClick={() => go('/kortingscode')}
                className="inline-flex rounded-lg focus-visible:outline-[#FF6600]"
                aria-label="Dealyx home"
              >
                <DealyxLogo dark />
              </button>
              <p className="max-w-[36ch] text-[14px] leading-relaxed text-slate-300">
                Dealyx is hét onafhankelijke Nederlandse kortingsplatform voor Wonen &amp; Tuin.
                Dagelijks gecontroleerde kortingscodes, vouchercodes en actuele seizoensdeals bij
                vertrouwde webshops.
              </p>

              <div className="pt-1">
                <p className="text-[12px] font-bold uppercase tracking-wider text-white/60 mb-3">
                  Volg Dealyx
                </p>
                <div className="flex items-center gap-2.5">
                  <a
                    href="https://www.instagram.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Dealyx op Instagram"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/85 transition-colors hover:border-[#FF6600] hover:bg-[#FF6600] hover:text-white"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="2" width="20" height="20" rx="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </a>
                  <a
                    href="https://www.facebook.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Dealyx op Facebook"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/85 transition-colors hover:border-[#FF6600] hover:bg-[#FF6600] hover:text-white"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                    </svg>
                  </a>
                  <a
                    href="https://nl.pinterest.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Dealyx op Pinterest"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/85 transition-colors hover:border-[#FF6600] hover:bg-[#FF6600] hover:text-white"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 2C6.48 2 2 6.48 2 12c0 4.24 2.65 7.86 6.39 9.29-.09-.78-.17-1.98.04-2.83.18-.77 1.18-5.01 1.18-5.01s-.3-.6-.3-1.49c0-1.4.81-2.44 1.82-2.44.86 0 1.27.64 1.27 1.41 0 .86-.55 2.15-.83 3.34-.24 1 .5 1.81 1.48 1.81 1.78 0 3.14-1.87 3.14-4.58 0-2.39-1.72-4.07-4.18-4.07-2.85 0-4.52 2.14-4.52 4.35 0 .86.33 1.78.75 2.28.08.1.09.19.07.29-.08.31-.25 1-.28 1.14-.04.18-.15.22-.34.13-1.25-.58-2.03-2.41-2.03-3.88 0-3.16 2.3-6.06 6.62-6.06 3.47 0 6.17 2.48 6.17 5.79 0 3.45-2.18 6.23-5.2 6.23-1.02 0-1.97-.53-2.3-1.15l-.63 2.38c-.23.87-.84 1.97-1.25 2.64.94.29 1.94.45 2.98.45 5.52 0 10-4.48 10-10S17.52 2 12 2z" />
                    </svg>
                  </a>
                  <a
                    href="https://x.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Dealyx op X"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/85 transition-colors hover:border-[#FF6600] hover:bg-[#FF6600] hover:text-white"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.youtube.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Dealyx op YouTube"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white/85 transition-colors hover:border-[#FF6600] hover:bg-[#FF6600] hover:text-white"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                      <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor" stroke="none" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>

            {/* Links: Kortingscodes */}
            <div className="col-span-1 lg:col-span-2">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-white mb-4">
                Kortingscodes
              </h3>
              <ul className="space-y-2.5 text-[13.5px] text-slate-300">
                <li>
                  <button
                    type="button"
                    onClick={() => go('/kortingscode')}
                    className="hover:text-[#FF6600] transition-colors text-left"
                  >
                    Home &amp; topdeals
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/kortingscode/speciale-aanbiedingen')}
                    className="hover:text-[#FF6600] transition-colors text-left"
                  >
                    Speciale aanbiedingen
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/kortingscode/deals')}
                    className="hover:text-[#FF6600] transition-colors text-left"
                  >
                    Alle kortingscodes
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/kortingscode/bedrijven')}
                    className="hover:text-[#FF6600] transition-colors text-left"
                  >
                    Bedrijven A–Z
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/kortingscode/categorieen')}
                    className="hover:text-[#FF6600] transition-colors text-left"
                  >
                    Alle categorieën
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/kortingscode/bespaartips')}
                    className="hover:text-[#FF6600] transition-colors text-left"
                  >
                    Bespaartips &amp; Blog
                  </button>
                </li>
              </ul>
            </div>

            {/* Links: Categorieën */}
            <div className="lg:col-span-2">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-white mb-4">
                Categorieën
              </h3>
              <ul className="space-y-2.5 text-[13.5px] text-slate-300">
                {footerCategories.map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => go(`/kortingscode/${cat.slug}`)}
                      className="hover:text-[#FF6600] transition-colors text-left truncate max-w-full"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Links: Populaire winkels */}
            <div className="lg:col-span-2">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-white mb-4">
                Populaire winkels
              </h3>
              <ul className="space-y-2.5 text-[13.5px] text-slate-300">
                {popularBrands.map((brand) => (
                  <li key={brand.id}>
                    <button
                      type="button"
                      onClick={() => go(`/kortingscode/${brand.slug}`)}
                      className="hover:text-[#FF6600] transition-colors text-left truncate max-w-full"
                    >
                      {brand.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Links: Informatie & Juridisch */}
            <div className="lg:col-span-2">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-white mb-4">
                Juridisch
              </h3>
              <ul className="space-y-2.5 text-[13.5px] text-slate-300">
                {legalLinks.map((item) => {
                  const found = pages.find((p) => p.slug === item.slug);
                  return (
                    <li key={item.slug}>
                      <button
                        type="button"
                        onClick={() => go(`/kortingscode/${item.slug}`)}
                        className="hover:text-[#FF6600] transition-colors text-left"
                      >
                        {found?.title || item.fallbackTitle}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-[12.5px] text-slate-300/80">
            <span className="text-center md:text-left">
              © 2026 <strong className="text-white font-semibold">Dealyx</strong> · Onafhankelijk
              Nederlands kortingsplatform voor Wonen &amp; Tuin
            </span>
            <span className="text-center md:text-right">
              * Via partnerlinks kunnen wij een vergoeding ontvangen zonder extra kosten voor jou.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
