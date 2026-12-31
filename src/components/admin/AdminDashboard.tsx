import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FileSpreadsheet,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  Link2,
  LogOut,
  Package,
  Settings,
  Store,
  Tag,
  Upload,
} from 'lucide-react';
import { apiRequest, setAdminToken } from '../../lib/api';
import { DealyxLogo } from '../DealyxLogo';
import { AdminLogin } from './AdminLogin';
import { AdminOverview, type DashboardData } from './AdminOverview';
import { CategoriesManager, type AdminCategory } from './CategoriesManager';
import {
  BlogManager,
  CmsPagesManager,
  type AdminBlogPost,
  type AdminCmsPage,
} from './CmsAndBlogManager';
import { CsvImportManager, type ImportJob } from './CsvImportManager';
import { GutscheineBannersManager, type AdminCpnBanner } from './GutscheineBannersManager';
import { GutscheineBrandsManager, type AdminCpnBrand } from './GutscheineBrandsManager';
import { GutscheineCategoriesManager, type AdminCpnCategory } from './GutscheineCategoriesManager';
import { GutscheineCsvImport } from './GutscheineCsvImport';
import { GutscheineDealsManager, type AdminCpnDeal } from './GutscheineDealsManager';
import { GutscheineOverview, type GutscheineDashboardData } from './GutscheineOverview';
import { GutscheinePagesManager, type AdminCpnPage } from './GutscheinePagesManager';
import {
  ProductsManager,
  type AdminMerchant,
  type AdminProduct,
} from './ProductsManager';
import {
  AdminSettings,
  RedirectsManager,
  type RedirectRule,
} from './RedirectsAndSettings';

type AdminTab =
  | 'cmp-overview'
  | 'cmp-categories'
  | 'cmp-products'
  | 'cmp-import'
  | 'cmp-pages'
  | 'cmp-blog'
  | 'cmp-redirects'
  | 'cpn-overview'
  | 'cpn-banners'
  | 'cpn-brands'
  | 'cpn-categories'
  | 'cpn-deals'
  | 'cpn-pages'
  | 'cpn-import'
  | 'cpn-redirects'
  | 'settings';

const TAB_TO_PATH: Record<AdminTab, string> = {
  'cmp-overview': '/admin/comparison',
  'cmp-categories': '/admin/comparison/categories',
  'cmp-products': '/admin/comparison/products',
  'cmp-import': '/admin/comparison/import',
  'cmp-pages': '/admin/comparison/pages',
  'cmp-blog': '/admin/comparison/blog',
  'cmp-redirects': '/admin/comparison/redirects',
  'cpn-overview': '/admin/gutscheine',
  'cpn-banners': '/admin/gutscheine/banners',
  'cpn-brands': '/admin/gutscheine/brands',
  'cpn-categories': '/admin/gutscheine/categories',
  'cpn-deals': '/admin/gutscheine/deals',
  'cpn-pages': '/admin/gutscheine/pages',
  'cpn-import': '/admin/gutscheine/import',
  'cpn-redirects': '/admin/gutscheine/redirects',
  settings: '/admin/settings',
};

function pathToTab(pathname: string): AdminTab {
  if (pathname.startsWith('/admin/gutscheine/banners')) return 'cpn-banners';
  if (pathname.startsWith('/admin/gutscheine/brands')) return 'cpn-brands';
  if (pathname.startsWith('/admin/gutscheine/categories')) return 'cpn-categories';
  if (pathname.startsWith('/admin/gutscheine/deals')) return 'cpn-deals';
  if (pathname.startsWith('/admin/gutscheine/pages')) return 'cpn-pages';
  if (pathname.startsWith('/admin/gutscheine/import')) return 'cpn-import';
  if (pathname.startsWith('/admin/gutscheine/redirects')) return 'cpn-redirects';
  if (pathname.startsWith('/admin/gutscheine')) return 'cpn-overview';
  if (pathname.startsWith('/admin/comparison/categories')) return 'cmp-categories';
  if (pathname.startsWith('/admin/comparison/products')) return 'cmp-products';
  if (pathname.startsWith('/admin/comparison/import')) return 'cmp-import';
  if (pathname.startsWith('/admin/comparison/pages')) return 'cmp-pages';
  if (pathname.startsWith('/admin/comparison/blog')) return 'cmp-blog';
  if (pathname.startsWith('/admin/comparison/redirects')) return 'cmp-redirects';
  if (pathname.startsWith('/admin/settings')) return 'settings';
  return 'cmp-overview';
}

