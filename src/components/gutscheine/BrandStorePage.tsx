import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  Flame,
  Globe,
  HelpCircle,
  Info,
  Lightbulb,
  Mail,
  Minus,
  Percent,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  Truck,
  Users,
  X,
} from 'lucide-react';
import type { GutscheinBrand, GutscheinDeal } from './types';

interface BrandStorePageProps {
  brand: GutscheinBrand;
  deals: GutscheinDeal[];
  onBack: () => void;
  onSelectDeal: (deal: GutscheinDeal) => void;
  onVote: (dealId: string, worked: boolean) => void;
}

interface PolicyItem {
  title: string;
  description: string;
  available: boolean;
  icon: 'truck' | 'globe' | 'card' | 'return' | 'mail' | 'sale';
}

interface BrandProfile {
  rating: string;
  ratingLabel: string;
  domainLabel: string;
  editorName: string;
  editorRole: string;
  editorBio: string;
  aboutIntro: string;
  aboutMore: string;
  monthlySavings: number[];
  bestMonthIndex: number;
  tips: string[];
  policies: PolicyItem[];
}

const MONTHS_NL = ['Jan', 'Feb', 'Mrt', 'Apr', 'Mei', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'];

const TOC_ITEMS = [
  { id: 'overzicht', label: 'Overzicht', icon: Tag },
  { id: 'besparingsontwikkeling', label: 'Besparingsontwikkeling', icon: BarChart3 },
  { id: 'over-merk', label: 'Over {BRAND}', icon: Info },
  { id: 'voorwaarden', label: 'Voorwaarden & kortingen', icon: FileText },
  { id: 'code-invullen', label: 'Waar vul ik de code in?', icon: ShoppingCart },
  { id: 'faq', label: 'Veelgestelde vragen (FAQ)', icon: HelpCircle },
];

function getBrandWordmarkClass(slug: string): string {
  switch (slug) {
    case 'allpowers':
      return 'text-[#0F172A] tracking-tighter font-black uppercase';
    case 'praxis':
      return 'text-[#EAB308] bg-[#0A3761] px-2.5 py-1 rounded tracking-wide font-black uppercase';
    case 'zalando':
      return 'text-[#FF6600] tracking-tight font-black';
    case 'mediamarkt':
      return 'text-[#DC2626] tracking-tight font-extrabold';
    case 'ikea':
      return 'text-[#0058A3] tracking-wider font-black';
    case 'douglas':
      return 'text-[#0F172A] tracking-widest font-semibold uppercase';
    case 'adidas':
      return 'text-[#0F172A] tracking-tight font-extrabold lowercase';
    case 'booking-com':
      return 'text-[#003580] tracking-tight font-extrabold';
    case 'home24':
      return 'text-[#0A3761] tracking-tight font-extrabold lowercase';
    case 'nike':
      return 'text-[#0F172A] tracking-widest font-black uppercase italic';
    default:
      return 'text-[#0A3761] font-extrabold';
  }
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] || 'webshop.nl';
  }
}

