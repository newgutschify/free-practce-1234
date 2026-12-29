import {
  ArrowUpRight,
  FileSpreadsheet,
  FileText,
  FolderTree,
  MousePointerClick,
  Package,
  Store,
  Tag,
  TrendingDown,
} from 'lucide-react';
import { formatEur } from '../../lib/api';

export interface DashboardData {
  kpis: {
    totalProducts: number;
    publishedProducts: number;
    activeOffers: number;
    verifiedCoupons: number;
    totalCategories: number;
    draftBlogs: number;
    draftPages: number;
    totalClicks: number;
    slugRedirects: number;
  };
  recentImports: {
    id: string;
    file_name: string;
    network_name: string;
    total_rows: number;
    inserted_count: number;
    updated_count: number;
    error_count: number;
    created_at: string;
  }[];
  topDrops: {
    id: string;
    title_nl: string;
    brand: string;
    lowest_price_eur: number;
    original_price_eur: number;
    drop_percent: number;
    store_count: number;
  }[];
}

interface AdminOverviewProps {
  data: DashboardData;
  onNavigate: (tab: string) => void;
}

export function AdminOverview({ data, onNavigate }: AdminOverviewProps) {
  const { kpis } = data;

  const cards = [
    { label: 'Producten', value: kpis.totalProducts, sub: `${kpis.publishedProducts} gepubliceerd`, icon: Package, tab: 'products', color: 'text-[#0A3761] bg-[#F0F4F8]' },
    { label: 'Actieve winkelaanbiedingen', value: kpis.activeOffers, sub: 'Meerdere winkels per product', icon: Store, tab: 'products', color: 'text-[#047857] bg-[#ECFDF5]' },
    { label: 'Geverifieerde coupons', value: kpis.verifiedCoupons, sub: 'Actief in etalage', icon: Tag, tab: 'coupons', color: 'text-[#C2410C] bg-[#FFF4EC]' },
    { label: 'Categorieën & subs', value: kpis.totalCategories, sub: `${kpis.slugRedirects} SEO 308 redirects`, icon: FolderTree, tab: 'categories', color: 'text-[#0A3761] bg-sky-50' },
    { label: 'Concept blogs & pagina’s', value: kpis.draftBlogs + kpis.draftPages, sub: `${kpis.draftBlogs} blogs · ${kpis.draftPages} pagina’s`, icon: FileText, tab: 'blog', color: 'text-indigo-700 bg-indigo-50' },
    { label: 'Affiliate kliks (/go)', value: kpis.totalClicks, sub: 'Gelogd via /go/[offerId]', icon: MousePointerClick, tab: 'redirects', color: 'text-[#047857] bg-[#ECFDF5]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
            Dashboard Overzicht
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Direct inzicht in catalogus, prijsdalingen, kortingscodes, CSV-imports en SEO-status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('import')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0A3761] hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#FF6600]" />
            <span>CSV Importeren</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-3.5 py-2 text-[13px] font-bold text-white hover:bg-[#E55B00]"
          >
            <Package className="h-4 w-4" />
            <span>Nieuw product</span>
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.tab)}
              className="group flex items-start justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-all hover:border-[#0A3761]/30 hover:shadow-md"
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

      {/* Two-column summary panels */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Top price drops */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="inline-flex items-center gap-2 text-[15px] font-bold text-[#0A3761]">
              <TrendingDown className="h-4 w-4 text-[#10B981]" />
              <span>Grootste prijsdalingen</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#FF6600] hover:underline"
            >
              <span>Beheer producten</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {data.topDrops.map((prod) => (
              <div key={prod.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {prod.brand}
                  </div>
                  <div className="truncate text-[14px] font-bold text-[#0F172A]">{prod.title_nl}</div>
                  <div className="text-[12px] text-slate-500 tabular-nums">
                    {prod.store_count} winkels vergeleken
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[15px] font-extrabold text-[#0A3761] tabular-nums">
                    {formatEur(prod.lowest_price_eur)}
                  </div>
                  <div className="text-[12px] font-bold text-[#047857] tabular-nums">
                    -{prod.drop_percent}% t.o.v. {formatEur(prod.original_price_eur)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent CSV Imports */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="inline-flex items-center gap-2 text-[15px] font-bold text-[#0A3761]">
              <FileSpreadsheet className="h-4 w-4 text-[#FF6600]" />
              <span>Recente CSV-imports</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('import')}
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#FF6600] hover:underline"
            >
              <span>Nieuwe import</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {data.recentImports.length === 0 ? (
              <div className="p-6 text-center text-[13.5px] text-slate-500">
                Nog geen CSV-imports uitgevoerd.
              </div>
            ) : (
              data.recentImports.map((job) => (
                <div key={job.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-bold text-[#0F172A]">{job.file_name}</div>
                    <div className="text-[12px] text-slate-500">
                      {job.network_name.toUpperCase()} · {new Date(job.created_at).toLocaleDateString('nl-NL')}
                    </div>
                  </div>
                  <div className="text-right shrink-0 text-[12px] tabular-nums">
                    <div className="font-bold text-[#047857]">
                      +{job.inserted_count} nieuw · {job.updated_count} bijgewerkt
                    </div>
                    <div className={job.error_count > 0 ? 'text-rose-600 font-semibold' : 'text-slate-400'}>
                      {job.error_count} fouten
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
