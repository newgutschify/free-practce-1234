import { useCallback, useEffect, useMemo, useState } from 'react';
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
  Users,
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
import { UsersManager, type AdminRole, type AdminUserItem } from './UsersManager';

type AdminTab =
  | 'cmp-overview'
  | 'cmp-categories'
  | 'cmp-products'
  | 'cmp-import'
  | 'cmp-redirects'
  | 'cpn-overview'
  | 'cpn-banners'
  | 'cpn-brands'
  | 'cpn-categories'
  | 'cpn-deals'
  | 'cpn-pages'
  | 'cpn-import'
  | 'cpn-redirects'
  | 'cmp-blog'
  | 'cmp-pages'
  | 'users'
  | 'settings';

const TAB_TO_PATH: Record<AdminTab, string> = {
  'cmp-overview': '/admin/comparison',
  'cmp-categories': '/admin/comparison/categories',
  'cmp-products': '/admin/comparison/products',
  'cmp-import': '/admin/comparison/import',
  'cmp-redirects': '/admin/comparison/redirects',
  'cpn-overview': '/admin/gutscheine',
  'cpn-banners': '/admin/gutscheine/banners',
  'cpn-brands': '/admin/gutscheine/brands',
  'cpn-categories': '/admin/gutscheine/categories',
  'cpn-deals': '/admin/gutscheine/deals',
  'cpn-pages': '/admin/gutscheine/pages',
  'cpn-import': '/admin/gutscheine/import',
  'cpn-redirects': '/admin/gutscheine/redirects',
  'cmp-blog': '/admin/comparison/blog',
  'cmp-pages': '/admin/comparison/pages',
  users: '/admin/users',
  settings: '/admin/settings',
};

function pathToTab(pathname: string): AdminTab {
  if (pathname.startsWith('/admin/users')) return 'users';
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

function normalizeRole(role?: string): AdminRole {
  if (role === 'part1_admin' || role === 'part2_admin' || role === 'super_admin') return role;
  return 'super_admin';
}

const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Volledige admin',
  part1_admin: 'Deel 1: Prijsvergelijker',
  part2_admin: 'Deel 2: Kortingscodes',
};

const CMP_NAV: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'cmp-overview', label: 'Overzicht', icon: LayoutDashboard },
  { id: 'cmp-categories', label: 'Categorieën & SEO', icon: FolderTree },
  { id: 'cmp-products', label: 'Producten & Offers', icon: Package },
  { id: 'cmp-import', label: 'Awin CSV Import', icon: FileSpreadsheet },
  { id: 'cmp-redirects', label: 'SEO Redirects (308)', icon: Link2 },
];

const CPN_NAV: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'cpn-overview', label: 'Overzicht', icon: LayoutDashboard },
  { id: 'cpn-banners', label: 'Hero & Banners', icon: ImageIcon },
  { id: 'cpn-brands', label: 'Brands / Shops', icon: Store },
  { id: 'cpn-categories', label: 'Coupon Categorieën', icon: FolderTree },
  { id: 'cpn-deals', label: 'Deals & Codes', icon: Tag },
  { id: 'cpn-pages', label: 'Hub-pagina’s (Deel 2)', icon: FileText },
  { id: 'cpn-import', label: 'Coupon CSV Import', icon: Upload },
  { id: 'cpn-redirects', label: 'SEO Redirects (308)', icon: Link2 },
];

const SHARED_NAV: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'cmp-blog', label: 'Blog & Bespaartips', icon: BookOpen },
  { id: 'cmp-pages', label: 'Over ons, Contact & Juridisch', icon: FileText },
];

