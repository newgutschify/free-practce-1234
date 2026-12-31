import { FormEvent, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Mail,
  Percent,
  Star,
  Trees,
} from 'lucide-react';
import { CategoryId, ComparisonCategory, Product } from '../types/catalog';
import { CategoryGrid } from './CategoryGrid';
import { ProductBrandLogo } from './ProductBrandLogo';

interface IdealoHomeProps {
  products: (Product & { slug?: string; categorySlug?: string })[];
  categories: ComparisonCategory[];
  activeCategory: CategoryId;
  wishlist: string[];
  onToggleSave: (productId: string) => void;
  onCompare: (product: Product) => void;
  onSelectCategory: (cat: CategoryId) => void;
  onNavigatePath: (path: string) => void;
  onToast: (msg: string) => void;
}

interface DisplayCardItem {
  id: string;
  productId?: string;
  categoryLabel: string;
  title: string;
  image: string;
  rating: number;
  reviewCount: number;
  priceEur: number;
  discountBadge?: string;
  isBestseller?: boolean;
  energyLabel?: 'A' | 'E';
  fallbackBrand: string;
  fallbackColor: string;
  category: Exclude<CategoryId, 'all'>;
}

const IMG_GARDEN_HERO = '/src/assets/images/hero_dutch_garden_1798561859604.jpg';
const IMG_BOSCH_MOWER = '/src/assets/images/product_bosch_mower_1798561859810.jpg';
const IMG_WEBER_BBQ = '/src/assets/images/product_weber_bbq_1798561861388.jpg';
const IMG_HARTMAN_LOUNGE = '/src/assets/images/product_hartman_lounge_1798561860432.jpg';
const IMG_KARCHER = '/src/assets/images/product_karcher_washer_1798561860887.jpg';
const IMG_HUE_LAMP = '/src/assets/images/product_garden_lamp_1798561861269.jpg';

function formatNlPrice(amount: number): string {
  return `€${amount.toLocaleString('nl-NL', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function EnergyBadge({ label }: { label: 'A' | 'E' }) {
  const isA = label === 'A';
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-[3px] px-1.5 py-0.5 text-[10.5px] font-black leading-none text-white shadow-sm ${
        isA ? 'bg-[#10B981]' : 'bg-[#EA580C]'
      }`}
      title={`Energielabel ${label}`}
    >
      {label}
    </span>
  );
}

function StarRow({ rating, reviewCount }: { rating: number; reviewCount: number }) {
  const filled = Math.round(rating);
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={`h-3 w-3 ${
              n <= filled
                ? 'fill-[#F59E0B] text-[#F59E0B]'
                : 'fill-slate-100 text-slate-300'
            }`}
          />
        ))}
      </div>
      <span className="text-[11px] font-medium text-slate-500 tabular-nums">({reviewCount})</span>
    </div>
  );
}

