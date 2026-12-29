import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FileSpreadsheet,
  FileText,
  FolderTree,
  LayoutDashboard,
  Link2,
  LogOut,
  Package,
  Settings,
  Tag,
} from 'lucide-react';
import { BrandLogo } from '../Header';
import { apiRequest, setAdminToken } from '../../lib/api';
import { AdminLogin } from './AdminLogin';
import { AdminOverview, type DashboardData } from './AdminOverview';
import { CategoriesManager, type AdminCategory } from './CategoriesManager';
import {
  BlogManager,
  CmsPagesManager,
  type AdminBlogPost,
  type AdminCmsPage,
} from './CmsAndBlogManager';
import { CouponsManager, type AdminCoupon } from './CouponsManager';
import { CsvImportManager, type ImportJob } from './CsvImportManager';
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
  | 'overview'
  | 'categories'
  | 'products'
  | 'import'
  | 'coupons'
  | 'pages'
  | 'blog'
  | 'redirects'
  | 'settings';

interface AdminDashboardProps {
  onBackToSite: () => void;
  onCatalogUpdated: () => Promise<void>;
  onToast: (msg: string) => void;
}

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overzicht', icon: LayoutDashboard },
  { id: 'categories', label: 'Categorieën & SEO', icon: FolderTree },
  { id: 'products', label: 'Producten & Offers', icon: Package },
  { id: 'import', label: 'CSV Import (Awin)', icon: FileSpreadsheet },
  { id: 'coupons', label: 'Kortingscodes', icon: Tag },
  { id: 'pages', label: 'CMS Pagina’s', icon: FileText },
  { id: 'blog', label: 'Blog & Koopgidsen', icon: BookOpen },
  { id: 'redirects', label: 'SEO Redirects (308)', icon: Link2 },
  { id: 'settings', label: 'Instellingen', icon: Settings },
];

export function AdminDashboard({
  onBackToSite,
  onCatalogUpdated,
  onToast,
}: AdminDashboardProps) {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [merchants, setMerchants] = useState<AdminMerchant[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [pages, setPages] = useState<AdminCmsPage[]>([]);
  const [posts, setPosts] = useState<AdminBlogPost[]>([]);
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [redirects, setRedirects] = useState<RedirectRule[]>([]);

  const loadAllAdminData = useCallback(async () => {
    try {
      const [dashRes, catRes, merchRes, prodRes, cpnRes, pgRes, blogRes, jobRes, redirRes] =
        await Promise.all([
          apiRequest<DashboardData>('/api/admin/dashboard'),
          apiRequest<{ categories: AdminCategory[] }>('/api/admin/categories'),
          apiRequest<{ merchants: AdminMerchant[] }>('/api/admin/merchants'),
          apiRequest<{ products: AdminProduct[] }>('/api/admin/products'),
          apiRequest<{ coupons: AdminCoupon[] }>('/api/admin/coupons'),
          apiRequest<{ pages: AdminCmsPage[] }>('/api/admin/cms-pages'),
          apiRequest<{ posts: AdminBlogPost[] }>('/api/admin/blog-posts'),
          apiRequest<{ jobs: ImportJob[] }>('/api/admin/import-jobs'),
          apiRequest<{ redirects: RedirectRule[] }>('/api/admin/redirects'),
        ]);
      setDashboard(dashRes);
      setCategories(catRes.categories);
      setMerchants(merchRes.merchants);
      setProducts(prodRes.products);
      setCoupons(cpnRes.coupons);
      setPages(pgRes.pages);
      setPosts(blogRes.posts);
      setJobs(jobRes.jobs);
      setRedirects(redirRes.redirects);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Kon beheergegevens niet laden.');
    }
  }, [onToast]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadAllAdminData(), onCatalogUpdated()]);
  }, [loadAllAdminData, onCatalogUpdated]);

  useEffect(() => {
    apiRequest<{ authenticated: boolean; needsSetup: boolean; user: { username: string; role: string } | null }>(
      '/api/admin/session',
    )
      .then((res) => {
        setAuthenticated(res.authenticated);
        setNeedsSetup(res.needsSetup);
        setUser(res.user);
      })
      .catch(() => {
        setAuthenticated(false);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (authenticated) {
      void loadAllAdminData();
    }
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
        onBackToSite={onBackToSite}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8FAFC]">
      {/* Sidebar */}
      <aside className="w-full lg:w-[260px] shrink-0 bg-[#0A3761] text-white flex flex-col">
        <div className="px-5 py-5 border-b border-white/10">
          <button type="button" onClick={onBackToSite} className="text-left focus-visible:outline-white rounded">
            <BrandLogo />
          </button>
          <div className="mt-3 text-[12px] text-white/70">
            Ingelogd als <strong className="text-white">{user.username}</strong>
          </div>
        </div>

        <nav className="flex-1 overflow-x-auto lg:overflow-y-auto px-3 py-4 flex lg:flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 text-left ${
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
        </nav>

        <div className="hidden lg:flex flex-col gap-2 p-4 border-t border-white/10">
          <button
            type="button"
            onClick={onBackToSite}
            className="flex items-center gap-2 rounded-lg bg-white/10 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-white/20"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Bekijk storefront</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-semibold text-white/80 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Uitloggen</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 p-5 sm:p-8 max-w-[1280px]">
        <div className="flex lg:hidden items-center justify-between mb-5">
          <button type="button" onClick={onBackToSite} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0A3761]">
            <ArrowLeft className="h-4 w-4" />
            <span>Storefront</span>
          </button>
          <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-rose-600">
            <LogOut className="h-4 w-4" />
            <span>Uitloggen</span>
          </button>
        </div>

        {activeTab === 'overview' && dashboard && (
          <AdminOverview data={dashboard} onNavigate={(t) => setActiveTab(t as AdminTab)} />
        )}
        {activeTab === 'categories' && (
          <CategoriesManager categories={categories} onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'products' && (
          <ProductsManager
            products={products}
            categories={categories}
            merchants={merchants}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {activeTab === 'import' && (
          <CsvImportManager categories={categories} jobs={jobs} onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'coupons' && (
          <CouponsManager
            coupons={coupons}
            merchants={merchants}
            categories={categories}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {activeTab === 'pages' && (
          <CmsPagesManager pages={pages} onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'blog' && (
          <BlogManager
            posts={posts}
            categories={categories}
            products={products}
            onRefresh={refreshAll}
            onToast={onToast}
          />
        )}
        {activeTab === 'redirects' && (
          <RedirectsManager redirects={redirects} onRefresh={refreshAll} onToast={onToast} />
        )}
        {activeTab === 'settings' && (
          <AdminSettings username={user.username} onToast={onToast} />
        )}
      </div>
    </div>
  );
}
