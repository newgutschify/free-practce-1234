import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Heart,
  Menu,
  Search,
  User,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { CategoryId } from '../types/catalog';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onSelectCategory: (category: CategoryId) => void;
  onOpenWishlist: () => void;
  onOpenLogin: () => void;
  onResetHome: () => void;
  wishlistCount: number;
  userEmail: string | null;
}

export function BrandLogo() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Sleek orange price tag */}
        <path
          d="M6.5 9.5C6.5 7.843 7.843 6.5 9.5 6.5H17.8C18.596 6.5 19.359 6.816 19.921 7.379L29.121 16.579C30.293 17.75 30.293 19.65 29.121 20.821L20.821 29.121C19.65 30.293 17.75 30.293 16.579 29.121L7.379 19.921C6.816 19.359 6.5 18.596 6.5 17.8V9.5Z"
          fill="#FF6600"
        />
        <circle cx="12.5" cy="12.5" r="2.2" fill="#0A3761" />
        {/* Fresh meadow green leaf overlapping */}
        <path
          d="M17 24.5C17 19.5 21.5 15.5 27.5 15.5C27.5 21.5 23.5 25.5 18.5 25.5C17.8 25.5 17.2 25.1 17 24.5Z"
          fill="#10B981"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M19.5 23.5C21.2 21.8 23.2 19.8 25.2 18"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-[16px] font-extrabold tracking-tight text-white">
          Tuin &amp; Huis <span className="text-[#FF8533]">Vergelijker</span>
        </span>
      </span>
    </span>
  );
}

export function Header({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onSelectCategory,
  onOpenWishlist,
  onOpenLogin,
  onResetHome,
  wishlistCount,
  userEmail,
}: HeaderProps) {
  const [catOpen, setCatOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCatOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    setCatOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full shadow-sm">
      {/* Top micro utility bar */}
      <div className="bg-[#072746] text-slate-200 border-b border-white/10">
        <div className="mx-auto flex max-w-[1360px] items-center justify-center px-4 sm:px-6 h-8 text-[12px] font-medium overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-4 sm:gap-6 whitespace-nowrap">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2.5} />
              <span>Realtime prijsvergelijking van 150+ winkels</span>
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-white/25">
              ·
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2.5} />
              <span>100% Geverifieerde kortingscodes</span>
            </span>
            <span aria-hidden="true" className="hidden md:inline text-white/25">
              ·
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={2.5} />
              <span>Onafhankelijk &amp; gratis</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main navigation bar */}
      <div className="bg-[#0A3761]">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 lg:gap-6 px-4 sm:px-6 h-[72px]">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={onResetHome}
            className="text-left focus-visible:outline-white rounded-md py-1"
            aria-label="HuisTuinVergelijk.nl home"
          >
            <BrandLogo />
          </button>

          {/* Prominent Centered Search Bar (Desktop) */}
          <form
            onSubmit={handleSubmit}
            className="hidden md:flex flex-1 max-w-[540px] items-center rounded-lg bg-white p-1 shadow-sm focus-within:ring-2 focus-within:ring-[#FF6600]/60 transition-shadow"
            role="search"
          >
            <Search className="ml-3 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Zoek op product, merk of winkel (bijv. loungeset, robotmaaier, Praxis...)"
              className="w-full bg-transparent px-3 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
              aria-label="Zoek op product, merk of winkel"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="mr-1 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Zoekopdracht wissen"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              className="shrink-0 whitespace-nowrap rounded-md bg-[#FF6600] px-5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#E55B00] transition-colors"
            >
              Zoeken
            </button>
          </form>

          {/* Right Navigation Links (Desktop) */}
          <nav className="hidden xl:flex items-center gap-5 text-[13.5px] font-medium text-white/90 shrink-0">
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setCatOpen((o) => !o)}
                className="inline-flex items-center gap-1 py-2 hover:text-white transition-colors whitespace-nowrap shrink-0"
                aria-expanded={catOpen}
              >
                <span>Categorieën</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${catOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {catOpen && (
                <div className="animate-modal-pop absolute right-0 top-full mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl z-50">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory('all');
                      setCatOpen(false);
                      scrollToSection('prijsdalingen');
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] font-semibold text-[#0A3761] hover:bg-slate-50"
                  >
                    <span>Alle categorieën</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat.id);
                        setCatOpen(false);
                        scrollToSection('prijsdalingen');
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-50 hover:text-[#0A3761]"
                    >
                      <span className="truncate">{cat.label}</span>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0 ml-2">
                        {cat.count.replace(' producten', '')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('kortingscodes')}
              className="py-2 hover:text-white hover:underline underline-offset-4 decoration-white/40 transition-colors whitespace-nowrap shrink-0"
            >
              Kortingscodes
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('prijsdalingen')}
              className="py-2 hover:text-white hover:underline underline-offset-4 decoration-white/40 transition-colors whitespace-nowrap shrink-0"
            >
              Prijsdalingen
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('winkels')}
              className="py-2 hover:text-white hover:underline underline-offset-4 decoration-white/40 transition-colors whitespace-nowrap shrink-0"
            >
              Winkels
            </button>

            <span className="h-5 w-px bg-white/20" aria-hidden="true" />

            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 py-2 text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <User className="h-4 w-4" />
              <span className="max-w-[96px] truncate">
                {userEmail ? userEmail.split('@')[0] : 'Inloggen'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenWishlist}
              className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 px-3.5 py-2 text-[13px] font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Heart className={`h-4 w-4 ${wishlistCount > 0 ? 'fill-[#FF6600] text-[#FF6600]' : ''}`} />
              <span className="tabular-nums">Mijn lijst ({wishlistCount})</span>
            </button>
          </nav>

          {/* Compact actions (Tablet / Mobile) */}
          <div className="flex xl:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenWishlist}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-2 text-[13px] font-semibold text-white whitespace-nowrap"
              aria-label={`Mijn lijst, ${wishlistCount} items`}
            >
              <Heart className={`h-4 w-4 ${wishlistCount > 0 ? 'fill-[#FF6600] text-[#FF6600]' : ''}`} />
              <span className="tabular-nums">{wishlistCount}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex items-center justify-center rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
              aria-label="Menu openen"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-4 pb-3">
          <form
            onSubmit={handleSubmit}
            className="flex items-center rounded-lg bg-white p-1"
            role="search"
          >
            <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Zoek product, merk of winkel..."
              className="w-full bg-transparent px-2.5 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
            />
            <button
              type="submit"
              className="shrink-0 rounded-md bg-[#FF6600] px-4 py-2 text-[13px] font-semibold text-white"
            >
              Zoeken
            </button>
          </form>
        </div>

        {/* Tablet/Mobile dropdown nav */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-white/10 bg-[#072746] px-4 py-3 text-white">
            <div className="flex flex-col gap-1 text-[14px] font-medium">
              <button
                type="button"
                onClick={() => scrollToSection('categorieen')}
                className="rounded-lg px-3 py-2.5 text-left hover:bg-white/10"
              >
                Categorieën
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('prijsdalingen')}
                className="rounded-lg px-3 py-2.5 text-left hover:bg-white/10"
              >
                Prijsdalingen
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('kortingscodes')}
                className="rounded-lg px-3 py-2.5 text-left hover:bg-white/10"
              >
                Kortingscodes
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('winkels')}
                className="rounded-lg px-3 py-2.5 text-left hover:bg-white/10"
              >
                Winkels
              </button>
              <div className="my-1 border-t border-white/10" />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-left hover:bg-white/10"
              >
                <User className="h-4 w-4" />
                <span>{userEmail ? userEmail : 'Inloggen'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