const CMP_TABS = new Set<AdminTab>(CMP_NAV.map((n) => n.id));
const CPN_TABS = new Set<AdminTab>(CPN_NAV.map((n) => n.id));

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
  const [user, setUser] = useState<{ username: string; display_name?: string; role: string } | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>(() => pathToTab(window.location.pathname));

  // Part 1 state (cmp_*)
  const [cmpDash, setCmpDash] = useState<DashboardData | null>(null);
  const [cmpCategories, setCmpCategories] = useState<AdminCategory[]>([]);
  const [cmpMerchants, setCmpMerchants] = useState<AdminMerchant[]>([]);
  const [cmpProducts, setCmpProducts] = useState<AdminProduct[]>([]);
  const [cmpJobs, setCmpJobs] = useState<ImportJob[]>([]);
  const [cmpRedirects, setCmpRedirects] = useState<RedirectRule[]>([]);

  // Shared Dealyx.nl state
  const [cmpPages, setCmpPages] = useState<AdminCmsPage[]>([]);
  const [cmpPosts, setCmpPosts] = useState<AdminBlogPost[]>([]);

  // Part 2 state (cpn_*)
  const [cpnDash, setCpnDash] = useState<GutscheineDashboardData | null>(null);
  const [cpnBanners, setCpnBanners] = useState<AdminCpnBanner[]>([]);
  const [cpnBrands, setCpnBrands] = useState<AdminCpnBrand[]>([]);
  const [cpnCategories, setCpnCategories] = useState<AdminCpnCategory[]>([]);
  const [cpnDeals, setCpnDeals] = useState<AdminCpnDeal[]>([]);
  const [cpnPages, setCpnPages] = useState<AdminCpnPage[]>([]);
  const [cpnRedirects, setCpnRedirects] = useState<RedirectRule[]>([]);

  // Super Admin Users state
  const [adminUsers, setAdminUsers] = useState<AdminUserItem[]>([]);

  const role = normalizeRole(user?.role);
  const isSuperAdmin = role === 'super_admin';
  const canAccessPart1 = isSuperAdmin || role === 'part1_admin';
  const canAccessPart2 = isSuperAdmin || role === 'part2_admin';

  const isTabAllowed = useCallback(
    (tab: AdminTab, targetRole: AdminRole): boolean => {
      if (tab === 'users') return targetRole === 'super_admin';
      if (CMP_TABS.has(tab)) return targetRole === 'super_admin' || targetRole === 'part1_admin';
      if (CPN_TABS.has(tab)) return targetRole === 'super_admin' || targetRole === 'part2_admin';
      return true; // shared blog, shared legal pages, settings
    },
    [],
  );

  const allowedLandingTab = useMemo<AdminTab>(
    () => (canAccessPart1 ? 'cmp-overview' : 'cpn-overview'),
    [canAccessPart1],
  );

  const selectTab = useCallback((tab: AdminTab) => {
    setActiveTab(tab);
    const nextPath = TAB_TO_PATH[tab];
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }, []);

  // Redirect to permitted tab whenever user role resolves or tab changes
  useEffect(() => {
    if (!authenticated || !user) return;
    if (!isTabAllowed(activeTab, role)) {
      selectTab(allowedLandingTab);
    }
  }, [authenticated, user, role, activeTab, isTabAllowed, allowedLandingTab, selectTab]);

  const loadAllAdminData = useCallback(async () => {
    if (!user) return;
    const currentRole = normalizeRole(user.role);
    const allowP1 = currentRole === 'super_admin' || currentRole === 'part1_admin';
    const allowP2 = currentRole === 'super_admin' || currentRole === 'part2_admin';
    const allowUsers = currentRole === 'super_admin';

    try {
      const tasks: Promise<void>[] = [
        // Shared pages & blog (all authenticated roles)
        apiRequest<{ pages: AdminCmsPage[] }>('/api/admin/comparison/cms-pages').then((r) =>
          setCmpPages(r.pages),
        ),
        apiRequest<{ posts: AdminBlogPost[] }>('/api/admin/comparison/blog-posts').then((r) =>
          setCmpPosts(r.posts),
        ),
      ];

      if (allowP1) {
        tasks.push(
          apiRequest<DashboardData>('/api/admin/comparison/dashboard').then(setCmpDash),
          apiRequest<{ categories: AdminCategory[] }>('/api/admin/comparison/categories').then(
            (r) => setCmpCategories(r.categories),
          ),
          apiRequest<{ merchants: AdminMerchant[] }>('/api/admin/comparison/merchants').then((r) =>
            setCmpMerchants(r.merchants),
          ),
          apiRequest<{ products: AdminProduct[] }>('/api/admin/comparison/products').then((r) =>
            setCmpProducts(r.products),
          ),
          apiRequest<{ jobs: ImportJob[] }>('/api/admin/comparison/import-jobs').then((r) =>
            setCmpJobs(r.jobs),
          ),
          apiRequest<{ redirects: RedirectRule[] }>(
            '/api/admin/redirects?module=comparison',
          ).then((r) => setCmpRedirects(r.redirects)),
        );
      } else {
        setCmpDash(null);
        setCmpCategories([]);
        setCmpMerchants([]);
        setCmpProducts([]);
        setCmpJobs([]);
        setCmpRedirects([]);
      }

      if (allowP2) {
        tasks.push(
          apiRequest<GutscheineDashboardData>('/api/admin/gutscheine/dashboard').then(setCpnDash),
          apiRequest<{ banners: AdminCpnBanner[] }>('/api/admin/gutscheine/banners').then((r) =>
            setCpnBanners(r.banners),
          ),
          apiRequest<{ brands: AdminCpnBrand[] }>('/api/admin/gutscheine/brands').then((r) =>
            setCpnBrands(r.brands),
          ),
          apiRequest<{ categories: AdminCpnCategory[] }>('/api/admin/gutscheine/categories').then(
            (r) => setCpnCategories(r.categories),
          ),
          apiRequest<{ deals: AdminCpnDeal[] }>('/api/admin/gutscheine/deals').then((r) =>
            setCpnDeals(r.deals),
          ),
          apiRequest<{ pages: AdminCpnPage[] }>('/api/admin/gutscheine/pages').then((r) =>
            setCpnPages(r.pages),
          ),
          apiRequest<{ redirects: RedirectRule[] }>('/api/admin/redirects?module=coupons').then(
            (r) => setCpnRedirects(r.redirects),
          ),
        );
      } else {
        setCpnDash(null);
        setCpnBanners([]);
        setCpnBrands([]);
        setCpnCategories([]);
        setCpnDeals([]);
        setCpnPages([]);
        setCpnRedirects([]);
      }

      if (allowUsers) {
        tasks.push(
          apiRequest<{ users: AdminUserItem[] }>('/api/admin/users').then((r) =>
            setAdminUsers(r.users),
          ),
        );
      } else {
        setAdminUsers([]);
      }

      await Promise.all(tasks);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Kon beheergegevens niet laden.');
    }
  }, [user, onToast]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadAllAdminData(), onCatalogUpdated()]);
  }, [loadAllAdminData, onCatalogUpdated]);

  useEffect(() => {
    const onPop = () => setActiveTab(pathToTab(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    apiRequest<{
      authenticated: boolean;
      needsSetup: boolean;
      user: { username: string; display_name?: string; role: string } | null;
    }>('/api/admin/session')
      .then((res) => {
        setAuthenticated(res.authenticated);
        setNeedsSetup(res.needsSetup);
        setUser(res.user);
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (authenticated && user) void loadAllAdminData();
  }, [authenticated, user, loadAllAdminData]);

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
      {/* Role-Aware Sidebar */}
      <aside className="w-full lg:w-[276px] shrink-0 bg-[#0A3761] text-white flex flex-col">
        <div className="px-5 py-4 lg:py-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <DealyxLogo dark size="sm" />
            <div className="mt-1.5 text-[11.5px] font-semibold text-white/75 truncate">
              <strong className="text-white">{user.display_name || user.username}</strong>
            </div>
            <div className="mt-0.5 inline-flex rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FDBA74]">
              {ROLE_LABELS[role]}
            </div>
          </div>
          <div className="flex lg:hidden items-center gap-2">
            {canAccessPart2 && (
              <button
                type="button"
                onClick={() => onBackToSite('/kortingscode')}
                className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11.5px] font-bold text-[#10B981] hover:bg-white/20"
              >
                Dealyx
              </button>
            )}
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
          {canAccessPart1 && (
            <div>
              <div className="px-3 mb-1.5 text-[10.5px] font-extrabold uppercase tracking-widest text-white/50">
                1. Prijsvergelijker (/)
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
                        active
                          ? 'bg-[#FF6600] text-white shadow-sm'
                          : 'text-white/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Workspace 2: Dealyx / Coupons */}
          {canAccessPart2 && (
            <div>
              <div className="px-3 mb-1.5 text-[10.5px] font-extrabold uppercase tracking-widest text-[#10B981]">
                2. Kortingscodes (/kortingscode)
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
                        active
                          ? 'bg-[#10B981] text-white shadow-sm'
                          : 'text-white/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Unified Shared Content (Single source for whole site) */}
          <div>
            <div className="px-3 mb-1.5 text-[10.5px] font-extrabold uppercase tracking-widest text-sky-300/80">
              Gedeeld (Dealyx.nl)
            </div>
            <div className="flex lg:flex-col gap-1">
              {SHARED_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 text-left ${
                      active
                        ? 'bg-sky-500 text-white shadow-sm'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* System / Users / Settings */}
          <div className="pt-2 border-t border-white/10 space-y-1">
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => selectTab('users')}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap text-left ${
                  activeTab === 'users'
                    ? 'bg-white/20 text-white'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Users className="h-4 w-4 shrink-0" />
                <span>Gebruikers &amp; Rollen</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => selectTab('settings')}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap text-left ${
                activeTab === 'settings'
                  ? 'bg-white/20 text-white'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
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
        {canAccessPart1 && activeTab === 'cmp-overview' && cmpDash && (
          <AdminOverview data={cmpDash} onNavigate={(t) => selectTab(t as AdminTab)} />
        )}
        {canAccessPart1 && activeTab === 'cmp-categories' && (
          <CategoriesManager categories={cmpCategories} onRefresh={refreshAll} onToast={onToast} />
        )}
        {canAccessPart1 && activeTab === 'cmp-products' && (
          <ProductsManager
            products={cmpProducts}
            categories={cmpCategories}
            merchants={cmpMerchants}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {canAccessPart1 && activeTab === 'cmp-import' && (
          <CsvImportManager
            categories={cmpCategories}
            jobs={cmpJobs}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {canAccessPart1 && activeTab === 'cmp-redirects' && (
          <RedirectsManager
            redirects={cmpRedirects}
            moduleLabel="Price Comparison"
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}

        {/* Part 2: Dealyx / Coupons Views */}
        {canAccessPart2 && activeTab === 'cpn-overview' && cpnDash && (
          <GutscheineOverview data={cpnDash} onNavigate={(t) => selectTab(t as AdminTab)} />
        )}
        {canAccessPart2 && activeTab === 'cpn-banners' && (
          <GutscheineBannersManager
            banners={cpnBanners}
            brands={cpnBrands}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {canAccessPart2 && activeTab === 'cpn-brands' && (
          <GutscheineBrandsManager brands={cpnBrands} onRefresh={refreshAll} onToast={onToast} />
        )}
        {canAccessPart2 && activeTab === 'cpn-categories' && (
          <GutscheineCategoriesManager
            categories={cpnCategories}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {canAccessPart2 && activeTab === 'cpn-deals' && (
          <GutscheineDealsManager
            deals={cpnDeals}
            brands={cpnBrands}
            categories={cpnCategories}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {canAccessPart2 && activeTab === 'cpn-pages' && (
          <GutscheinePagesManager pages={cpnPages} onRefresh={refreshAll} onToast={onToast} />
        )}
        {canAccessPart2 && activeTab === 'cpn-import' && (
          <GutscheineCsvImport onRefresh={refreshAll} onToast={onToast} />
        )}
        {canAccessPart2 && activeTab === 'cpn-redirects' && (
          <RedirectsManager
            redirects={cpnRedirects}
            moduleLabel="Kortingscodes"
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}

        {/* Shared Dealyx.nl Views */}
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

        {/* Super Admin Users */}
        {isSuperAdmin && activeTab === 'users' && (
          <UsersManager
            users={adminUsers}
            currentUsername={user.username}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}

        {activeTab === 'settings' && (
          <AdminSettings
            username={user.display_name || user.username}
            isSuperAdmin={isSuperAdmin}
            onToast={onToast}
          />
        )}
      </div>
    </div>
  );
}