function buildBrandProfile(brand: GutscheinBrand): BrandProfile {
  const domain = getHostname(brand.website_url);

  if (brand.slug === 'allpowers') {
    return {
      rating: '4.9',
      ratingLabel: 'Zeer goed',
      domainLabel: domain,
      editorName: 'Sanne de Vries',
      editorRole: 'Hoofdredacteur Deals & Energie',
      editorBio:
        'Sanne volgt al jaren aanbiedingen, kortingscodes en seizoensacties van Europese tech- en energieshops zoals Allpowers. Ze controleert dagelijks voorwaarden, bundelkorting en codegeldigheid zodat je nooit te veel betaalt.',
      aboutIntro:
        'Allpowers is specialist in draagbare powerstations, opvouwbare zonnepanelen en slimme thuisaccu’s voor kamperen, reizen en noodstroom. In de officiële webshop vind je regelmatig bundelaanbiedingen en tijdelijke kortingscodes.',
      aboutMore:
        'Door een powerstation te combineren met een zonnepaneel in één pakket bespaar je doorgaans direct 15% tot 30% op de losse adviesprijs. Extra vouchercodes uit het redactieteam zorgen bij grotere bestellingen voor nog meer voordeel.',
      monthlySavings: [18, 10, 11, 16, 15, 18, 14, 15, 13, 14, 13, 16],
      bestMonthIndex: 11,
      tips: [
        'Kies voor een bundelset (powerstation + zonnepaneel). Los bestellen is bijna altijd duurder — pakketkorting loopt vaak op tot 20–30%.',
        'Combineer kortingscodes met flitsacties tijdens Black Friday, voorjaarsdeals of zomersales voor extra voordeel.',
        'Bespaar verzendkosten door te bestellen via het EU-magazijn, zonder onverwachte invoerrechten of douanekosten.',
        'Schrijf je in voor de nieuwsbrief vóór je eerste aankoop voor een mogelijke welkomstkorting op accessoires.',
        'Bestel rechtstreeks bij de officiële shop voor volledige fabrieksgarantie en snelle klantenservice.',
      ],
      policies: [
        {
          title: 'Verzending',
          description: 'Gratis standaardverzending vanaf €100,- via EU-magazijn.',
          available: true,
          icon: 'truck',
        },
        {
          title: 'Internationale levering',
          description: 'Levering naar Nederland, België en overige EU-landen.',
          available: true,
          icon: 'globe',
        },
        {
          title: 'Betaalmethoden',
          description: 'iDEAL, PayPal, creditcard en achteraf betalen beschikbaar.',
          available: true,
          icon: 'card',
        },
        {
          title: 'Retourneren',
          description: '30 dagen bedenktijd met heldere retourvoorwaarden.',
          available: true,
          icon: 'return',
        },
        {
          title: 'Nieuwsbrief / Codes',
          description: 'Geen permanente e-mailcode gegarandeerd; check actuele codes hier.',
          available: false,
          icon: 'mail',
        },
        {
          title: 'Sale / Outlet',
          description: 'Momenteel geen vaste outlet-pagina naast tijdelijke bundels.',
          available: false,
          icon: 'sale',
        },
      ],
    };
  }

  if (brand.slug === 'praxis') {
    return {
      rating: '4.8',
      ratingLabel: 'Zeer goed',
      domainLabel: domain,
      editorName: 'Sanne de Vries',
      editorRole: 'Hoofdredacteur Huis & Tuin Deals',
      editorBio:
        'Sanne analyseert wekelijks alle Praxis folderacties, keuzekorting-vouchers en online bouwmarktdeals. Zo zie je direct welke kortingscode echt werkt in de winkelwagen.',
      aboutIntro:
        'Praxis is één van de bekendste bouwmarkten van Nederland met een groot assortiment in verf, laminaat, gereedschap, verlichting en tuinartikelen. Met gecontroleerde kortingscodes en actiecoupons bespaar je eenvoudig op elke klus.',
      aboutMore:
        'Praxis biedt regelmatig 15% of 20% keuzekorting op één artikel of productcategorie, plus online voordeelcodes bij grotere projectbestellingen. Vergelijk voorwaarden per code om het hoogste voordeel te pakken.',
      monthlySavings: [15, 12, 18, 20, 17, 15, 14, 16, 15, 18, 22, 19],
      bestMonthIndex: 10,
      tips: [
        'Gebruik 20% keuzekorting op het duurste losse artikel in je winkelmandje voor maximaal euro-voordeel.',
        'Laat zware bestellingen gratis afhalen in de dichtstbijzijnde Praxis-bouwmarkt om verzendkosten te vermijden.',
        'Controleer altijd of huismerken, A-merken of reeds afgeprijsde folders zijn uitgesloten van de code.',
        'Check stapelacties rond verf, laminaat en tuinhout in het voor- en najaar.',
        'Bewaar je digitale kassabon of account-order voor snelle garantieafhandeling.',
      ],
      policies: [
        {
          title: 'Verzending',
          description: 'Snelle pakketlevering of gratis afhalen in de bouwmarkt.',
          available: true,
          icon: 'truck',
        },
        {
          title: 'Internationale levering',
          description: 'Levering uitsluitend binnen Nederland.',
          available: false,
          icon: 'globe',
        },
        {
          title: 'Betaalmethoden',
          description: 'iDEAL, creditcard, PayPal en Praxis-cadeaukaart.',
          available: true,
          icon: 'card',
        },
        {
          title: 'Retourneren',
          description: '30 dagen retourrecht in de bouwmarkt of per post.',
          available: true,
          icon: 'return',
        },
        {
          title: 'Nieuwsbrief / Codes',
          description: 'Wekelijkse voordeelcoupons en folderacties per e-mail.',
          available: true,
          icon: 'mail',
        },
        {
          title: 'Sale / Outlet',
          description: 'Doorlopende opruiming en online megadeals beschikbaar.',
          available: true,
          icon: 'sale',
        },
      ],
    };
  }

  return {
    rating: '4.7',
    ratingLabel: 'Zeer goed',
    domainLabel: domain,
    editorName: 'Sanne de Vries',
    editorRole: 'Kortingscode- & Dealredacteur',
    editorBio:
      `Ons redactieteam volgt dagelijks nieuwe aanbiedingen, kortingscodes en seizoensacties bij ${brand.name}. Alle vermelde acties worden handmatig gecontroleerd op geldigheid, minimumbestelbedrag en duidelijke voorwaarden.`,
    aboutIntro:
      brand.description ||
      `Ontdek actuele en geverifieerde kortingscodes, vouchercodes en directe aanbiedingen voor ${brand.name}.`,
    aboutMore:
      `Bij ${brand.name} kun je gedurende het hele jaar extra besparen met tijdelijke promotiecodes, exclusieve ledendeals en seizoensuitverkopen. Check altijd deze pagina voordat je afrekent zodat je geen actief voordeel mist.`,
    monthlySavings: [14, 11, 13, 15, 16, 17, 13, 14, 15, 16, 19, 20],
    bestMonthIndex: 11,
    tips: [
      `Vergelijk eerst procentuele kortingscodes met vaste euro-vouchers bij ${brand.name}.`,
      'Controleer altijd het minimale bestelbedrag vóórdat je de code in de checkout invult.',
      'Let op seizoensacties rond voorjaar, zomer en november voor de hoogste kortingspercentages.',
      'Schrijf je in voor de winkelnieuwsbrief om exclusieve welkomstdeals niet te missen.',
      'Kopieer de code rechtstreeks via de knop om typefouten of extra spaties te voorkomen.',
    ],
    policies: [
      {
        title: 'Verzending',
        description: `Snelle bezorging door ${brand.name}; actuele verzendkosten zie je in de checkout.`,
        available: true,
        icon: 'truck',
      },
      {
        title: 'Internationale levering',
        description: 'Levering naar meerdere Europese landen mogelijk.',
        available: true,
        icon: 'globe',
      },
      {
        title: 'Betaalmethoden',
        description: 'Gangbare betaalopties zoals iDEAL, PayPal en creditcard.',
        available: true,
        icon: 'card',
      },
      {
        title: 'Retourneren',
        description: 'Duidelijk retourbeleid met wettelijke bedenktijd.',
        available: true,
        icon: 'return',
      },
      {
        title: 'Nieuwsbrief / Codes',
        description: 'Geen permanente e-mailcode gegarandeerd; raadpleeg actuele codes hier.',
        available: false,
        icon: 'mail',
      },
      {
        title: 'Sale / Outlet',
        description: 'Afgeprijsde seizoensartikelen regelmatig beschikbaar.',
        available: true,
        icon: 'sale',
      },
    ],
  };
}