const CMP_NAV: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'cmp-overview', label: 'Overzicht', icon: LayoutDashboard },
  { id: 'cmp-categories', label: 'Categorieën & SEO', icon: FolderTree },
  { id: 'cmp-products', label: 'Producten & Offers', icon: Package },
  { id: 'cmp-import', label: 'Awin CSV Import', icon: FileSpreadsheet },
  { id: 'cmp-pages', label: 'CMS Pagina’s', icon: FileText },
  { id: 'cmp-blog', label: 'Blog & Koopgidsen', icon: BookOpen },
  { id: 'cmp-redirects', label: 'SEO Redirects (308)', icon: Link2 },
];

const CPN_NAV: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'cpn-overview', label: 'Overzicht', icon: LayoutDashboard },
  { id: 'cpn-banners', label: 'Hero & Banners', icon: ImageIcon },
  { id: 'cpn-brands', label: 'Brands / Shops', icon: Store },
  { id: 'cpn-categories', label: 'Coupon Categorieën', icon: FolderTree },
  { id: 'cpn-deals', label: 'Deals & Codes', icon: Tag },
  { id: 'cpn-pages', label: 'Statische pagina’s', icon: FileText },
  { id: 'cpn-import', label: 'Coupon CSV Import', icon: Upload },
  { id: 'cpn-redirects', label: 'SEO Redirects (308)', icon: Link2 },
];