function IdealoCard({
  item,
  isSaved,
  compact = false,
  onToggleSave,
  onClick,
}: {
  item: DisplayCardItem;
  isSaved: boolean;
  compact?: boolean;
  onToggleSave: () => void;
  onClick: () => void;
}) {
  return (
    <article
      className={`group relative flex h-full flex-col rounded-xl border border-[#E2E8F0] bg-white transition-all hover:border-[#0A3761]/30 hover:shadow-md ${
        compact ? 'min-w-[218px] max-w-[238px] shrink-0 snap-start' : ''
      }`}
    >
      {/* Top-left badge (orange discount) */}
      {item.discountBadge && (
        <span className="absolute left-2.5 top-2.5 z-10 rounded-[4px] bg-[#FF6600] px-1.5 py-0.5 text-[11px] font-extrabold text-white leading-tight tabular-nums">
          {item.discountBadge}
        </span>
      )}

      {/* Top-right circular blue-outline heart */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSave();
        }}
        aria-label={isSaved ? `${item.title} verwijderen uit verlanglijst` : `${item.title} opslaan`}
        aria-pressed={isSaved}
        className={`absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border bg-white transition-colors ${
          isSaved
            ? 'border-[#FF6600] bg-[#FFF4EC] text-[#FF6600]'
            : 'border-[#0A3761]/35 text-[#0A3761] hover:border-[#0A3761] hover:bg-[#F0F4F8]'
        }`}
      >
        <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#FF6600]' : ''}`} strokeWidth={2} />
      </button>

      {/* Image */}
      <button
        type="button"
        onClick={onClick}
        className={`relative mx-3 mt-3 flex items-center justify-center overflow-hidden rounded-lg bg-white p-2 ${
          compact ? 'aspect-[4/3]' : 'aspect-[4/3]'
        }`}
      >
        <img
          src={item.image}
          alt={item.title}
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
        />
        {item.energyLabel && (
          <span className="absolute bottom-1 left-1">
            <EnergyBadge label={item.energyLabel} />
          </span>
        )}
      </button>

      {/* Body */}
      <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-2">
        <div className="flex flex-wrap items-center gap-1.5 min-h-[18px]">
          {item.isBestseller && (
            <span className="rounded-[3px] bg-[#0A3761] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white leading-none">
              Bestseller
            </span>
          )}
          <span className="text-[11px] font-medium text-slate-500 truncate">
            {item.categoryLabel}
          </span>
        </div>

        <h3 className="mt-1.5 min-h-[38px] text-[13.5px] font-bold leading-[1.35] text-[#0F172A] group-hover:text-[#0A3761]">
          <button type="button" onClick={onClick} className="text-left line-clamp-2">
            {item.title}
          </button>
        </h3>

        <div className="mt-1.5">
          <StarRow rating={item.rating} reviewCount={item.reviewCount} />
        </div>

        <div className="mt-auto pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1 min-w-0">
              <span className="text-[11px] font-medium text-slate-500">vanaf</span>
              <span className="text-[16.5px] font-extrabold tracking-tight text-[#FF6600] tabular-nums leading-none">
                {formatNlPrice(item.priceEur)}
              </span>
            </div>
            <ProductBrandLogo brand={item.fallbackBrand} size="xs" />
          </div>
        </div>
      </div>
    </article>
  );
}

