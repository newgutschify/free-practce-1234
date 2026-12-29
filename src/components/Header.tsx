import { FormEvent } from 'react';
import {
  Armchair,
  Bath,
  Bell,
  ChefHat,
  Cpu,
  Flame,
  Hammer,
  Heart,
  Home,
  Lamp,
  Percent,
  Scissors,
  Search,
  Sofa,
  Thermometer,
  User,
  X,
} from 'lucide-react';
import { CategoryId } from '../types/catalog';

interface HeaderProps {
  searchQuery: string;
  activeNavStrip: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onSelectStripItem: (itemId: string, category?: CategoryId) => void;
  onNavigatePath: (path: string) => void;
  onOpenWishlist: () => void;
  onOpenAlerts: () => void;
  onOpenLogin: () => void;
  onResetHome: () => void;
  wishlistCount: number;
  alertCount: number;
  userEmail: string | null;
}

export function BrandLogo() {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M6.5 9.5C6.5 7.843 7.843 6.5 9.5 6.5H17.8C18.596 6.5 19.359 6.816 19.921 7.379L29.121 16.579C30.293 17.75 30.293 19.65 29.121 20.821L20.821 29.121C19.65 30.293 17.75 30.293 16.579 29.121L7.379 19.921C6.816 19.359 6.5 18.596 6.5 17.8V9.5Z"
          fill="#FF6600"
        />
        <circle cx="12.5" cy="12.5" r="2.2" fill="#0A3761" />
        <path
          d="M17 24.5C17 19.5 21.5 15.5 27.5 15.5C27.5 21.5 23.5 25.5 18.5 25.5C17.8 25.5 17.2 25.1 17 24.5Z"
          fill="#10B981"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-[19px] font-extrabold tracking-tight text-white leading-none">
        Huis<span className="text-[#FF6600]">Tuin</span>
      </span>
    </span>
  );
}

const CATEGORY_STRIP: {
  id: string;
  label: string;
  icon: typeof Percent;
  category?: CategoryId;
  highlight?: boolean;
}[] = [
  { id: 'deals', label: 'Deals', icon: Percent, highlight: true },
  { id: 'tuinmeubelen', label: 'Tuinmeubelen', icon: Armchair, category: 'tuinmeubelen' },
  { id: 'grasmaaiers', label: 'Grasmaaiers', icon: Scissors, category: 'grasmaaiers' },
  { id: 'barbecues', label: 'Barbecues', icon: Flame, category: 'barbecues' },
  { id: 'gereedschap', label: 'Gereedschap', icon: Hammer, category: 'klus' },
  { id: 'verlichting', label: 'Verlichting', icon: Lamp, category: 'verlichting' },
  { id: 'woonkamer', label: 'Woonkamer', icon: Sofa, category: 'wonen' },
  { id: 'keuken', label: 'Keuken', icon: ChefHat, category: 'keuken' },
  { id: 'smarthome', label: 'Smart Home', icon: Cpu, category: 'smarthome' },
  { id: 'verwarming', label: 'Verwarming', icon: Thermometer, category: 'smarthome' },
  { id: 'tuinhuisjes', label: 'Tuinhuisjes', icon: Home, category: 'tuinmeubelen' },
  { id: 'sanitair', label: 'Sanitair', icon: Bath, category: 'klus' },
];

