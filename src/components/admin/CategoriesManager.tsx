import { FormEvent, useState } from 'react';
import { CornerDownRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiRequest, slugifyNl } from '../../lib/api';

export interface AdminCategory {
  id: string;
  name_nl: string;
  slug: string;
  parent_id: string | null;
  description_nl: string;
  icon_name: string;
  meta_title: string;
  meta_description: string;
  sort_order: number;
  is_active: boolean;
}

interface CategoriesManagerProps {
  categories: AdminCategory[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function CategoriesManager({ categories, onRefresh, onToast }: CategoriesManagerProps) {
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [nameNl, setNameNl] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [parentId, setParentId] = useState<string>('');
  const [descriptionNl, setDescriptionNl] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setNameNl('');
    setSlug('');
    setSlugTouched(false);
    setParentId('');
    setDescriptionNl('');
    setMetaTitle('');
    setMetaDescription('');
    setSortOrder(categories.length + 1);
    setIsActive(true);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (cat: AdminCategory) => {
    setEditing(cat);
    setNameNl(cat.name_nl);
    setSlug(cat.slug);
    setSlugTouched(true);
    setParentId(cat.parent_id ?? '');
    setDescriptionNl(cat.description_nl);
    setMetaTitle(cat.meta_title);
    setMetaDescription(cat.meta_description);
    setSortOrder(cat.sort_order);
    setIsActive(cat.is_active);
    setError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name_nl: nameNl,
        slug: slugifyNl(slug || nameNl),
        parent_id: parentId || null,
        description_nl: descriptionNl,
        meta_title: metaTitle,
        meta_description: metaDescription,
        sort_order: Number(sortOrder) || 0,
        is_active: isActive,
        icon_name: editing?.icon_name || 'Folder',
      };
      if (editing) {
        const res = await apiRequest<{ redirectedFrom?: string | null }>(
          `/api/admin/comparison/categories/${editing.id}`,
          { method: 'PUT', body: JSON.stringify(payload) },
        );
        onToast(
          res.redirectedFrom
            ? `Categorie bijgewerkt · 308 redirect aangemaakt van /${res.redirectedFrom}`
            : 'Categorie bijgewerkt.',
        );
      } else {
        await apiRequest('/api/admin/comparison/categories', { method: 'POST', body: JSON.stringify(payload) });
        onToast('Nieuwe categorie aangemaakt.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: AdminCategory) => {
    try {
      await apiRequest(`/api/admin/comparison/categories/${cat.id}`, { method: 'DELETE' });
      onToast(`Categorie "${cat.name_nl}" verwijderd.`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Verwijderen mislukt.');
    }
  };

  const roots = categories.filter((c) => !c.parent_id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
            Categorieën &amp; SEO Slugs
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Beheer hoofdcategorieën, subcategorieën en SEO-slugs. Wijzigingen genereren automatisch een 308-redirect.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Nieuwe categorie</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13.5px]">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[12px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Naam</th>
              <th className="px-4 py-3">SEO Slug</th>
              <th className="px-4 py-3">Volgorde</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {roots.map((root) => {
              const children = categories.filter((c) => c.parent_id === root.id);
              return (
                <>
                  <tr key={root.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-[#0A3761]">{root.name_nl}</td>
                    <td className="px-4 py-3 font-mono text-[12px] text-slate-600">/{root.slug}</td>
                    <td className="px-4 py-3 tabular-nums text-slate-600">{root.sort_order}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-[11.5px] font-bold ${
                          root.is_active ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {root.is_active ? 'Actief' : 'Verborgen'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(root)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100 mr-1.5"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Bewerken</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(root)}
                        className="inline-flex items-center justify-center rounded-md border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Verwijder ${root.name_nl}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                  {children.map((sub) => (
                    <tr key={sub.id} className="bg-slate-50/40 hover:bg-slate-50">
                      <td className="px-4 py-2.5 pl-9 text-slate-700 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <CornerDownRight className="h-3.5 w-3.5 text-slate-400" />
                          {sub.name_nl}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-slate-600">/{sub.slug}</td>
                      <td className="px-4 py-2.5 tabular-nums text-slate-600">{sub.sort_order}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[11.5px] font-bold ${
                            sub.is_active ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {sub.is_active ? 'Actief' : 'Verborgen'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(sub)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100 mr-1.5"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Bewerken</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(sub)}
                          className="inline-flex items-center justify-center rounded-md border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Verwijder ${sub.name_nl}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </>
              );
            })}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#072746]/55 p-4" onClick={() => setFormOpen(false)}>
          <div className="animate-modal-pop w-full max-w-[580px] max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-[19px] font-extrabold text-[#0A3761]">
                {editing ? 'Categorie bewerken' : 'Nieuwe categorie'}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Nederlandse naam</label>
                  <input
                    required
                    value={nameNl}
                    onChange={(e) => {
                      setNameNl(e.target.value);
                      if (!slugTouched) setSlug(slugifyNl(e.target.value));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px] focus:border-[#0A3761] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">SEO Slug</label>
                  <input
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(slugifyNl(e.target.value));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[13px] focus:border-[#0A3761] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Hoofdcategorie (optioneel)</label>
                  <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px] focus:border-[#0A3761] focus:outline-none"
                  >
                    <option value="">Geen (hoofdcategorie)</option>
                    {roots
                      .filter((r) => r.id !== editing?.id)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name_nl}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Sorteervolgorde</label>
                  <input
                    type="number"
                    min={0}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px] tabular-nums focus:border-[#0A3761] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Beschrijving</label>
                <textarea
                  rows={2}
                  value={descriptionNl}
                  onChange={(e) => setDescriptionNl(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px] focus:border-[#0A3761] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Meta titel</label>
                  <input
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px] focus:border-[#0A3761] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Meta beschrijving</label>
                  <input
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px] focus:border-[#0A3761] focus:outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-[13.5px] font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0A3761]"
                />
                <span>Actief en zichtbaar op de website</span>
              </label>

              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-[13px] text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-[13.5px] font-semibold text-slate-700 hover:bg-slate-50">
                  Annuleren
                </button>
                <button type="submit" disabled={saving} className="rounded-lg bg-[#FF6600] px-5 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60">
                  {saving ? 'Opslaan...' : 'Opslaan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
