import { FormEvent, useMemo, useState } from 'react';
import { Pencil, Plus, Search, ShieldCheck, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AdminCpnBrand } from './GutscheineBrandsManager';
import type { AdminCpnCategory } from './GutscheineCategoriesManager';

export interface AdminCpnDeal {
  id: string;
  brand_id: string;
  brand_name: string;
  category_ids: string[];
  deal_type: 'code' | 'deal';
  title: string;
  description: string;
  code: string | null;
  discount_badge: string;
  min_spend_eur: number | null;
  affiliate_url: string;
  verified_at: string | null;
  expires_at: string | null;
  is_exclusive: boolean;
  is_featured: boolean;
  is_active: boolean;
  is_expired?: boolean;
  priority: number;
  click_count: number;
  terms: string[];
}

export function GutscheineDealsManager({
  deals,
  brands,
  categories,
  onRefresh,
  onToast,
}: {
  deals: AdminCpnDeal[];
  brands: AdminCpnBrand[];
  categories: AdminCpnCategory[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCpnDeal | null>(null);
  const [brandId, setBrandId] = useState('');
  const [catIds, setCatIds] = useState<string[]>([]);
  const [dealType, setDealType] = useState<'code' | 'deal'>('code');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [badge, setBadge] = useState('');
  const [minSpend, setMinSpend] = useState('');
  const [affiliateUrl, setAffiliateUrl] = useState('https://');
  const [expiresAt, setExpiresAt] = useState('');
  const [verified, setVerified] = useState(true);
  const [isExclusive, setIsExclusive] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [priority, setPriority] = useState(10);
  const [search, setSearch] = useState('');
  const [filterBrandId, setFilterBrandId] = useState('ALL');

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deals.filter((d) => {
      if (filterBrandId !== 'ALL' && d.brand_id !== filterBrandId) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.brand_name.toLowerCase().includes(q) ||
        d.discount_badge.toLowerCase().includes(q) ||
        (d.code ?? '').toLowerCase().includes(q)
      );
    });
  }, [deals, search, filterBrandId]);

  const openNew = () => {
    setEditing(null);
    setBrandId(brands[0]?.id ?? '');
    setCatIds([]);
    setDealType('code');
    setTitle('');
    setDescription('');
    setCode('');
    setBadge('10% RABATT');
    setMinSpend('');
    setAffiliateUrl(brands[0]?.affiliate_url ?? 'https://');
    setExpiresAt('');
    setVerified(true);
    setIsExclusive(false);
    setIsFeatured(false);
    setIsActive(true);
    setPriority(10);
    setFormOpen(true);
  };

  const openEdit = (d: AdminCpnDeal) => {
    setEditing(d);
    setBrandId(d.brand_id);
    setCatIds(d.category_ids);
    setDealType(d.deal_type);
    setTitle(d.title);
    setDescription(d.description);
    setCode(d.code ?? '');
    setBadge(d.discount_badge);
    setMinSpend(d.min_spend_eur !== null ? String(d.min_spend_eur) : '');
    setAffiliateUrl(d.affiliate_url);
    setExpiresAt(d.expires_at ?? '');
    setVerified(Boolean(d.verified_at));
    setIsExclusive(d.is_exclusive);
    setIsFeatured(d.is_featured);
    setIsActive(d.is_active);
    setPriority(d.priority);
    setFormOpen(true);
  };

  const toggleCat = (id: string) => {
    setCatIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        brand_id: brandId,
        category_ids: catIds,
        deal_type: dealType,
        title,
        description,
        code: dealType === 'code' ? code || null : null,
        discount_badge: badge,
        min_spend_eur: minSpend.trim() ? Number(minSpend) : null,
        affiliate_url: affiliateUrl,
        verified,
        expires_at: expiresAt || null,
        is_exclusive: isExclusive,
        is_featured: isFeatured,
        is_active: isActive,
        priority,
        terms: editing?.terms ?? [],
      };
      if (editing) {
        await apiRequest(`/api/admin/gutscheine/deals/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('Deal bijgewerkt.');
      } else {
        await apiRequest('/api/admin/gutscheine/deals', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Nieuwe deal aangemaakt.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Opslaan mislukt.');
    }
  };

  const handleDelete = async (d: AdminCpnDeal) => {
    try {
      await apiRequest(`/api/admin/gutscheine/deals/${d.id}`, { method: 'DELETE' });
      onToast('Deal verwijderd.');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Verwijderen mislukt.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
            Coupon &amp; Deals Manager (cpn_deals)
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Beheer codes, directe deals, exclusiviteit, verificatiestatus en prioriteit.
          </p>
        </div>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] shrink-0">
          <Plus className="h-4 w-4" /> Nieuwe deal
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-2.5 h-11 flex-1 max-w-md rounded-xl border border-[#E2E8F0] bg-white px-3.5 shadow-xs focus-within:border-[#0A3761]">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Zoek deal, winkel of kortingscode..."
            className="w-full bg-transparent text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-slate-400 hover:text-slate-700"
              aria-label="Zoekopdracht wissen"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <select
          value={filterBrandId}
          onChange={(e) => setFilterBrandId(e.target.value)}
          aria-label="Filter deals op winkel"
          className="h-11 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[13.5px] font-semibold text-[#0A3761] focus:border-[#0A3761] focus:outline-none sm:w-[210px]"
        >
          <option value="ALL">Alle winkels</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-[#0A3761]">{editing ? 'Deal bewerken' : 'Nieuwe deal / code'}</h2>
            <button type="button" onClick={() => setFormOpen(false)} className="rounded p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Brand / Shop *</label>
              <select required value={brandId} onChange={(e) => setBrandId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]">
                {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Type *</label>
              <select value={dealType} onChange={(e) => setDealType(e.target.value as 'code' | 'deal')} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]">
                <option value="code">Kortingscode (code)</option>
                <option value="deal">Directe deal (geen code)</option>
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Badge *</label>
              <input required value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="10% RABATT" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Titel *</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
            {dealType === 'code' && (
              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Code</label>
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="SAVE10" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px] font-mono" />
              </div>
            )}
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Beschrijving</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Affiliate URL *</label>
              <input required type="url" value={affiliateUrl} onChange={(e) => setAffiliateUrl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Min. besteding (€)</label>
              <input type="number" step="0.01" value={minSpend} onChange={(e) => setMinSpend(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Vervaldatum</label>
              <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
          </div>

          <div>
            <span className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Categorieën (multi-select)</span>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const active = catIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCat(c.id)}
                    className={`rounded-full border px-3 py-1 text-[12.5px] font-semibold ${
                      active ? 'bg-[#0A3761] border-[#0A3761] text-white' : 'bg-[#F8FAFC] border-slate-200 text-slate-700'
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[13px]">
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} /> Geverifieerd</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={isExclusive} onChange={(e) => setIsExclusive(e.target.checked)} /> Exclusief</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} /> Uitgelicht</label>
            <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Actief</label>
            <label className="inline-flex items-center gap-1.5">Prioriteit <input type="number" value={priority} onChange={(e) => setPriority(Number(e.target.value))} className="w-16 rounded border border-slate-300 px-2 py-0.5" /></label>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-[13.5px] font-semibold">Annuleren</button>
            <button type="submit" className="rounded-lg bg-[#0A3761] px-5 py-2 text-[13.5px] font-bold text-white">Opslaan</button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13.5px]">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[12px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Brand &amp; Titel</th>
              <th className="px-4 py-3">Code / Type</th>
              <th className="px-4 py-3">Kliks</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredDeals.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Geen deals of kortingscodes gevonden.
                </td>
              </tr>
            ) : filteredDeals.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3">
                  <div className="text-[11.5px] font-bold text-[#C2410C]">{d.brand_name} · {d.discount_badge}</div>
                  <div className="font-bold text-[#0A3761]">{d.title}</div>
                </td>
                <td className="px-4 py-3 font-mono text-[12.5px]">
                  {d.deal_type === 'code' && d.code ? d.code : 'Directe deal'}
                </td>
                <td className="px-4 py-3 tabular-nums">{d.click_count}</td>
                <td className="px-4 py-3">
                  {d.is_expired ? (
                    <span className="text-[12px] font-semibold text-amber-700">
                      Verlopen (auto-verwijdering na 5 dagen)
                    </span>
                  ) : d.verified_at ? (
                    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#047857]">
                      <ShieldCheck className="h-3.5 w-3.5" /> Geverifieerd
                    </span>
                  ) : (
                    <span className="text-[12px] text-slate-400">Niet gecontroleerd</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right space-x-1.5">
                  <button type="button" onClick={() => openEdit(d)} className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50" aria-label="Bewerk"><Pencil className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => handleDelete(d)} className="rounded border border-slate-200 p-1.5 text-slate-400 hover:text-rose-600" aria-label="Verwijder"><Trash2 className="h-3.5 w-3.5" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