export function Header({
  searchQuery,
  activeNavStrip,
  onSearchChange,
  onSearchSubmit,
  onSelectStripItem,
  onOpenWishlist,
  onOpenAlerts,
  onOpenLogin,
  onResetHome,
  wishlistCount,
  alertCount,
  userEmail,
}: HeaderProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#0A3761] shadow-sm">
      {/* Main header row */}
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 lg:gap-7 px-4 sm:px-6 h-[68px]">
        <button
          type="button"
          onClick={onResetHome}
          className="text-left focus-visible:outline-white rounded-md py-1 shrink-0"
          aria-label="HuisTuinVergelijk.nl home"
        >
          <BrandLogo />
        </button>

        {/* Extra-wide rounded white search bar centered */}
        <form
          onSubmit={handleSubmit}
          className="hidden md:flex flex-1 max-w-[660px] items-center h-[42px] rounded-full bg-white pl-4 pr-1.5 shadow-sm focus-within:ring-2 focus-within:ring-[#FF6600]/60 transition-shadow"
          role="search"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Waar ben je naar op zoek? bijv. robotmaaier, loungeset..."
            className="w-full bg-transparent text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0 pr-2"
            aria-label="Waar ben je naar op zoek?"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="mr-1 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Zoekopdracht wissen"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#0A3761] hover:bg-[#FFF4EC] hover:text-[#FF6600] transition-colors"
            aria-label="Zoeken"
          >
            <Search className="h-4.5 w-4.5" strokeWidth={2.25} />
          </button>
        </form>

        {/* Right utility icons: Verlanglijst, Prijsalert, Mijn account */}
        <div className="flex items-center gap-3 sm:gap-5 text-white/95 shrink-0">
          <button
            type="button"
            onClick={onOpenWishlist}
            className="relative inline-flex items-center gap-1.5 text-[13px] font-semibold hover:text-white transition-colors whitespace-nowrap"
            aria-label={`Verlanglijst (${wishlistCount})`}
          >
            <Heart
              className={`h-4.5 w-4.5 ${wishlistCount > 0 ? 'fill-[#FF6600] text-[#FF6600]' : ''}`}
              strokeWidth={1.9}
            />
            <span className="hidden lg:inline">Verlanglijst</span>
            {wishlistCount > 0 && (
              <span className="rounded-full bg-[#FF6600] px-1.5 py-0.5 text-[10.5px] font-extrabold leading-none text-white tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAlerts}
            className="relative inline-flex items-center gap-1.5 text-[13px] font-semibold hover:text-white transition-colors whitespace-nowrap"
            aria-label={`Prijsalert (${alertCount})`}
          >
            <Bell
              className={`h-4.5 w-4.5 ${alertCount > 0 ? 'text-[#FF6600]' : ''}`}
              strokeWidth={1.9}
            />
            <span className="hidden lg:inline">Prijsalert</span>
            {alertCount > 0 && (
              <span className="rounded-full bg-[#10B981] px-1.5 py-0.5 text-[10.5px] font-extrabold leading-none text-white tabular-nums">
                {alertCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold hover:text-white transition-colors whitespace-nowrap"
            aria-label="Mijn account"
          >
            <User className="h-4.5 w-4.5" strokeWidth={1.9} />
            <span className="hidden lg:inline max-w-[110px] truncate">
              {userEmail ? userEmail.split('@')[0] : 'Mijn account'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile search bar */}
      <div className="md:hidden px-4 pb-3">
        <form
          onSubmit={handleSubmit}
          className="flex items-center h-10 rounded-full bg-white pl-4 pr-1.5"
          role="search"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Waar ben je naar op zoek?"
            className="w-full bg-transparent text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
          />
          <button
            type="submit"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#0A3761]"
            aria-label="Zoeken"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Slim horizontal category icon bar directly below header */}
      <div className="bg-[#072B4D] border-t border-white/10">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 overflow-x-auto">
          <nav
            className="flex items-center justify-between gap-2 sm:gap-4 min-w-max py-2"
            aria-label="Huis & Tuin categorieën"
          >
            {CATEGORY_STRIP.map((item) => {
              const Icon = item.icon;
              const isActive = activeNavStrip === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectStripItem(item.id, item.category)}
                  className={`group flex flex-col items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-200/85 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors ${
                      isActive || (item.highlight && activeNavStrip === 'deals')
                        ? 'bg-[#FF6600] text-white'
                        : 'text-slate-200/90 group-hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <span className={isActive ? 'text-[#FF8533] font-bold' : ''}>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