interface AdminDashboardProps {
  onBackToSite: (path?: string) => void;
  onCatalogUpdated: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function AdminDashboard({
  onBackToSite,
  onCatalogUpdated,
  onToast,
}: AdminDashboardProps) {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>(() => pathToTab(window.location.pathname));

  // Part 1 state (cmp_*)
  const [cmpDash, setCmpDash] = useState<DashboardData | null>(null);
  const [cmpCategories, setCmpCategories] = useState<AdminCategory[]>([]);
  const [cmpMerchants, setCmpMerchants] = useState<AdminMerchant[]>([]);
  const [cmpProducts, setCmpProducts] = useState<AdminProduct[]>([]);
  const [cmpPages, setCmpPages] = useState<AdminCmsPage[]>([]);
  const [cmpPosts, setCmpPosts] = useState<AdminBlogPost[]>([]);
  const [cmpJobs, setCmpJobs] = useState<ImportJob[]>([]);
  const [cmpRedirects, setCmpRedirects] = useState<RedirectRule[]>([]);

  // Part 2 state (cpn_*)
  const [cpnDash, setCpnDash] = useState<GutscheineDashboardData | null>(null);
  const [cpnBanners, setCpnBanners] = useState<AdminCpnBanner[]>([]);
  const [cpnBrands, setCpnBrands] = useState<AdminCpnBrand[]>([]);
  const [cpnCategories, setCpnCategories] = useState<AdminCpnCategory[]>([]);
  const [cpnDeals, setCpnDeals] = useState<AdminCpnDeal[]>([]);
  const [cpnPages, setCpnPages] = useState<AdminCpnPage[]>([]);
  const [cpnRedirects, setCpnRedirects] = useState<RedirectRule[]>([]);

  const selectTab = useCallback((tab: AdminTab) => {
    setActiveTab(tab);
    const nextPath = TAB_TO_PATH[tab];
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }, []);

  const loadAllAdminData = useCallback(async () => {
    try {
      const [
        cmpDashRes,
        cmpCatRes,
        cmpMerchRes,
        cmpProdRes,
        cmpPgRes,
        cmpBlogRes,
        cmpJobRes,
        cmpRedirRes,
        cpnDashRes,
        cpnBannerRes,
        cpnBrandRes,
        cpnCatRes,
        cpnDealRes,
        cpnPageRes,
        cpnRedirRes,
      ] = await Promise.all([
        apiRequest<DashboardData>('/api/admin/comparison/dashboard'),
        apiRequest<{ categories: AdminCategory[] }>('/api/admin/comparison/categories'),
        apiRequest<{ merchants: AdminMerchant[] }>('/api/admin/comparison/merchants'),
        apiRequest<{ products: AdminProduct[] }>('/api/admin/comparison/products'),
        apiRequest<{ pages: AdminCmsPage[] }>('/api/admin/comparison/cms-pages'),
        apiRequest<{ posts: AdminBlogPost[] }>('/api/admin/comparison/blog-posts'),
        apiRequest<{ jobs: ImportJob[] }>('/api/admin/comparison/import-jobs'),
        apiRequest<{ redirects: RedirectRule[] }>('/api/admin/redirects?module=comparison'),
        apiRequest<GutscheineDashboardData>('/api/admin/gutscheine/dashboard'),
        apiRequest<{ banners: AdminCpnBanner[] }>('/api/admin/gutscheine/banners'),
        apiRequest<{ brands: AdminCpnBrand[] }>('/api/admin/gutscheine/brands'),
        apiRequest<{ categories: AdminCpnCategory[] }>('/api/admin/gutscheine/categories'),
        apiRequest<{ deals: AdminCpnDeal[] }>('/api/admin/gutscheine/deals'),
        apiRequest<{ pages: AdminCpnPage[] }>('/api/admin/gutscheine/pages'),
        apiRequest<{ redirects: RedirectRule[] }>('/api/admin/redirects?module=coupons'),
      ]);
      setCmpDash(cmpDashRes);
      setCmpCategories(cmpCatRes.categories);
      setCmpMerchants(cmpMerchRes.merchants);
      setCmpProducts(cmpProdRes.products);
      setCmpPages(cmpPgRes.pages);
      setCmpPosts(cmpBlogRes.posts);
      setCmpJobs(cmpJobRes.jobs);
      setCmpRedirects(cmpRedirRes.redirects);

      setCpnDash(cpnDashRes);
      setCpnBanners(cpnBannerRes.banners);
      setCpnBrands(cpnBrandRes.brands);
      setCpnCategories(cpnCatRes.categories);
      setCpnDeals(cpnDealRes.deals);
      setCpnPages(cpnPageRes.pages);
      setCpnRedirects(cpnRedirRes.redirects);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Kon beheergegevens niet laden.');
    }
  }, [onToast]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadAllAdminData(), onCatalogUpdated()]);
  }, [loadAllAdminData, onCatalogUpdated]);

  useEffect(() => {
    const onPop = () => setActiveTab(pathToTab(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    apiRequest<{ authenticated: boolean; needsSetup: boolean; user: { username: string; role: string } | null }>(
      '/api/admin/session',
    )
      .then((res) => {
        setAuthenticated(res.authenticated);
        setNeedsSetup(res.needsSetup);
        setUser(res.user);
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (authenticated) void loadAllAdminData();
  }, [authenticated, loadAllAdminData]);

  const handleLogout = async () => {
    await apiRequest('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
    setAdminToken(null);
    setAuthenticated(false);
    setUser(null);
    onToast('Uitgelogd uit het admin portaal.');
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-[15px] font-semibold text-[#0A3761]">
        Beheeromgeving laden...
      </div>
    );
  }

  if (!authenticated || !user) {
    return (
      <AdminLogin
        needsSetup={needsSetup}
        onAuthenticated={(u) => {
          setUser(u);
          setNeedsSetup(false);
          setAuthenticated(true);
        }}
        onBackToSite={() => onBackToSite('/')}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8FAFC]">
      {/* Dual-Workspace Sidebar */}
      <aside className="w-full lg:w-[272px] shrink-0 bg-[#0A3761] text-white flex flex-col">
        <div className="px-5 py-4 lg:py-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div>
            <DealyxLogo dark size="sm" />
            <div className="mt-1.5 text-[11.5px] font-semibold text-white/75">
              Admin Portaal · <strong className="text-white">{user.username}</strong>
            </div>
          </div>
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => onBackToSite('/kortingscode')}
              className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11.5px] font-bold text-[#10B981] hover:bg-white/20"
            >
              Dealyx
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white/85 hover:bg-white/20"
              aria-label="Uitloggen"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-x-auto lg:overflow-y-auto px-3 py-4 space-y-5">
          {/* Workspace 1: Price Comparison */}
          <div>
            <div className="px-3 mb-1.5 text-[10.5px] font-extrabold uppercase tracking-widest text-white/50">
              1. Price Comparison (/)
            </div>
            <div className="flex lg:flex-col gap-1">
              {CMP_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 text-left ${
                      active ? 'bg-[#FF6600] text-white shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Workspace 2: Dealyx / Coupons */}
          <div>
            <div className="px-3 mb-1.5 text-[10.5px] font-extrabold uppercase tracking-widest text-[#10B981]">
              2. Dealyx (/kortingscode)
            </div>
            <div className="flex lg:flex-col gap-1">
              {CPN_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 text-left ${
                      active ? 'bg-[#10B981] text-white shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shared Settings */}
          <div className="pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => selectTab('settings')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap text-left ${
                activeTab === 'settings' ? 'bg-white/20 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span>Instellingen &amp; Wachtwoord</span>
            </button>
          </div>
        </nav>

        <div className="hidden lg:flex flex-col gap-2 p-4 border-t border-white/10 text-[12.5px]">
          <button
            type="button"
            onClick={() => onBackToSite('/')}
            className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 font-semibold text-white hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Open Vergelijker (/)</span>
          </button>
          <button
            type="button"
            onClick={() => onBackToSite('/kortingscode')}
            className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 font-semibold text-[#10B981] hover:bg-white/20"
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Open Dealyx (/kortingscode)</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-3 py-2 font-semibold text-white/75 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Uitloggen</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 p-5 sm:p-8 max-w-[1280px]">
        {/* Part 1: Comparison Views */}
        {activeTab === 'cmp-overview' && cmpDash && (
          <AdminOverview data={cmpDash} onNavigate={(t) => selectTab(t as AdminTab)} />
        )}
        {activeTab === 'cmp-categories' && (
          <CategoriesManager categories={cmpCategories} onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'cmp-products' && (
          <ProductsManager
            products={cmpProducts}
            categories={cmpCategories}
            merchants={cmpMerchants}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {activeTab === 'cmp-import' && (
          <CsvImportManager categories={cmpCategories} jobs={cmpJobs} onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'cmp-pages' && (
          <CmsPagesManager pages={cmpPages} onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'cmp-blog' && (
          <BlogManager
            posts={cmpPosts}
            categories={cmpCategories}
            products={cmpProducts}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {activeTab === 'cmp-redirects' && (
          <RedirectsManager
            redirects={cmpRedirects}
            moduleLabel="Price Comparison"
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}

        {/* Part 2: Dealyx / Coupons Views */}
        {activeTab === 'cpn-overview' && cpnDash && (
          <GutscheineOverview data={cpnDash} onNavigate={(t) => selectTab(t as AdminTab)} />
        )}
        {activeTab === 'cpn-banners' && (
          <GutscheineBannersManager
            banners={cpnBanners}
            brands={cpnBrands}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {activeTab === 'cpn-brands' && (
          <GutscheineBrandsManager brands={cpnBrands} onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'cpn-categories' && (
          <GutscheineCategoriesManager categories={cpnCategories} onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'cpn-deals' && (
          <GutscheineDealsManager
            deals={cpnDeals}
            brands={cpnBrands}
            categories={cpnCategories}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {activeTab === 'cpn-pages' && (
          <GutscheinePagesManager pages={cpnPages} onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'cpn-import' && (
          <GutscheineCsvImport onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'cpn-redirects' && (
          <RedirectsManager
            redirects={cpnRedirects}
            moduleLabel="Gutscheine / Coupons"
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}

        {activeTab === 'settings' && (
          <AdminSettings username={user.username} onToast={onToast} />
        )}
      </div>
    </div>
  );
}