function parseDiscountBadge(badge: string, dealType: 'code' | 'deal') {
  const clean = badge.replace(/^-/, '').trim();
  const isPercent = clean.includes('%');
  const main = isPercent ? clean : clean.startsWith('€') ? clean : badge;
  const sub = dealType === 'code' ? 'Kortingscode' : 'Deal';
  return { main, sub };
}

function formatDutchExpiry(expiresAt: string | null): string {
  if (!expiresAt) return 'Zolang de voorraad strekt';
  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) return `Geldig t/m ${expiresAt}`;
  return `Geldig t/m ${parsed.toLocaleDateString('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;
}

function getPolicyIcon(icon: PolicyItem['icon']) {
  switch (icon) {
    case 'truck':
      return Truck;
    case 'globe':
      return Globe;
    case 'card':
      return CreditCard;
    case 'return':
      return RotateCcw;
    case 'mail':
      return Mail;
    case 'sale':
      return Percent;
  }
}

export function BrandStorePage({
  brand,
  deals,
  onBack,
  onSelectDeal,
  onVote,
}: BrandStorePageProps) {
  const profile = useMemo(() => buildBrandProfile(brand), [brand]);
  const [activeToc, setActiveToc] = useState('overzicht');
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const [localVotes, setLocalVotes] = useState<Record<string, 'up' | 'down'>>({});

  const codeDealsCount = deals.filter((d) => d.deal_type === 'code').length;
  const avgSavings = useMemo(() => {
    const nums = deals
      .map((d) => {
        const match = d.discount_badge.match(/(\d+)\s*%/);
        return match ? Number(match[1]) : null;
      })
      .filter((n): n is number => n !== null);
    if (nums.length > 0) {
      return `${Math.round(nums.reduce((a, b) => a + b, 0) / nums.length)}%`;
    }
    return '16%';
  }, [deals]);

  const maxChartVal = Math.max(20, ...profile.monthlySavings);
  const bestMonthName = MONTHS_NL[profile.bestMonthIndex] ?? 'Dec';
  const bestMonthValue = profile.monthlySavings[profile.bestMonthIndex] ?? 16;

  const lastUpdatedLabel = useMemo(
    () =>
      new Date().toLocaleDateString('nl-NL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    [],
  );

  const faqs = useMemo(
    () => [
      {
        q: `Hoe gebruik ik een ${brand.name} kortingscode?`,
        a: `Klik bij de gewenste actie op „Toon code“, kopieer de vouchercode en plak deze tijdens het afrekenen bij ${brand.name} in het veld „Kortingscode“. De korting wordt direct verrekend.`,
      },
      {
        q: `Zijn de ${brand.name} kortingscodes gecontroleerd?`,
        a: `Ja, alle getoonde acties en codes op deze winkelpagina worden door onze redactie regelmatig gecontroleerd op geldigheid, minimumbestelbedrag en actuele voorwaarden.`,
      },
      {
        q: `Waarom werkt mijn ${brand.name} code niet in de winkelwagen?`,
        a: 'Controleer of het minimale bestelbedrag is bereikt, of de code niet verlopen is en of de producten in je winkelmandje niet zijn uitgesloten (zoals cadeaubonnen of specifieke actiesets).',
      },
      {
        q: `Wat is de beste maand om bij ${brand.name} te kopen?`,
        a: `Op basis van de besparingsontwikkeling biedt ${bestMonthName} gemiddeld het hoogste kortingspercentage (tot ${bestMonthValue}%).`,
      },
    ],
    [brand.name, bestMonthName, bestMonthValue],
  );

  const faqJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    }),
    [faqs],
  );

  // Track active section while scrolling
  useEffect(() => {
    const ids = TOC_ITEMS.map((t) => t.id);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveToc(visible[0].target.id);
        }
      },
      { rootMargin: '-100px 0px -60% 0px', threshold: 0.1 },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [brand.slug]);

  const scrollToSection = (id: string) => {
    setActiveToc(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleVoteClick = (deal: GutscheinDeal, worked: boolean) => {
    if (localVotes[deal.id]) return;
    setLocalVotes((prev) => ({ ...prev, [deal.id]: worked ? 'up' : 'down' }));
    onVote(deal.id, worked);
  };

  const getVoteCounts = (deal: GutscheinDeal) => {
    const baseUp = Math.max(4, Math.round(((deal.click_count || 120) % 90) + 12));
    const baseDown = Math.max(0, Math.round((100 - (deal.success_rate || 97)) * 0.4));
    const mine = localVotes[deal.id];
    return {
      up: baseUp + (mine === 'up' ? 1 : 0),
      down: baseDown + (mine === 'down' ? 1 : 0),
    };
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-5 pb-14">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Minimalist top breadcrumb / filter strip — strictly inside Part 2 */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3.5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-semibold text-slate-600">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[#0A3761] hover:text-[#FF6600] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Alle winkels</span>
          </button>
          <span className="hidden sm:inline text-slate-300">|</span>
          <span className="inline-flex items-center gap-1.5 text-[#0A3761]">
            <Tag className="h-3.5 w-3.5 text-[#FF6600]" />
            <span className="tabular-nums">{deals.length}</span> Actieve aanbiedingen
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
            <span className="tabular-nums">{codeDealsCount}</span> Vouchercodes
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#0A3761]" />
            <span className="tabular-nums">{Math.max(1, Math.min(deals.length, 3))}</span> Deze week geplaatst
          </span>
        </div>

        <a
          href={brand.affiliate_url}
          target="_blank"
          rel="noopener sponsored nofollow"
          className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0A3761] hover:text-[#FF6600] transition-colors"
        >
          <span>{profile.domainLabel}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* 2-Column Asymmetric Desktop Layout (~28% / ~72%) */}
      <div className="grid grid-cols-1 lg:grid-cols-[316px_minmax(0,1fr)] gap-6 items-start">
        {/* ================= LEFT STICKY SIDEBAR ================= */}
        <aside className="space-y-4 lg:sticky lg:top-[88px]">
          {/* 1. Brand Identity Card */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex h-[84px] w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4">
              {brand.logo_url ? (
                <img
                  src={brand.logo_url}
                  alt={brand.name}
                  className="max-h-14 max-w-full object-contain"
                />
              ) : (
                <span className={`text-[24px] ${getBrandWordmarkClass(brand.slug)}`}>
                  {brand.name}
                </span>
              )}
            </div>

            <h1 className="mt-4 text-[24px] font-extrabold tracking-tight text-[#0A3761] leading-tight">
              {brand.name}
            </h1>
            <p className="mt-0.5 text-[13px] font-semibold text-slate-500">
              Kortingscodes &amp; aanbiedingen
            </p>

            <p className="mt-2.5 text-[12px] text-slate-500 leading-relaxed tabular-nums">
              {deals.length} actieve {deals.length === 1 ? 'aanbieding' : 'aanbiedingen'} · Laatst
              bijgewerkt: {lastUpdatedLabel}
            </p>

            <div className="mt-3 flex items-center gap-2">
              <div className="flex items-center gap-0.5" aria-label={`Beoordeling ${profile.rating} uit 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className="h-4 w-4 text-[#F59E0B] fill-[#F59E0B]"
                    strokeWidth={1.5}
                  />
                ))}
              </div>
              <span className="text-[14px] font-extrabold text-[#0A3761] tabular-nums">
                {profile.rating}
              </span>
              <span className="text-[12.5px] font-medium text-slate-500">
                • {profile.ratingLabel}
              </span>
            </div>
          </section>

          {/* 2. Vandaag's Top Aanbiedingen */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <Flame className="h-4 w-4 text-[#FF6600]" />
              <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-[#0A3761]">
                Vandaag’s Top Aanbiedingen
              </h2>
            </div>
            <ul className="divide-y divide-slate-100 px-4 text-[13px] text-slate-700">
              <li className="flex items-center gap-2.5 py-3">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#FFF4EC] text-[#FF6600]">
                  <Percent className="h-3.5 w-3.5" />
                </span>
                <span>Tot {bestMonthValue}% voordeel &amp; bundelkorting</span>
              </li>
              <li className="flex items-center gap-2.5 py-3">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-[#10B981]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
                <span>Geverifieerde vouchercodes</span>
              </li>
              <li className="flex items-center gap-2.5 py-3">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F0F4F8] text-[#0A3761]">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <span>Exclusieve ledenaanbiedingen</span>
              </li>
            </ul>
          </section>

          {/* 3. Inhoudsopgave (Table of Contents) */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <BookOpen className="h-4 w-4 text-[#0A3761]" />
              <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-[#0A3761]">
                Inhoudsopgave
              </h2>
            </div>
            <nav className="p-2 space-y-0.5" aria-label="Inhoudsopgave">
              {TOC_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeToc === item.id;
                const label = item.label.replace('{BRAND}', brand.name);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#0A3761] text-white'
                        : 'text-slate-600 hover:bg-[#FFF4EC] hover:text-[#FF6600]'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? 'text-[#FF6600]' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </nav>
          </section>

          {/* 4. Aanbod overzicht */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <BarChart3 className="h-4 w-4 text-[#0A3761]" />
              <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-[#0A3761]">
                Aanbod overzicht
              </h2>
            </div>
            <div className="p-3.5 space-y-2">
              <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-[13px]">
                <span className="text-slate-600 font-medium">Aantal deals</span>
                <span className="font-extrabold text-[#0A3761] tabular-nums">{deals.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-[13px]">
                <span className="text-slate-600 font-medium">Vouchercodes</span>
                <span className="rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11.5px] font-extrabold text-[#047857]">
                  {codeDealsCount > 0 ? 'Actief' : 'Directe deals'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-[13px]">
                <span className="text-slate-600 font-medium">Gem. besparing</span>
                <span className="font-extrabold text-[#047857] tabular-nums">{avgSavings}</span>
              </div>
            </div>
          </section>

          {/* 5. Kortingsteam / Redactie */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <Users className="h-4 w-4 text-[#FF6600]" />
              <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-[#0A3761]">
                Kortingsteam / Redactie
              </h2>
            </div>
            <div className="p-4">
              <p className="text-[12.5px] leading-relaxed text-slate-600">{profile.editorBio}</p>
              <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0A3761] text-[13px] font-extrabold text-white">
                  SD
                </div>
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[13.5px] font-bold text-[#0A3761]">
                    <span className="truncate">{profile.editorName}</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                  </div>
                  <div className="text-[11.5px] text-slate-500 truncate">{profile.editorRole}</div>
                </div>
              </div>
            </div>
          </section>

          {/* 6. Slimme bespaartips */}
          <section className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <Lightbulb className="h-4 w-4 text-[#FF6600]" />
              <h2 className="text-[12px] font-extrabold uppercase tracking-wider text-[#0A3761]">
                Slimme bespaartips
              </h2>
            </div>
            <ol className="p-4 space-y-3 text-[12.5px] leading-relaxed text-slate-600">
              {profile.tips.map((tip, idx) => (
                <li key={tip} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F0F4F8] text-[11px] font-extrabold text-[#0A3761] tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ol>
          </section>
        </aside>

        {/* ================= RIGHT MAIN COLUMN ================= */}
        <div className="space-y-6 min-w-0">
          {/* 1. Stacked Horizontal Coupon Cards */}
          <section id="overzicht" className="scroll-mt-24">
            <div className="overflow-hidden rounded-t-xl bg-[#0A3761] px-4 py-2 text-[12px] font-bold text-white flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[#FF6600]" />
                <span>{brand.name} kortingscodes &amp; deals</span>
              </span>
              <span className="text-slate-300 font-medium tabular-nums">
                {deals.length} actief
              </span>
            </div>

            {deals.length === 0 ? (
              <div className="rounded-b-2xl border border-t-0 border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
                Momenteel zijn er geen actieve kortingscodes voor {brand.name} beschikbaar.
              </div>
            ) : (
              <div className="space-y-3.5 pt-3.5">
                {deals.map((deal) => {
                  const badge = parseDiscountBadge(deal.discount_badge, deal.deal_type);
                  const votes = getVoteCounts(deal);
                  const myVote = localVotes[deal.id];
                  const isCode = deal.deal_type === 'code' && Boolean(deal.code);
                  const codeTail = deal.code ? deal.code.slice(-3) : 'PRO';

                  return (
                    <article
                      key={deal.id}
                      className="flex flex-col md:flex-row rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden transition-all hover:border-[#FF6600]/60 hover:shadow-md"
                    >
                      {/* Left vertical discount panel */}
                      <div
                        className={`md:w-[144px] shrink-0 flex flex-col items-center justify-center px-4 py-5 text-center border-b md:border-b-0 md:border-r md:border-dashed border-[#CBD5E1] ${
                          isCode ? 'bg-[#FFF4EC]' : 'bg-[#F0F4F8]'
                        }`}
                      >
                        <div
                          className={`text-[26px] font-extrabold leading-none tracking-tight tabular-nums ${
                            isCode ? 'text-[#C2410C]' : 'text-[#0A3761]'
                          }`}
                        >
                          {badge.main}
                        </div>
                        <div className="mt-1.5 text-[12px] font-bold text-[#0A3761]">
                          {badge.sub}
                        </div>
                      </div>

                      {/* Center body + Right action zone */}
                      <div className="flex flex-1 flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 min-w-0">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white ${
                                isCode ? 'bg-[#0A3761]' : 'bg-[#10B981]'
                              }`}
                            >
                              {isCode ? 'Code' : 'Deal'}
                            </span>
                            <span className="text-[11.5px] font-medium text-slate-400">
                              {formatDutchExpiry(deal.expires_at)}
                            </span>
                          </div>

                          <h3 className="mt-2 text-[17px] font-extrabold text-[#0A3761] leading-snug">
                            {deal.title}
                          </h3>
                          <p className="mt-1 text-[13px] text-slate-500 line-clamp-1">
                            {deal.description}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px]">
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-bold text-[#047857]">
                              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                              Geverifieerd
                            </span>
                            {deal.min_spend_eur !== null && (
                              <span className="text-slate-500 font-medium tabular-nums">
                                Vanaf €{deal.min_spend_eur},-
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Right action zone: split reveal button + feedback counters */}
                        <div className="sm:w-[196px] shrink-0 flex flex-col items-stretch gap-2.5">
                          {isCode ? (
                            <button
                              type="button"
                              onClick={() => onSelectDeal(deal)}
                              className="group relative flex h-[44px] w-full items-stretch overflow-hidden rounded-lg border border-dashed border-[#0A3761]/40 bg-white text-left transition-all hover:border-[#FF6600]"
                            >
                              <span className="flex flex-1 items-center justify-center bg-[#FF6600] px-3 text-[13.5px] font-extrabold text-white group-hover:bg-[#E55B00] transition-colors whitespace-nowrap rounded-l-[7px]">
                                Toon code
                              </span>
                              <span className="flex w-[56px] shrink-0 items-center justify-center bg-[#F8FAFC] px-1.5 font-mono text-[12px] font-bold text-[#0A3761] tracking-wider">
                                {codeTail}
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSelectDeal(deal)}
                              className="flex h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0A3761] px-4 text-[13.5px] font-extrabold text-white hover:bg-[#11497D] transition-colors"
                            >
                              <span>Bekijk deal</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                          )}

                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleVoteClick(deal, true)}
                              disabled={Boolean(myVote)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11.5px] font-bold tabular-nums transition-colors ${
                                myVote === 'up'
                                  ? 'border-emerald-300 bg-emerald-50 text-[#047857]'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:border-emerald-300 hover:text-[#047857]'
                              }`}
                              aria-label="Code werkte"
                            >
                              <ThumbsUp className="h-3 w-3" />
                              <span>{votes.up}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleVoteClick(deal, false)}
                              disabled={Boolean(myVote)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11.5px] font-bold tabular-nums transition-colors ${
                                myVote === 'down'
                                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:border-rose-300 hover:text-rose-600'
                              }`}
                              aria-label="Code werkte niet"
                            >
                              <ThumbsDown className="h-3 w-3" />
                              <span>{votes.down}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* 2. Besparingsontwikkeling (Savings Development Chart) */}
          <section
            id="besparingsontwikkeling"
            className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-6"
          >
            <h2 className="text-[20px] font-extrabold text-[#0A3761]">Besparingsontwikkeling</h2>
            <p className="mt-1 text-[13.5px] text-slate-500">
              Gemiddeld kortingspercentage bij {brand.name} door het jaar heen.
            </p>

            <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 pt-6 pb-4">
              <div className="relative h-[220px] flex items-end gap-2 sm:gap-3 border-b border-[#CBD5E1] pl-9">
                {/* Horizontal gridlines */}
                {[25, 20, 15, 10, 5, 0].map((tick) => (
                  <div
                    key={tick}
                    className="pointer-events-none absolute left-0 right-0 flex items-center"
                    style={{ bottom: `${(tick / Math.max(25, maxChartVal)) * 100}%` }}
                  >
                    <span className="w-8 pr-2 text-right text-[10.5px] font-medium text-slate-400 tabular-nums -translate-y-1/2">
                      {tick}%
                    </span>
                    <div className="flex-1 border-t border-dashed border-slate-200" />
                  </div>
                ))}

                {profile.monthlySavings.map((val, idx) => {
                  const isBest = idx === profile.bestMonthIndex;
                  const heightPct = Math.max(12, Math.round((val / Math.max(25, maxChartVal)) * 100));
                  const isHover = hoveredMonth === idx;
                  return (
                    <div
                      key={MONTHS_NL[idx]}
                      onMouseEnter={() => setHoveredMonth(idx)}
                      onMouseLeave={() => setHoveredMonth(null)}
                      className="relative z-10 flex flex-1 flex-col items-center justify-end h-full group cursor-default"
                    >
                      <span
                        className={`mb-1 text-[10.5px] font-bold tabular-nums transition-colors ${
                          isBest
                            ? 'text-[#047857]'
                            : isHover
                              ? 'text-[#FF6600]'
                              : 'text-[#0A3761]'
                        }`}
                      >
                        {val}%
                      </span>
                      <div
                        className={`w-full max-w-[38px] rounded-t-md transition-all duration-200 ${
                          isBest
                            ? 'bg-gradient-to-t from-[#047857] to-[#10B981]'
                            : isHover
                              ? 'bg-gradient-to-t from-[#C2410C] to-[#FF6600]'
                              : 'bg-gradient-to-t from-[#0A3761] to-[#3B6B9B]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-2 flex items-center gap-2 sm:gap-3 pl-9">
                {MONTHS_NL.map((m, idx) => (
                  <div
                    key={m}
                    className={`flex-1 text-center text-[11px] font-semibold ${
                      idx === profile.bestMonthIndex ? 'text-[#047857] font-bold' : 'text-slate-500'
                    }`}
                  >
                    {m}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13.5px] text-[#065F46]">
              <TrendingUp className="h-4 w-4 text-[#10B981] shrink-0" />
              <span>
                <strong className="font-extrabold">Beste maand om te kopen:</strong> Aankopen in{' '}
                <strong>{bestMonthName}</strong> leveren historisch de hoogste besparing op (gem.{' '}
                <strong className="tabular-nums">{bestMonthValue}%</strong> korting).
              </span>
            </div>
          </section>

          {/* 3. Over [Merk] */}
          <section
            id="over-merk"
            className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-6"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-[96px] shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5">
                {brand.logo_url ? (
                  <img
                    src={brand.logo_url}
                    alt={brand.name}
                    className="max-h-9 max-w-full object-contain"
                  />
                ) : (
                  <span className={`text-[15px] truncate ${getBrandWordmarkClass(brand.slug)}`}>
                    {brand.name}
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-[20px] font-extrabold text-[#0A3761]">Over {brand.name}</h2>
                <a
                  href={brand.affiliate_url}
                  target="_blank"
                  rel="noopener sponsored nofollow"
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#FF6600] hover:underline"
                >
                  <span>{profile.domainLabel}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            <p className="mt-4 text-[14px] leading-relaxed text-slate-600">{profile.aboutIntro}</p>
            {aboutExpanded && (
              <p className="mt-2.5 text-[14px] leading-relaxed text-slate-600">
                {profile.aboutMore}
              </p>
            )}
            <button
              type="button"
              onClick={() => setAboutExpanded((v) => !v)}
              className="mt-2.5 text-[13px] font-bold text-[#0A3761] hover:text-[#FF6600] transition-colors"
            >
              {aboutExpanded ? 'Toon minder ↑' : 'Lees meer ↓'}
            </button>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Actieve deals
                </div>
                <div className="mt-1 text-[18px] font-extrabold text-[#0A3761] tabular-nums">
                  {deals.length} {deals.length === 1 ? 'deal' : 'deals'}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Codes
                </div>
                <div className="mt-1 text-[18px] font-extrabold text-[#0A3761] tabular-nums">
                  {codeDealsCount} {codeDealsCount === 1 ? 'code' : 'codes'}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Website
                </div>
                <a
                  href={brand.affiliate_url}
                  target="_blank"
                  rel="noopener sponsored nofollow"
                  className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-bold text-[#0A3761] hover:text-[#FF6600] truncate max-w-full"
                >
                  <Globe className="h-4 w-4 text-[#FF6600] shrink-0" />
                  <span className="truncate">{profile.domainLabel}</span>
                </a>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Beoordeling
                </div>
                <div className="mt-1 text-[18px] font-extrabold text-[#047857] tabular-nums">
                  {profile.rating} / 5
                </div>
              </div>
            </div>
          </section>

          {/* 4. Voorwaarden & Kortingen (2x3 grid) */}
          <section
            id="voorwaarden"
            className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-6"
          >
            <h2 className="text-[20px] font-extrabold text-[#0A3761]">
              Voorwaarden &amp; Kortingen {brand.name}
            </h2>
            <p className="mt-1 text-[13.5px] text-slate-500">
              De belangrijkste informatie over verzending, betalen, retourneren en kortingen op één
              plek.
            </p>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {profile.policies.map((policy) => {
                const Icon = getPolicyIcon(policy.icon);
                return (
                  <div
                    key={policy.title}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          policy.available
                            ? 'bg-emerald-100 text-[#047857]'
                            : 'bg-rose-100 text-rose-600'
                        }`}
                      >
                        {policy.available ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
                        ) : (
                          <X className="h-3.5 w-3.5" strokeWidth={2.75} />
                        )}
                      </span>
                      <h3 className="text-[14px] font-bold text-[#0A3761] inline-flex items-center gap-1.5">
                        <Icon className="h-3.5 w-3.5 text-slate-400" />
                        <span>{policy.title}</span>
                      </h3>
                    </div>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-slate-600 pl-8">
                      {policy.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 5. Waar vul ik de kortingscode in? */}
          <section
            id="code-invullen"
            className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-6"
          >
            <h2 className="text-[20px] font-extrabold text-[#0A3761]">
              Waar vul ik de kortingscode in bij {profile.domainLabel}?
            </h2>
            <p className="mt-1 text-[13.5px] text-slate-500">
              Je vindt het kortingscodeveld in de winkelwagen of tijdens het afrekenen; de exacte
              benaming kan per actie licht verschillen.
            </p>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Browser / checkout preview mockup */}
              <div className="md:col-span-6">
                <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-sm">
                  <div className="flex items-center gap-2 bg-[#0A3761] px-3.5 py-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FF6600]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                    <div className="ml-2 flex-1 truncate rounded bg-white/15 px-2.5 py-0.5 text-[11px] font-mono text-white/90">
                      https://{profile.domainLabel}/winkelwagen
                    </div>
                  </div>
                  <div className="p-4 bg-[#F8FAFC]">
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                      <span className={`text-[13px] ${getBrandWordmarkClass(brand.slug)}`}>
                        {brand.name}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        Mijn winkelwagen
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-5 gap-3">
                      <div className="col-span-2 space-y-2">
                        <div className="h-14 rounded-lg border border-[#E2E8F0] bg-white p-2 flex items-center gap-2">
                          <div className="h-9 w-9 rounded bg-slate-200 shrink-0" />
                          <div className="flex-1 space-y-1.5">
                            <div className="h-2 w-full rounded bg-slate-200" />
                            <div className="h-2 w-2/3 rounded bg-slate-100" />
                          </div>
                        </div>
                        <div className="h-2 w-3/4 rounded bg-slate-200" />
                      </div>
                      <div className="col-span-3 rounded-lg border border-[#E2E8F0] bg-white p-3">
                        <div className="text-[11.5px] font-bold text-[#0A3761]">Overzicht</div>
                        <div className="mt-2 h-2 w-full rounded bg-slate-100" />
                        <div className="mt-1.5 h-2 w-4/5 rounded bg-slate-100" />
                        <div className="mt-3 rounded-md border-2 border-[#FF6600] bg-[#FFF4EC] p-1.5">
                          <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#C2410C] mb-1">
                            Kortingscode
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="flex-1 rounded bg-white border border-[#E2E8F0] px-2 py-1 text-[10.5px] font-mono font-bold text-[#0A3761]">
                              DEALYX10
                            </div>
                            <span className="rounded bg-[#FF6600] px-2 py-1 text-[10px] font-bold text-white">
                              Toepassen
                            </span>
                          </div>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-[10.5px] font-bold text-[#047857]">
                          <span>Korting toegepast</span>
                          <span className="inline-flex items-center gap-0.5">
                            <Check className="h-3 w-3" /> -10%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Numbered Dutch steps */}
              <ol className="md:col-span-6 space-y-3.5 text-[14px] text-slate-700">
                {[
                  {
                    title: 'Plaats je producten in de winkelwagen',
                    desc: `Open ${profile.domainLabel} en voeg je favoriete artikelen toe aan je winkelmandje.`,
                  },
                  {
                    title: 'Ga naar de winkelwagen of checkout',
                    desc: 'Open het besteloverzicht en zoek het veld „Kortingscode“ of „Actiecode“.',
                  },
                  {
                    title: 'Plak de code en activeer de korting',
                    desc: 'Vul de gekopieerde code in, klik op „Toepassen“ en controleer direct het lagere totaalbedrag.',
                  },
                ].map((step, idx) => (
                  <li key={step.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0A3761] text-[12.5px] font-extrabold text-white tabular-nums">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-[#0A3761]">{step.title}</div>
                      <p className="mt-0.5 text-[13px] text-slate-600 leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* 6. Veelgestelde vragen (FAQ) */}
          <section
            id="faq"
            className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-6"
          >
            <h2 className="text-[20px] font-extrabold text-[#0A3761] mb-4">
              Veelgestelde vragen (FAQ)
            </h2>
            <div className="space-y-2.5">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className={`rounded-xl border transition-colors ${
                      isOpen
                        ? 'border-[#0A3761]/40 bg-[#F8FAFC]'
                        : 'border-[#E2E8F0] bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left"
                    >
                      <span className="text-[14.5px] font-bold text-[#0A3761]">{item.q}</span>
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white border border-[#E2E8F0] text-[#FF6600]">
                        {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 text-[13.5px] leading-relaxed text-slate-600">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
