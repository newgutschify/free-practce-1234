import { FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, LogOut, Menu, Search, Store, Tag, User, X } from 'lucide-react';
import type { GutscheinBrand, GutscheinCategory, GutscheinDeal, GutscheinPage } from './types';

interface GutscheineLayoutProps {
  children: ReactNode;
  brands: GutscheinBrand[];
  categories: GutscheinCategory[];
  deals: GutscheinDeal[];
  pages: GutscheinPage[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNavigate: (path: string) => void;
  onSelectDeal: (deal: GutscheinDeal) => void;
}

const DEALYX_USER_KEY = 'dealyx_user_v1';

function DealyxLogo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-baseline whitespace-nowrap shrink-0 select-none">
      <span
        className={`text-[24px] font-extrabold tracking-tight leading-none ${
          dark ? 'text-white' : 'text-[#0A3761]'
        }`}
      >
        Dealyx
      </span>
      <span className="text-[24px] font-extrabold leading-none text-[#FF6600]">.</span>
    </span>
  );
}

export function GutscheineLayout({
  children,
  brands,
  categories,
  deals,
  pages,
  searchQuery,
  onSearchChange,
  onNavigate,
  onSelectDeal,
}: GutscheineLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem(DEALYX_USER_KEY);
    } catch {
      return null;
    }
  });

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
            d.discount_badge.toLowerCase().includes(q),
        )
        .slice(0, 4),
    };
  }, [brands, deals, searchQuery]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSuggestOpen(false);
    onNavigate('/gutscheine/deals');
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = loginEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      setLoginError('Bitte gib eine gültige E-Mail-Adresse ein.');
      return;
    }
    if (loginPassword.trim().length < 4) {
      setLoginError('Bitte gib dein Passwort ein (mindestens 4 Zeichen).');
      return;
    }
    setLoginError('');
    setUserEmail(cleaned);
    try {
      localStorage.setItem(DEALYX_USER_KEY, cleaned);
    } catch {
      // ignore storage errors
    }
    setLoginOpen(false);
    setLoginPassword('');
  };

  const handleLogout = () => {
    setUserEmail(null);
    try {
      localStorage.removeItem(DEALYX_USER_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const go = (path: string) => {
    setMobileOpen(false);
    setCatMenuOpen(false);
    setSuggestOpen(false);
    onNavigate(path);
  };

  const legalLinks = [
    { slug: 'impressum', fallbackTitle: 'Impressum' },
    { slug: 'datenschutz', fallbackTitle: 'Datenschutz' },
    { slug: 'agb', fallbackTitle: 'AGB' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* 01 HEADER — Sticky 72px, white bg, 1px bottom border #E2E8F0 */}
      <header className="sticky top-0 z-40 w-full bg-white border-b border-[#E2E8F0]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 h-[72px]">
          <div className="flex items-center gap-7 min-w-0">
            <button
              type="button"
              onClick={() => go('/gutscheine')}
              className="focus-visible:outline-[#FF6600] rounded-md py-1 shrink-0"
              aria-label="Dealyx Startseite"
            >
              <DealyxLogo />
            </button>

            <nav
              className="hidden lg:flex items-center gap-5 text-[14px] font-semibold text-[#0A3761]"
              aria-label="Hauptnavigation"
            >
              <button
                type="button"
                onClick={() => go('/gutscheine')}
                className="hover:text-[#FF6600] transition-colors whitespace-nowrap"
              >
                Gutscheine
              </button>
              <button
                type="button"
                onClick={() => go('/gutscheine/deals')}
                className="hover:text-[#FF6600] transition-colors whitespace-nowrap"
              >
                Angebote
              </button>
              <button
                type="button"
                onClick={() => go('/gutscheine/brands')}
                className="hover:text-[#FF6600] transition-colors whitespace-nowrap"
              >
                Shops
              </button>

              <div ref={catMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setCatMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1 hover:text-[#FF6600] transition-colors whitespace-nowrap"
                  aria-expanded={catMenuOpen}
                >
                  <span>Kategorien</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${catMenuOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {catMenuOpen && (
                  <div className="absolute left-0 top-full mt-2 w-[220px] rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg z-50">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => go(`/gutscheine/category/${cat.slug}`)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13.5px] font-medium text-[#0A3761] hover:bg-[#FFF4EC] hover:text-[#FF6600]"
                      >
                        <span>{cat.name}</span>
                        <span className="text-[12px] text-slate-400 tabular-nums">
                          {cat.active_deal_count ?? 0}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => go('/gutscheine/blog')}
                className="hover:text-[#FF6600] transition-colors whitespace-nowrap"
              >
                Blog
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Header live search with suggestions dropdown */}
            <div ref={searchWrapRef} className="relative hidden md:block">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center h-10 w-[230px] xl:w-[270px] rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 focus-within:border-[#FF6600] focus-within:bg-white transition-colors"
                role="search"
              >
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSuggestOpen(true)}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setSuggestOpen(true);
                  }}
                  placeholder="Suche nach Shops..."
                  className="w-full bg-transparent text-[13.5px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none min-w-0"
                  aria-label="Suche nach Shops"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="p-0.5 text-slate-400 hover:text-slate-600"
                    aria-label="Suche leeren"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <Search className="h-4 w-4 text-slate-400 shrink-0" />
                )}
              </form>

              {suggestOpen && (suggestions.brands.length > 0 || suggestions.deals.length > 0) && (
                <div className="absolute right-0 top-full mt-2 w-[320px] rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-xl z-50">
                  {suggestions.brands.length > 0 && (
                    <div>
                      <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Shops
                      </div>
                      {suggestions.brands.map((brand) => (
                        <button
                          key={brand.id}
                          type="button"
                          onClick={() => go(`/gutscheine/brands/${brand.slug}`)}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13.5px] hover:bg-[#F8FAFC]"
                        >
                          <span className="inline-flex items-center gap-2 font-semibold text-[#0A3761]">
                            <Store className="h-3.5 w-3.5 text-slate-400" />
                            {brand.name}
                          </span>
                          <span className="text-[12px] text-[#047857] font-semibold tabular-nums">
                            {brand.active_deal_count ?? 0} Deals
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {suggestions.deals.length > 0 && (
                    <div className={suggestions.brands.length > 0 ? 'mt-1.5 border-t border-slate-100 pt-1.5' : ''}>
                      <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Gutscheine
                      </div>
                      {suggestions.deals.map((deal) => (
                        <button
                          key={deal.id}
                          type="button"
                          onClick={() => {
                            setSuggestOpen(false);
                            onSelectDeal(deal);
                          }}
                          className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[#FFF4EC]"
                        >
                          <Tag className="mt-0.5 h-3.5 w-3.5 text-[#FF6600] shrink-0" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-[#0A3761]">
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

            {userEmail ? (
              <div className="hidden sm:flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[12.5px] font-semibold text-[#0A3761] max-w-[160px]">
                  <User className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                  <span className="truncate">{userEmail.split('@')[0]}</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-[#E2E8F0] p-2 text-slate-500 hover:border-rose-200 hover:text-rose-600"
                  aria-label="Abmelden"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="hidden sm:inline-flex items-center justify-center h-10 rounded-full border-2 border-[#0A3761] px-5 text-[13.5px] font-bold text-[#0A3761] hover:bg-[#0A3761] hover:text-white transition-colors whitespace-nowrap"
              >
                Anmelden
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0A3761] hover:bg-[#F8FAFC]"
              aria-label="Menü öffnen"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-3">
            <form
              onSubmit={(e) => {
                handleSearchSubmit(e);
                setMobileOpen(false);
              }}
              className="flex items-center h-10 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3"
              role="search"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Suche nach Shops..."
                className="w-full bg-transparent text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
              />
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
            </form>

            <div className="space-y-1 text-[14.5px] font-semibold text-[#0A3761]">
              <button
                type="button"
                onClick={() => go('/gutscheine')}
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-[#F8FAFC]"
              >
                Gutscheine
              </button>
              <button
                type="button"
                onClick={() => go('/gutscheine/deals')}
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-[#F8FAFC]"
              >
                Angebote
              </button>
              <button
                type="button"
                onClick={() => go('/gutscheine/brands')}
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-[#F8FAFC]"
              >
                Shops
              </button>
              <button
                type="button"
                onClick={() => go('/gutscheine/blog')}
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-[#F8FAFC]"
              >
                Blog
              </button>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <div className="px-3 text-[11.5px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Kategorien
              </div>
              <div className="grid grid-cols-2 gap-1">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => go(`/gutscheine/category/${cat.slug}`)}
                    className="rounded-lg px-3 py-1.5 text-left text-[13.5px] text-slate-700 hover:bg-[#FFF4EC] hover:text-[#FF6600]"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              {userEmail ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-full border border-slate-300 py-2.5 text-[14px] font-bold text-[#0A3761]"
                >
                  Abmelden ({userEmail})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setLoginOpen(true);
                  }}
                  className="w-full rounded-full bg-[#0A3761] py-2.5 text-[14px] font-bold text-white"
                >
                  Anmelden
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* 09 FOOTER — 4 columns: Dealyx., Unternehmen, Rechtliches, Kategorien */}
      <footer className="bg-[#0A3761] text-slate-200 border-t border-white/10">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-12 pb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-white/15">
            <div className="lg:col-span-4">
              <DealyxLogo dark />
              <p className="mt-3 max-w-[36ch] text-[13.5px] leading-relaxed text-slate-300">
                Dealyx ist dein unabhängiges Gutscheinportal für täglich geprüfte Rabattcodes,
                exklusive Angebote und clevere Spartipps rund ums Online-Shopping.
              </p>
            </div>

            <div className="lg:col-span-3">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-white mb-3.5">
                Unternehmen
              </h3>
              <ul className="space-y-2.5 text-[13.5px] text-slate-300">
                <li>
                  <button
                    type="button"
                    onClick={() => go('/gutscheine/ueber-uns')}
                    className="hover:text-white transition-colors"
                  >
                    Über Dealyx
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/gutscheine/deals')}
                    className="hover:text-white transition-colors"
                  >
                    Alle Deals
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/gutscheine/brands')}
                    className="hover:text-white transition-colors"
                  >
                    Trusted Shops
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => go('/gutscheine/blog')}
                    className="hover:text-white transition-colors"
                  >
                    Spartipps &amp; Blog
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-white mb-3.5">
                Rechtliches
              </h3>
              <ul className="space-y-2.5 text-[13.5px] text-slate-300">
                {legalLinks.map((item) => {
                  const found = pages.find((p) => p.slug === item.slug);
                  return (
                    <li key={item.slug}>
                      <button
                        type="button"
                        onClick={() => go(`/gutscheine/${item.slug}`)}
                        className="hover:text-white transition-colors"
                      >
                        {found?.title || item.fallbackTitle}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-white mb-3.5">
                Kategorien
              </h3>
              <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-[13.5px] text-slate-300">
                {categories.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => go(`/gutscheine/category/${cat.slug}`)}
                      className="hover:text-white transition-colors"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12.5px] text-slate-300/85">
            <span>© 2026 Dealyx</span>
            <span>* Affiliate-Link-Hinweis</span>
          </div>
        </div>
      </footer>

      {/* Part 2 standalone member login modal */}
      {loginOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dealyx-login-title"
          onClick={() => setLoginOpen(false)}
        >
          <div
            className="w-full max-w-[420px] rounded-2xl bg-white border border-[#E2E8F0] shadow-2xl overflow-hidden animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2.5">
                <DealyxLogo />
                <span className="text-[13px] font-semibold text-slate-400">Anmelden</span>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Schließen"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
              <p className="text-[13.5px] text-slate-600">
                Melde dich an, um deine Favoriten und Deal-Erinnerungen bei Dealyx zu verwalten.
              </p>
              <div>
                <label className="block text-[12.5px] font-bold text-[#0A3761] mb-1">
                  E-Mail-Adresse
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@beispiel.de"
                  className="w-full h-11 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-[14px] focus:border-[#FF6600] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-bold text-[#0A3761] mb-1">
                  Passwort
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-[14px] focus:border-[#FF6600] focus:bg-white focus:outline-none"
                />
              </div>
              {loginError && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[12.5px] font-semibold text-rose-700">
                  {loginError}
                </div>
              )}
              <button
                type="submit"
                className="w-full h-11 rounded-lg bg-[#FF6600] text-[14px] font-bold text-white hover:bg-[#E55B00] transition-colors"
              >
                Anmelden
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
