import {
  ArrowUpRight,
  FolderTree,
  MousePointerClick,
  ShieldCheck,
  Store,
  Tag,
  Upload,
} from 'lucide-react';

export interface GutscheineDashboardData {
  kpis: {
    totalBrands: number;
    activeBrands: number;
    totalCategories: number;
    totalDeals: number;
    activeCodes: number;
    verifiedDeals: number;
    totalClicks: number;
    slugRedirects: number;
  };
  topDeals: {
    id: string;
    brand_name: string;
    title: string;
    discount_badge: string;
    click_count: number;
    deal_type: 'code' | 'deal';
  }[];
  recentImports: {
    id: string;
    file_name: string;
    total_rows: number;
    inserted_count: number;
    updated_count: number;
    error_count: number;
    created_at: string;
  }[];
}

export function GutscheineOverview({
  data,
  onNavigate,
}: {
  data: GutscheineDashboardData;
  onNavigate: (tab: string) => void;
}) {
  const { kpis } = data;
  const cards = [
    { label: 'Brands / Shops', value: kpis.totalBrands, sub: `${kpis.activeBrands} actief`, icon: Store, tab: 'cpn-brands', color: 'text-[#0A3761] bg-[#F0F4F8]' },
    { label: 'Deals & Codes', value: kpis.totalDeals, sub: `${kpis.activeCodes} met code`, icon: Tag, tab: 'cpn-deals', color: 'text-[#C2410C] bg-[#FFF4EC]' },
    { label: 'Geverifieerde deals', value: kpis.verifiedDeals, sub: 'Klaar op /gutscheine', icon: ShieldCheck, tab: 'cpn-deals', color: 'text-[#047857] bg-[#ECFDF5]' },
    { label: 'Coupon categorieën', value: kpis.totalCategories, sub: `${kpis.slugRedirects} SEO 308 redirects`, icon: FolderTree, tab: 'cpn-categories', color: 'text-[#0A3761] bg-sky-50' },
    { label: 'Coupon kliks', value: kpis.totalClicks, sub: 'Via /gutscheine/go/[id]', icon: MousePointerClick, tab: 'cpn-deals', color: 'text-[#047857] bg-[#ECFDF5]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
            Gutscheine / Coupons Overzicht
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Beheer van Part 2 (<code className="font-mono text-[12px]">/gutscheine</code> · <code className="font-mono text-[12px]">cpn_*</code> tabellen · <code className="font-mono text-[12px]">/gutscheine/sitemap.xml</code>).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('cpn-import')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0A3761] hover:bg-slate-50"
          >
            <Upload className="h-4 w-4 text-[#FF6600]" />
            <span>Coupons CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('cpn-deals')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-3.5 py-2 text-[13px] font-bold text-white hover:bg-[#E55B00]"
          >
            <Tag className="h-4 w-4" />
            <span>Nieuwe deal</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.tab)}
              className="flex items-start justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 text-left hover:border-[#0A3761]/30 hover:shadow-md transition-all"
            >
              <div>
                <div className="text-[12.5px] font-semibold text-slate-500">{card.label}</div>
                <div className="mt-1.5 text-[28px] font-extrabold text-[#0A3761] tabular-nums leading-none">
                  {card.value}
                </div>
                <div className="mt-2 text-[12px] text-slate-500">{card.sub}</div>
              </div>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.color}`}>
                <Icon className="h-5 w-5" />
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-[15px] font-bold text-[#0A3761]">Meest gebruikte Gutscheine</h2>
          <button
            type="button"
            onClick={() => onNavigate('cpn-deals')}
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#FF6600] hover:underline"
          >
            <span>Beheer deals</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {data.topDeals.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <div className="text-[11.5px] font-bold uppercase text-[#C2410C]">
                  {d.brand_name} · {d.discount_badge}
                </div>
                <div className="truncate text-[14px] font-bold text-[#0F172A]">{d.title}</div>
              </div>
              <div className="text-right shrink-0 text-[13px] font-bold text-[#047857] tabular-nums">
                {d.click_count.toLocaleString('nl-NL')} kliks
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