export function IdealoHome({
  products,
  categories,
  activeCategory,
  wishlist,
  onToggleSave,
  onCompare,
  onSelectCategory,
  onNavigatePath,
  onToast,
}: IdealoHomeProps) {
  const dealsScrollRef = useRef<HTMLDivElement>(null);
  const bestsellersScrollRef = useRef<HTMLDivElement>(null);
  const [newsletterOpen, setNewsletterOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);

  const findProduct = (idPart: string) =>
    products.find((p) => p.id.includes(idPart) || p.title.toLowerCase().includes(idPart));

  const openItem = (item: DisplayCardItem) => {
    const matched = item.productId ? products.find((p) => p.id === item.productId) : null;
    if (matched) {
      onCompare(matched);
      return;
    }
    onSelectCategory(item.category);
    const el = document.getElementById('actuele-deals');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Section 2: Populaire producten (3 cards)
  const popularItems: DisplayCardItem[] = [
    {
      id: findProduct('bosch')?.id || 'bosch-indego-s500',
      productId: findProduct('bosch')?.id || 'bosch-indego-s500',
      categoryLabel: 'Grasmaaiers & Robotmaaiers',
      title: 'Bosch Indego S+ 500 Robotmaaier',
      image: IMG_BOSCH_MOWER,
      rating: 4.8,
      reviewCount: 124,
      priceEur: findProduct('bosch')?.lowestPrice ?? 549,
      isBestseller: true,
      fallbackBrand: 'BOSCH',
      fallbackColor: '#0A3761',
      category: 'grasmaaiers-robotmaaiers',
    },
    {
      id: findProduct('weber')?.id || 'weber-master-touch-e5750',
      productId: findProduct('weber')?.id || 'weber-master-touch-e5750',
      categoryLabel: 'Barbecues & Buitenkeukens',
      title: 'Weber Master-Touch GBS E-5750',
      image: IMG_WEBER_BBQ,
      rating: 4.9,
      reviewCount: 318,
      priceEur: findProduct('weber')?.lowestPrice ?? 279,
      isBestseller: true,
      fallbackBrand: 'WEBER',
      fallbackColor: '#0F172A',
      category: 'barbecues-buitenkeukens',
    },
    {
      id: findProduct('karcher')?.id || 'karcher-k5-power-control',
      productId: findProduct('karcher')?.id || 'karcher-k5-power-control',
      categoryLabel: 'Tuingereedschap & Reiniging',
      title: 'Kärcher K5 Power Control Hogedrukreiniger',
      image: IMG_KARCHER,
      rating: 4.7,
      reviewCount: 204,
      priceEur: findProduct('karcher')?.lowestPrice ?? 289,
      isBestseller: true,
      fallbackBrand: 'KÄRCHER',
      fallbackColor: '#CA8A04',
      category: 'tuingereedschap-reiniging',
    },
  ];

  // Section 3: Actuele deals voor jou (6 compact cards)
  const currentDeals: DisplayCardItem[] = [
    {
      id: findProduct('hartman')?.id || 'hartman-sophie-loungeset',
      productId: findProduct('hartman')?.id || 'hartman-sophie-loungeset',
      categoryLabel: 'Tuinmeubelen & Loungesets',
      title: 'Hartman Sophie Loungeset',
      image: IMG_HARTMAN_LOUNGE,
      rating: 4.8,
      reviewCount: 86,
      priceEur: findProduct('hartman')?.lowestPrice ?? 1199,
      discountBadge: '-24%',
      isBestseller: true,
      fallbackBrand: 'HARTMAN',
      fallbackColor: '#0A3761',
      category: 'tuinmeubelen-loungesets',
    },
    {
      id: 'makita-accu-boormachine',
      categoryLabel: 'Tuingereedschap & Reiniging',
      title: 'Makita Accu Boormachine 18V DDF485',
      image: IMG_KARCHER,
      rating: 4.9,
      reviewCount: 245,
      priceEur: 149,
      discountBadge: '-19%',
      isBestseller: true,
      fallbackBrand: 'MAKITA',
      fallbackColor: '#0E7490',
      category: 'tuingereedschap-reiniging',
    },
    {
      id: findProduct('philips')?.id || 'philips-hue-calla-set',
      productId: findProduct('philips')?.id || 'philips-hue-calla-set',
      categoryLabel: 'Buitenverlichting',
      title: 'Philips Hue Outdoor Calla Set',
      image: IMG_HUE_LAMP,
      rating: 4.9,
      reviewCount: 152,
      priceEur: findProduct('philips')?.lowestPrice ?? 189,
      discountBadge: '-31%',
      fallbackBrand: 'PHILIPS HUE',
      fallbackColor: '#0A3761',
      category: 'buitenverlichting',
    },
    {
      id: 'gardena-besproeiingsset',
      categoryLabel: 'Tuingereedschap & Reiniging',
      title: 'Gardena Besproeiingsset Micro-Drip',
      image: IMG_BOSCH_MOWER,
      rating: 4.6,
      reviewCount: 94,
      priceEur: 69,
      discountBadge: '-15%',
      fallbackBrand: 'GARDENA',
      fallbackColor: '#047857',
      category: 'tuingereedschap-reiniging',
    },
    {
      id: 'leen-bakker-hoekbank',
      categoryLabel: 'Meubels & Banken',
      title: 'Leen Bakker Hoekbank Oslo',
      image: IMG_HARTMAN_LOUNGE,
      rating: 4.5,
      reviewCount: 68,
      priceEur: 699,
      discountBadge: '-22%',
      fallbackBrand: 'LEEN BAKKER',
      fallbackColor: '#B91C1C',
      category: 'meubels-banken',
    },
    {
      id: 'weber-spirit-deal',
      productId: findProduct('weber')?.id || 'weber-master-touch-e5750',
      categoryLabel: 'Barbecues & Buitenkeukens',
      title: 'Weber Master-Touch GBS E-5750',
      image: IMG_WEBER_BBQ,
      rating: 4.9,
      reviewCount: 318,
      priceEur: 279,
      discountBadge: '-24%',
      isBestseller: true,
      fallbackBrand: 'WEBER',
      fallbackColor: '#0F172A',
      category: 'barbecues-buitenkeukens',
    },
  ];

  // Section 5: Ontdek de bestsellers (5 cards with energy badges)
  const bestsellers: DisplayCardItem[] = [
    {
      id: 'delonghi-magnifica-s',
      categoryLabel: 'Koffie & Thee',
      title: "De'Longhi Magnifica S Koffiezetapparaat",
      image: IMG_KARCHER,
      rating: 4.8,
      reviewCount: 512,
      priceEur: 299,
      isBestseller: true,
      energyLabel: 'A',
      fallbackBrand: "DE'LONGHI",
      fallbackColor: '#0A3761',
      category: 'koffie-thee',
    },
    {
      id: 'dyson-v15-detect',
      categoryLabel: 'Smart Home & Klimaat',
      title: 'Dyson V15 Detect',
      image: IMG_HUE_LAMP,
      rating: 4.9,
      reviewCount: 389,
      priceEur: 549,
      isBestseller: true,
      energyLabel: 'A',
      fallbackBrand: 'DYSON',
      fallbackColor: '#4338CA',
      category: 'indoor',
    },
    {
      id: 'husqvarna-automower-305',
      productId: findProduct('bosch')?.id || 'bosch-indego-s500',
      categoryLabel: 'Grasmaaiers & Robotmaaiers',
      title: 'Husqvarna Automower 305',
      image: IMG_BOSCH_MOWER,
      rating: 4.8,
      reviewCount: 164,
      priceEur: 999,
      isBestseller: true,
      fallbackBrand: 'HUSQVARNA',
      fallbackColor: '#0A3761',
      category: 'grasmaaiers-robotmaaiers',
    },
    {
      id: 'philips-airfryer-xxl',
      categoryLabel: 'Keukenapparatuur',
      title: 'Philips Airfryer XXL',
      image: IMG_WEBER_BBQ,
      rating: 4.8,
      reviewCount: 620,
      priceEur: 169,
      isBestseller: true,
      energyLabel: 'A',
      fallbackBrand: 'PHILIPS',
      fallbackColor: '#0A3761',
      category: 'keukenapparatuur',
    },
    {
      id: 'samsung-ecobubble-wasmachine',
      categoryLabel: 'Dining & Kitchen',
      title: 'Samsung EcoBubble Wasmachine',
      image: IMG_HARTMAN_LOUNGE,
      rating: 4.7,
      reviewCount: 274,
      priceEur: 479,
      isBestseller: true,
      energyLabel: 'E',
      fallbackBrand: 'SAMSUNG',
      fallbackColor: '#1E3A8A',
      category: 'dining-kitchen',
    },
  ];

  // Section 6: Tuinmachines voor de beste prijs (3 cards)
  const gardenMachineItems: DisplayCardItem[] = [
    {
      id: 'bosch-rotak-37',
      productId: findProduct('bosch')?.id || 'bosch-indego-s500',
      categoryLabel: 'Grasmaaiers & Robotmaaiers',
      title: 'Bosch Indego S+ 500 Robotmaaier',
      image: IMG_BOSCH_MOWER,
      rating: 4.8,
      reviewCount: 124,
      priceEur: 549,
      discountBadge: '-17%',
      fallbackBrand: 'BOSCH',
      fallbackColor: '#0A3761',
      category: 'grasmaaiers-robotmaaiers',
    },
    {
      id: 'makita-dlm382',
      categoryLabel: 'Grasmaaiers & Robotmaaiers',
      title: 'Makita DLM382Z Accu Grasmaaier',
      image: IMG_KARCHER,
      rating: 4.7,
      reviewCount: 91,
      priceEur: 229,
      discountBadge: '-12%',
      fallbackBrand: 'MAKITA',
      fallbackColor: '#0E7490',
      category: 'grasmaaiers-robotmaaiers',
    },
    {
      id: 'gardena-sileno-city',
      categoryLabel: 'Grasmaaiers & Robotmaaiers',
      title: 'Gardena Sileno City 500',
      image: IMG_HUE_LAMP,
      rating: 4.8,
      reviewCount: 148,
      priceEur: 589,
      isBestseller: true,
      fallbackBrand: 'GARDENA',
      fallbackColor: '#047857',
      category: 'grasmaaiers-robotmaaiers',
    },
  ];

  const scrollHorizontal = (ref: React.RefObject<HTMLDivElement | null>, dir: 1 | -1) => {
    if (!ref.current) return;
    ref.current.scrollBy({ left: dir * 260, behavior: 'smooth' });
  };

  const handleNewsletterSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) {
      onToast('Vul een geldig e-mailadres in.');
      return;
    }
    setNewsletterDone(true);
    setNewsletterEmail('');
    onToast('Je bent aangemeld voor dagelijkse Huis & Tuin prijsdalingen.');
  };

  const quickHighlights: {
    id: string;
    label: string;
    image?: string;
    isPercent?: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'deals',
      label: 'Deals van de dag',
      isPercent: true,
      onClick: () => {
        const el = document.getElementById('actuele-deals');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      id: 'lente',
      label: 'Outdoor & Tuin',
      image: IMG_GARDEN_HERO,
      onClick: () => onSelectCategory('outdoor'),
    },
    {
      id: 'bbq',
      label: 'BBQ seizoen',
      image: IMG_WEBER_BBQ,
      onClick: () => onSelectCategory('barbecues-buitenkeukens'),
    },
    {
      id: 'slim',
      label: 'Indoor & Smart',
      image: IMG_HUE_LAMP,
      onClick: () => onSelectCategory('indoor'),
    },
  ];

  return (
    <div>
      {/* 2. CIRCULAR QUICK HIGHLIGHTS + TALL RIGHT HERO BANNER */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-6 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left area (~65% = 8 cols) */}
            <div className="lg:col-span-8 flex flex-col justify-between gap-6">
              {/* Row of 4 circular quick highlights */}
              <div className="flex items-start justify-start sm:justify-between gap-5 sm:gap-6 overflow-x-auto pb-1">
                {quickHighlights.map((bubble) => (
                  <button
                    key={bubble.id}
                    type="button"
                    onClick={bubble.onClick}
                    className="group flex w-[112px] sm:w-[132px] shrink-0 flex-col items-center text-center"
                  >
                    <span
                      className={`flex h-[88px] w-[88px] sm:h-[104px] sm:w-[104px] items-center justify-center rounded-full border-2 p-1 transition-all group-hover:scale-[1.04] ${
                        bubble.isPercent
                          ? 'border-[#FF6600]/30 bg-white'
                          : 'border-[#0A3761]/15 bg-white group-hover:border-[#FF6600]'
                      }`}
                    >
                      {bubble.isPercent ? (
                        <span className="flex h-full w-full items-center justify-center rounded-full bg-[#FF6600] text-white shadow-sm">
                          <Percent className="h-10 w-10" strokeWidth={2.5} />
                        </span>
                      ) : (
                        <img
                          src={bubble.image}
                          alt={bubble.label}
                          className="h-full w-full rounded-full object-cover"
                        />
                      )}
                    </span>
                    <span className="mt-2.5 text-[12.5px] font-bold text-[#0A3761] group-hover:text-[#FF6600] leading-tight">
                      {bubble.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Populaire producten + 3 clean white cards */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-[19px] font-extrabold text-[#0A3761]">Populaire producten</h2>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('actuele-deals');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0A3761] hover:border-[#FF6600] hover:text-[#FF6600]"
                    aria-label="Meer populaire producten"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {popularItems.map((item) => (
                    <IdealoCard
                      key={item.id}
                      item={item}
                      isSaved={wishlist.includes(item.id)}
                      onToggleSave={() => onToggleSave(item.id)}
                      onClick={() => openItem(item)}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Right area (~35% = 4 cols) — Tall vertical lifestyle promo banner */}
            <div className="lg:col-span-4">
              <div className="relative h-full min-h-[340px] lg:min-h-[430px] overflow-hidden rounded-2xl bg-[#0A3761]">
                <img
                  src={IMG_GARDEN_HERO}
                  alt="Moderne Nederlandse achtertuin met houten pergola en loungeset"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A3761]/85 via-[#0A3761]/25 to-transparent" />
                <div className="relative flex h-full flex-col justify-end p-6 text-white">
                  <h2 className="text-[26px] font-extrabold leading-tight tracking-tight [text-wrap:balance]">
                    Maak je tuin klaar voor 2027
                  </h2>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('outdoor')}
                    className="mt-4 self-start rounded-md border-2 border-white bg-transparent px-5 py-2 text-[13.5px] font-bold text-white hover:bg-white hover:text-[#0A3761] transition-colors"
                  >
                    Ontdek nu
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2B. HOME & GARDEN 3 PARENT CATEGORIES + SUBCATEGORIES */}
      <CategoryGrid
        categories={categories}
        activeCategory={activeCategory}
        onSelectCategory={onSelectCategory}
      />

      {/* 3. "ACTUELE DEALS VOOR JOU" — Full-width soft blue-gray band #EDF2F7 */}
      <section id="actuele-deals" className="bg-[#EDF2F7] py-9 scroll-mt-32">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[20px] font-extrabold text-[#0A3761]">Actuele deals voor jou</h2>
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollHorizontal(dealsScrollRef, -1)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#CBD5E1] bg-white text-[#0A3761] hover:border-[#0A3761]"
                aria-label="Vorige deals"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollHorizontal(dealsScrollRef, 1)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#CBD5E1] bg-white text-[#0A3761] hover:border-[#0A3761]"
                aria-label="Volgende deals"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={dealsScrollRef}
            className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory"
          >
            {currentDeals.map((item) => (
              <IdealoCard
                key={item.id}
                item={item}
                compact
                isSaved={wishlist.includes(item.id)}
                onToggleSave={() => onToggleSave(item.id)}
                onClick={() => openItem(item)}
              />
            ))}
          </div>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => onNavigatePath('/category/outdoor')}
              className="inline-flex items-center justify-center rounded-md bg-[#0A3761] px-7 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#11497D] transition-colors"
            >
              Bekijk alle deals
            </button>
          </div>
        </div>
      </section>

      {/* 4. NEWSLETTER BAR — Minimal white strip */}
      <section className="bg-white border-y border-[#E2E8F0] py-7">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 text-center">
          <p className="text-[14.5px] font-bold text-[#0A3761]">
            Ontvang dagelijks prijsdalingen &amp; Huis &amp; Tuin nieuws per e-mail.
          </p>

          {!newsletterOpen && !newsletterDone && (
            <button
              type="button"
              onClick={() => setNewsletterOpen(true)}
              className="mt-3.5 inline-flex items-center justify-center gap-2 rounded-md border-2 border-[#0A3761] bg-white px-5 py-2 text-[13px] font-bold text-[#0A3761] hover:bg-[#0A3761] hover:text-white transition-colors"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Schrijf je in voor de nieuwsbrief</span>
            </button>
          )}

          {newsletterOpen && !newsletterDone && (
            <form
              onSubmit={handleNewsletterSubmit}
              className="mt-3.5 mx-auto flex max-w-[440px] flex-col sm:flex-row gap-2"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="jouw@emailadres.nl"
                className="flex-1 h-10 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-[13.5px] focus:border-[#FF6600] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 rounded-md bg-[#FF6600] px-5 text-[13px] font-bold text-white hover:bg-[#E55B00] shrink-0"
              >
                Aanmelden
              </button>
            </form>
          )}

          {newsletterDone && (
            <p className="mt-3 text-[13.5px] font-bold text-[#047857]">
              Bedankt voor je inschrijving! Je ontvangt voortaan onze scherpste prijsdalingen.
            </p>
          )}
        </div>
      </section>

      {/* 5. "ONTDEK DE BESTSELLERS" — White band */}
      <section className="bg-white py-9 border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[20px] font-extrabold text-[#0A3761]">Ontdek de bestsellers</h2>
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollHorizontal(bestsellersScrollRef, -1)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0A3761] hover:border-[#0A3761]"
                aria-label="Vorige bestsellers"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollHorizontal(bestsellersScrollRef, 1)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0A3761] hover:border-[#0A3761]"
                aria-label="Volgende bestsellers"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={bestsellersScrollRef}
            className="flex lg:grid lg:grid-cols-5 gap-4 overflow-x-auto pb-2 lg:pb-0 snap-x snap-mandatory"
          >
            {bestsellers.map((item) => (
              <IdealoCard
                key={item.id}
                item={item}
                isSaved={wishlist.includes(item.id)}
                onToggleSave={() => onToggleSave(item.id)}
                onClick={() => openItem(item)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 6. "GERELATEERDE CATEGORIEËN" + FEATURED NICHE BLOCK (Bottom split) */}
      <section className="bg-[#F8FAFC] py-10">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left area (~65% = 8 cols) */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              <div>
                <h2 className="text-[19px] font-extrabold text-[#0A3761] mb-3">
                  Gerelateerde categorieën
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {[
                    {
                      label: 'Indoor',
                      image: IMG_HUE_LAMP,
                      onClick: () => onSelectCategory('indoor'),
                    },
                    {
                      label: 'Outdoor',
                      image: IMG_BOSCH_MOWER,
                      onClick: () => onSelectCategory('outdoor'),
                    },
                    {
                      label: 'Dining & Kitchen',
                      image: IMG_KARCHER,
                      onClick: () => onSelectCategory('dining-kitchen'),
                    },
                  ].map((tile) => (
                    <button
                      key={tile.label}
                      type="button"
                      onClick={tile.onClick}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-left transition-all hover:border-[#FF6600] hover:shadow-sm"
                    >
                      <span className="text-[14px] font-bold text-[#0A3761]">{tile.label}</span>
                      <img
                        src={tile.image}
                        alt={tile.label}
                        className="h-12 w-14 rounded-md object-contain shrink-0"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-[19px] font-extrabold text-[#0A3761] mb-3">
                  Tuinmachines voor de beste prijs
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {gardenMachineItems.map((item) => (
                    <IdealoCard
                      key={item.id}
                      item={item}
                      isSaved={wishlist.includes(item.id)}
                      onToggleSave={() => onToggleSave(item.id)}
                      onClick={() => openItem(item)}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Right area (~35% = 4 cols) — Tall vertical lifestyle patio banner */}
            <div className="lg:col-span-4">
              <div className="relative h-full min-h-[340px] lg:min-h-[420px] overflow-hidden rounded-2xl bg-[#0A3761]">
                <img
                  src={IMG_HARTMAN_LOUNGE}
                  alt="Zonnig Nederlands terras met moderne tuinsets en buitenmeubilair"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A3761]/90 via-[#0A3761]/30 to-transparent" />
                <div className="relative flex h-full flex-col justify-end p-6 text-white">
                  <div className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[#FF8533] mb-1.5">
                    <Trees className="h-3.5 w-3.5" />
                    <span>Tuinmeubelen</span>
                  </div>
                  <h2 className="text-[26px] font-extrabold leading-tight tracking-tight [text-wrap:balance]">
                    Zomerse korting op tuinsets!
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigatePath('/category/tuinmeubelen-loungesets')}
                    className="mt-4 self-start rounded-md border-2 border-white bg-white/10 px-5 py-2 text-[13.5px] font-bold text-white backdrop-blur-[2px] hover:bg-white hover:text-[#0A3761] transition-colors"
                  >
                    Vind tuinmeubeldeals
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
