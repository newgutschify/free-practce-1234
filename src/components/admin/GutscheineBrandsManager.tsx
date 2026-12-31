import { FormEvent, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, slugifyNl } from '../../lib/api';

export interface AdminCpnBrand {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  website_url: string;
  affiliate_url: string;
  description: string;
  meta_title: string;
  meta_description: string;
  is_featured: boolean;
  is_active: boolean;
  deal_count?: number;
}

export function GutscheineBrandsManager({
  brands,
  onRefresh,
  onToast,
}: {
  brands: AdminCpnBrand[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCpnBrand | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [affiliateUrl, setAffiliateUrl] = useState('');
  const [description, setDescription] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDesc, setMetaDesc] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const filteredBrands = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter(
      (b) => b.name.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q),
    );
  }, [brands, search]);

  const openNew = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setLogoUrl('');
    setWebsiteUrl('https://');
    setAffiliateUrl('https://');
    setDescription('');
    setMetaTitle('');
    setMetaDesc('');
    setIsFeatured(false);
    setIsActive(true);
    setFormOpen(true);
  };

  const openEdit = (b: AdminCpnBrand) => {
    setEditing(b);
    setName(b.name);
    setSlug(b.slug);
    setLogoUrl(b.logo_url ?? '');
    setWebsiteUrl(b.website_url);
    setAffiliateUrl(b.affiliate_url);
    setDescription(b.description);
    setMetaTitle(b.meta_title);
    setMetaDesc(b.meta_description);
    setIsFeatured(b.is_featured);
    setIsActive(b.is_active);
    setFormOpen(true);
  };

  const handleUploadLogo = async (file: File) => {
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest<{ url: string }>('/api/admin/upload-image', {
        method: 'POST',
        body: fd,
      });
      setLogoUrl(res.url);
      onToast('Brand logo geüpload.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Logo upload mislukt.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        slug: slug || slugifyNl(name),
        logo_url: logoUrl || null,
        website_url: websiteUrl,
        affiliate_url: affiliateUrl,
        description,
        meta_title: metaTitle,
        meta_description: metaDesc,
        is_featured: isFeatured,
        is_active: isActive,
      };
      if (editing) {
        const res = await apiRequest<{ redirectedFrom?: string | null }>(
          `/api/admin/gutscheine/brands/${editing.id}`,
          { method: 'PUT', body: JSON.stringify(payload) },
        );
        onToast(
          res.redirectedFrom
            ? `Merk bijgewerkt + 308 redirect vanaf ${res.redirectedFrom}`
            : 'Merk bijgewerkt.',
        );
      } else {
        await apiRequest('/api/admin/gutscheine/brands', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Nieuw merk aangemaakt.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (b: AdminCpnBrand) => {
    try {
      await apiRequest(`/api/admin/gutscheine/brands/${b.id}`, { method: 'DELETE' });
      onToast(`Merk "${b.name}" verwijderd.`);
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
            Brands Manager (cpn_brands)
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Beheer winkels &amp; bedrijven voor <code className="font-mono text-[12px]">/kortingscode/[slug]</code> met automatische 308 redirects.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] shrink-0"
        >
          <Plus className="h-4 w-4" /> Nieuw bedrijf
        </button>
      </div>

      <div className="flex items-center gap-2.5 h-11 max-w-md rounded-xl border border-[#E2E8F0] bg-white px-3.5 shadow-xs focus-within:border-[#0A3761]">
        <Search className="h-4 w-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Zoek winkel op naam of slug..."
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

      {formOpen && (
        <form onSubmit={handleSubmit} className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-[#0A3761]">
              {editing ? `Bewerk ${editing.name}` : 'Nieuw merk toevoegen'}
            </h2>
            <button type="button" onClick={() => setFormOpen(false)} className="rounded p-1 hover:bg-slate-100">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Naam *</label>
              <input required value={name} onChange={(e) => { setName(e.target.value); if (!editing) setSlug(slugifyNl(e.target.value)); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">SEO Slug</label>
              <input value={slug} onChange={(e) => setSlug(slugifyNl(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px] font-mono" />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Website URL *</label>
              <input required type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Affiliate URL *</label>
              <input required type="url" value={affiliateUrl} onChange={(e) => setAffiliateUrl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Logo URL of upload</label>
            <div className="flex gap-2">
              <input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="/uploads/..." className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-[13px] font-semibold text-[#0A3761] hover:bg-slate-100">
                <Upload className="h-4 w-4" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadLogo(f);
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Beschrijving</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Meta Title</label>
              <input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Meta Description</label>
              <input value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-[13.5px]">
            <label className="inline-flex items-center gap-2 font-medium">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
              <span>Uitgelicht op homepage</span>
            </label>
            <label className="inline-flex items-center gap-2 font-medium">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <span>Actief</span>
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-[13.5px] font-semibold text-slate-700">
              Annuleren
            </button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#0A3761] px-5 py-2 text-[13.5px] font-bold text-white hover:bg-[#11497D] disabled:opacity-60">
              {saving ? 'Opslaan...' : 'Opslaan'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13.5px]">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[12px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Merk</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Deals</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredBrands.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Geen winkels gevonden voor „{search.trim()}“.
                </td>
              </tr>
            ) : filteredBrands.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 font-bold text-[#0A3761]">{b.name}</td>
                <td className="px-4 py-3 font-mono text-[12.5px] text-slate-600">/kortingscode/{b.slug}</td>
                <td className="px-4 py-3 tabular-nums">{b.deal_count ?? 0}</td>
                <td className="px-4 py-3">
                  <span className={`rounded px-2 py-0.5 text-[11.5px] font-bold ${b.is_active ? 'bg-emerald-50 text-[#047857]' : 'bg-slate-100 text-slate-500'}`}>
                    {b.is_active ? 'Actief' : 'Inactief'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-1.5">
                  <button type="button" onClick={() => openEdit(b)} className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50" aria-label="Bewerk merk">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => handleDelete(b)} className="rounded border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:text-rose-600" aria-label="Verwijder merk">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
