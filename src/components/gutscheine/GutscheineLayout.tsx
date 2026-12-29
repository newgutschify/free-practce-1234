import { FormEvent, type ReactNode, useState } from 'react';
import { Check, Menu, Search, Tag, X } from 'lucide-react';
import type { GutscheinCategory, GutscheinPage } from './types';

interface GutscheineLayoutProps {
  children: ReactNode;
  categories: GutscheinCategory[];
  pages: GutscheinPage[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNavigate: (path: string) => void;
}

function GutscheinLogo() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF6600] text-white shadow-sm">
        <Tag className="h-4.5 w-4.5" strokeWidth={2.5} />
      </span>
      <span className="text-[16px] font-extrabold tracking-tight text-white">
        Gutschein<span className="text-[#10B981]">Portal</span>
      </span>
    </span>
  );
}

export function GutscheineLayout({
  children,
  categories,
  pages,
  searchQuery,
  onSearchChange,
  onNavigate,
}: GutscheineLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    onNavigate('/gutscheine');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Completely independent header — ZERO links to Price Comparison */}
      <header className="sticky top-0 z-40 w-full shadow-sm">
        <div className="bg-[#072746] text-slate-200 border-b border-white/10">
          <div className="mx-auto flex max-w-[1320px] items-center justify-center px-4 sm:px-6 h-8 text-[12px] font-medium">
            <div className="flex items-center gap-4 sm:gap-6 whitespace-nowrap overflow-x-auto">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2.5} />
                <span>Täglich geprüfte Gutscheincodes</span>
              </span>
              <span className="hidden sm:inline text-white/25">·</span>
              <span className="hidden sm:inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2.5} />
                <span>100% kostenlos &amp; sofort einlösbar</span>
              </span>
            </div>
          </div>
        </div>

        <div className="bg-[#0A3761]">
          <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 h-[70px]">
            <button
              type="button"
              onClick={() => onNavigate('/gutscheine')}
              className="text-left focus-visible:outline-white rounded-md py-1"
              aria-label="GutscheinPortal Startseite"
            >
              <GutscheinLogo />
            </button>

            <form
              onSubmit={handleSearch}
              className="hidden md:flex flex-1 max-w-[460px] items-center rounded-lg bg-white p-1 shadow-sm"
              role="search"
            >
              <Search className="ml-3 h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Shop oder Gutschein suchen (z.B. Bol.com, Praxis...)"
                className="w-full bg-transparent px-3 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="mr-1 rounded p-1 text-slate-400 hover:bg-slate-100"
                  aria-label="Suche leeren"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="submit"
                className="shrink-0 rounded-md bg-[#FF6600] px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-[#E55B00]"
              >
                Finden
              </button>
            </form>

            <nav className="hidden lg:flex items-center gap-5 text-[13.5px] font-semibold text-white/90 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('/gutscheine')}
                className="hover:text-white transition-colors"
              >
                Top Deals
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/gutscheine/brands')}
                className="hover:text-white transition-colors"
              >
                Alle Shops (A–Z)
              </button>
              {categories.slice(0, 2).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onNavigate(`/gutscheine/category/${cat.slug}`)}
                  className="hover:text-white transition-colors whitespace-nowrap"
                >
                  {cat.name}
                </button>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
              aria-label="Menü öffnen"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {mobileOpen && (
            <div className="lg:hidden border-t border-white/10 bg-[#072746] px-4 py-3 text-white space-y-1 text-[14px]">
              <button
                type="button"
                onClick={() => { setMobileOpen(false); onNavigate('/gutscheine'); }}
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-white/10"
              >
                Top Deals
              </button>
              <button
                type="button"
                onClick={() => { setMobileOpen(false); onNavigate('/gutscheine/brands'); }}
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-white/10"
              >
                Alle Shops (A–Z)
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate(`/gutscheine/category/${cat.slug}`);
                  }}
                  className="block w-full rounded-lg px-3 py-2 text-left hover:bg-white/10"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* Completely independent footer — ZERO links to Price Comparison */}
      <footer className="bg-[#0A3761] text-slate-200 border-t border-white/10 mt-12">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            <div className="md:col-span-5">
              <GutscheinLogo />
              <p className="mt-3 max-w-[42ch] text-[13.5px] leading-relaxed text-slate-300">
                Dein unabhängiges Gutschein-Portal für geprüfte Rabattcodes, exklusive Vouchers
                und sofort einlösbare Online-Deals.
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-[12.5px] font-bold uppercase tracking-wider text-white mb-3">
                Kategorien
              </h3>
              <ul className="space-y-2 text-[13.5px] text-slate-300">
                {categories.slice(0, 5).map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/gutscheine/category/${cat.slug}`)}
                      className="hover:text-white"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-[12.5px] font-bold uppercase tracking-wider text-white mb-3">
                Entdecken
              </h3>
              <ul className="space-y-2 text-[13.5px] text-slate-300">
                <li>
                  <button type="button" onClick={() => onNavigate('/gutscheine')} className="hover:text-white">
                    Alle Gutscheine
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('/gutscheine/brands')} className="hover:text-white">
                    Shops A–Z
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-[12.5px] font-bold uppercase tracking-wider text-white mb-3">
                Informationen
              </h3>
              <ul className="space-y-2 text-[13.5px] text-slate-300">
                {pages.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/gutscheine/${p.slug}`)}
                      className="hover:text-white"
                    >
                      {p.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12.5px] text-slate-300/80">
            <span>© 2026 GutscheinPortal · Alle Rechte vorbehalten.</span>
            <span>Gutscheincodes werden redaktionell geprüft.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
