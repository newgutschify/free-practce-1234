import { FormEvent, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { apiRequest, slugifyNl } from '../../lib/api';

export interface AdminCpnCategory {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  description: string;
  meta_title: string;
  meta_description: string;
  sort_order: number;
  is_active: boolean;
}

export function GutscheineCategoriesManager({
  categories,
  onRefresh,
  onToast,
}: {
  categories: AdminCpnCategory[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCpnCategory | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState('');
  const [description, setDescription] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDesc, setMetaDesc] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [search, setSearch] = useState('');

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) => c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q),
    );
  }, [categories, search]);

  const openNew = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setParentId('');
    setDescription('');
    setMetaTitle('');
    setMetaDesc('');
    setSortOrder(categories.length + 1);
    setIsActive(true);
    setFormOpen(true);
  };

  const openEdit = (c: AdminCpnCategory) => {
    setEditing(c);
    setName(c.name);
    setSlug(c.slug);
    setParentId(c.parent_id ?? '');
    setDescription(c.description);
    setMetaTitle(c.meta_title);
    setMetaDesc(c.meta_description);
    setSortOrder(c.sort_order);
    setIsActive(c.is_active);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name,
        slug: slug || slugifyNl(name),
        parent_id: parentId || null,
        description,
        meta_title: metaTitle,
        meta_description: metaDesc,
        sort_order: sortOrder,
        is_active: isActive,
      };
      if (editing) {
        const res = await apiRequest<{ redirectedFrom?: string | null }>(
          `/api/admin/gutscheine/categories/${editing.id}`,
          { method: 'PUT', body: JSON.stringify(payload) },
        );
        onToast(
          res.redirectedFrom
            ? `Categorie bijgewerkt + 308 redirect vanaf ${res.redirectedFrom}`
            : 'Categorie bijgewerkt.',
        );
      } else {
        await apiRequest('/api/admin/gutscheine/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Nieuwe couponcategorie toegevoegd.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Opslaan mislukt.');
    }
  };

  const handleDelete = async (c: AdminCpnCategory) => {
    try {
      await apiRequest(`/api/admin/gutscheine/categories/${c.id}`, { method: 'DELETE' });
      onToast(`Categorie "${c.name}" verwijderd.`);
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
            Coupon Categories (cpn_categories)
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Beheer categorieën voor <code className="font-mono text-[12px]">/kortingscode/[slug]</code> en de overzichtspagina <code className="font-mono text-[12px]">/kortingscode/categorieen</code>.
          </p>
        </div>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] shrink-0">
          <Plus className="h-4 w-4" /> Nieuwe categorie
        </button>
      </div>

      <div className="flex items-center gap-2.5 h-11 max-w-md rounded-xl border border-[#E2E8F0] bg-white px-3.5 shadow-xs focus-within:border-[#0A3761]">
        <Search className="h-4 w-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Zoek categorie op naam of slug..."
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
            <h2 className="text-[17px] font-bold text-[#0A3761]">{editing ? `Bewerk ${editing.name}` : 'Nieuwe couponcategorie'}</h2>
            <button type="button" onClick={() => setFormOpen(false)} className="rounded p-1 hover:bg-slate-100"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Naam *</label>
              <input required value={name} onChange={(e) => { setName(e.target.value); if (!editing) setSlug(slugifyNl(e.target.value)); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">SEO Slug</label>
              <input value={slug} onChange={(e) => setSlug(slugifyNl(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px] font-mono" />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Hoofdcategorie</label>
              <select value={parentId} onChange={(e) => setParentId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]">
                <option value="">Geen (hoofdcategorie)</option>
                {categories.filter((c) => c.id !== editing?.id && !c.parent_id).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Beschrijving</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
          </div>
          <div className="flex items-center gap-6">
            <label className="inline-flex items-center gap-2 text-[13.5px] font-medium">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <span>Actief</span>
            </label>
            <label className="inline-flex items-center gap-2 text-[13.5px] font-medium">
              <span>Volgorde</span>
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} className="w-20 rounded border border-slate-300 px-2 py-1" />
            </label>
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
              <th className="px-4 py-3">Naam</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Hoofdcategorie</th>
              <th className="px-4 py-3 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredCategories.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  Geen categorieën gevonden.
                </td>
              </tr>
            ) : filteredCategories.map((c) => {
              const parent = c.parent_id ? categories.find((p) => p.id === c.parent_id) : null;
              return (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-bold text-[#0A3761]">{c.parent_id ? `↳ ${c.name}` : c.name}</td>
                  <td className="px-4 py-3 font-mono text-[12.5px] text-slate-600">/kortingscode/{c.slug}</td>
                  <td className="px-4 py-3 text-slate-500">{parent?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-right space-x-1.5">
                    <button type="button" onClick={() => openEdit(c)} className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50" aria-label="Bewerk"><Pencil className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => handleDelete(c)} className="rounded border border-slate-200 p-1.5 text-slate-400 hover:text-rose-600" aria-label="Verwijder"><Trash2 className="h-3.5 w-3.5" /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
