import { FormEvent, useMemo, useState } from 'react';
import { ExternalLink, FileText, Globe, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { apiRequest, slugifyNl } from '../../lib/api';

export interface AdminCpnPage {
  id: string;
  title: string;
  slug: string;
  content_mdx_or_html: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
  updated_at?: string;
}

const MENU_HUB_SLUGS = new Set(['bedrijven', 'speciale-aanbiedingen', 'categorieen']);

export function GutscheinePagesManager({
  pages,
  onRefresh,
  onToast,
}: {
  pages: AdminCpnPage[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCpnPage | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDesc, setMetaDesc] = useState('');
  const [content, setContent] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const filteredPages = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...pages].sort((a, b) => {
      const aHub = MENU_HUB_SLUGS.has(a.slug) ? 0 : 1;
      const bHub = MENU_HUB_SLUGS.has(b.slug) ? 0 : 1;
      if (aHub !== bHub) return aHub - bHub;
      return a.title.localeCompare(b.title, 'nl');
    });
    if (!q) return sorted;
    return sorted.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.meta_title.toLowerCase().includes(q),
    );
  }, [pages, search]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setMetaTitle('');
    setMetaDesc('');
    setContent('## Nieuwe pagina\n\nSchrijf hier de Nederlandse inhoud voor deze pagina.');
    setIsPublished(true);
    setFormOpen(true);
  };

  const openEdit = (p: AdminCpnPage) => {
    setEditing(p);
    setTitle(p.title);
    setSlug(p.slug);
    setMetaTitle(p.meta_title);
    setMetaDesc(p.meta_description);
    setContent(p.content_mdx_or_html);
    setIsPublished(p.is_published);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slugifyNl(slug || title),
        meta_title: metaTitle.trim(),
        meta_description: metaDesc.trim(),
        content_mdx_or_html: content,
        is_published: isPublished,
      };
      if (editing) {
        const res = await apiRequest<{ redirectedFrom?: string | null }>(
          `/api/admin/gutscheine/pages/${editing.id}`,
          { method: 'PUT', body: JSON.stringify(payload) },
        );
        onToast(
          res.redirectedFrom
            ? `Pagina bijgewerkt + 308 redirect vanaf ${res.redirectedFrom}`
            : 'Statische pagina bijgewerkt.',
        );
      } else {
        await apiRequest('/api/admin/gutscheine/pages', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Nieuwe statische pagina aangemaakt.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: AdminCpnPage) => {
    try {
      await apiRequest(`/api/admin/gutscheine/pages/${p.id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      onToast(`Pagina "${p.title}" verwijderd.`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Verwijderen mislukt.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0A3761]">
            Statische pagina’s (Dealyx)
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Beheer alle statische pagina’s onder <span className="font-mono text-[#0A3761]">/kortingscode/*</span>, inclusief de SEO-inhoud van{' '}
            <strong>Bedrijven</strong>, <strong>Speciale aanbiedingen</strong> en{' '}
            <strong>Categorieën</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-[13.5px] font-bold text-white shadow-sm hover:bg-[#059669] transition-colors shrink-0"
        >
          <Plus className="h-4 w-4" /> Nieuwe pagina
        </button>
      </div>

      {/* Inline search */}
      <div className="flex items-center gap-2.5 h-11 max-w-md rounded-xl border border-[#E2E8F0] bg-white px-3.5 shadow-sm focus-within:border-[#0A3761]">
        <Search className="h-4 w-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Zoek op paginatitel of slug..."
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

      {/* Pages list */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[13.5px]">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11.5px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Pagina</th>
                <th className="px-5 py-3.5">URL-slug</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Acties</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPages.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    Geen statische pagina’s gevonden.
                  </td>
                </tr>
              ) : (
                filteredPages.map((p) => {
                  const isHub = MENU_HUB_SLUGS.has(p.slug);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]/70 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-start gap-2.5">
                          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#0A3761]" />
                          <div className="min-w-0">
                            <div className="font-bold text-[#0A3761]">{p.title}</div>
                            {p.meta_description && (
                              <div className="mt-0.5 text-[12px] text-slate-500 line-clamp-1 max-w-[320px]">
                                {p.meta_description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono text-[12.5px] text-slate-600">
                        /kortingscode/{p.slug}
                      </td>
                      <td className="px-5 py-4">
                        {isHub ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#E0F2FE] px-2 py-0.5 text-[11.5px] font-bold text-[#0369A1]">
                            <Globe className="h-3 w-3" /> Menu Hub SEO
                          </span>
                        ) : (
                          <span className="text-[12.5px] font-medium text-slate-500">
                            Statische pagina
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[11.5px] font-bold ${
                            p.is_published
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {p.is_published ? 'Gepubliceerd' : 'Concept'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={`/kortingscode/${p.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-slate-600 hover:border-[#0A3761] hover:text-[#0A3761]"
                            title="Bekijk live pagina"
                            aria-label={`Bekijk ${p.title}`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-slate-600 hover:border-[#0A3761] hover:text-[#0A3761]"
                            title="Bewerken"
                            aria-label={`Bewerk ${p.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {confirmDeleteId === p.id ? (
                            <div className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1">
                              <button
                                type="button"
                                onClick={() => void handleDelete(p)}
                                className="text-[11.5px] font-bold text-red-700 hover:underline"
                              >
                                Bevestig
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[11.5px] font-semibold text-slate-500 hover:text-slate-800 ml-1"
                              >
                                Nee
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              disabled={isHub}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-35"
                              title={
                                isHub
                                  ? 'Menu Hub SEO pagina kan worden bewerkt, niet verwijderd'
                                  : 'Verwijderen'
                              }
                              aria-label={`Verwijder ${p.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A3761]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Pagina bewerken' : 'Nieuwe pagina aanmaken'}
        >
          <div className="max-h-[90vh] w-full max-w-[740px] overflow-y-auto rounded-2xl bg-white p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-[20px] font-extrabold text-[#0A3761]">
                  {editing ? 'Statische pagina bewerken' : 'Nieuwe statische pagina'}
                </h2>
                <p className="text-[12.5px] text-slate-500 mt-0.5">
                  De inhoud wordt veilig gerenderd als Markdown (gebruik ## voor koppen, - voor lijsten).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Sluiten"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-[12.5px] font-bold text-[#0A3761]">Paginatitel *</span>
                  <input
                    required
                    value={title}
                    onChange={(e) => {
                      const next = e.target.value;
                      setTitle(next);
                      if (!editing) setSlug(slugifyNl(next));
                    }}
                    placeholder="bijv. Black Friday Deals"
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-[14px] focus:border-[#0A3761] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-[12.5px] font-bold text-[#0A3761]">URL-slug *</span>
                  <input
                    required
                    value={slug}
                    onChange={(e) => setSlug(slugifyNl(e.target.value))}
                    disabled={editing ? MENU_HUB_SLUGS.has(editing.slug) : false}
                    placeholder="bijv. black-friday-deals"
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] px-3 font-mono text-[13px] focus:border-[#0A3761] focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-[12.5px] font-bold text-[#0A3761]">SEO Meta Title</span>
                  <input
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder="Titel voor Google resultaten"
                    className="mt-1 h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-[13.5px] focus:border-[#0A3761] focus:outline-none"
                  />
                </label>
                <label className="flex items-center gap-2.5 sm:pt-6">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 accent-[#10B981]"
                  />
                  <span className="text-[13.5px] font-semibold text-[#0A3761]">
                    Direct publiceren op /kortingscode/{slug || 'pagina'}
                  </span>
                </label>
              </div>

              <label className="block">
                <span className="text-[12.5px] font-bold text-[#0A3761]">SEO Meta Description</span>
                <textarea
                  rows={2}
                  value={metaDesc}
                  onChange={(e) => setMetaDesc(e.target.value)}
                  placeholder="Korte, aantrekkelijke omschrijving in het Nederlands (120–155 tekens)"
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] p-3 text-[13.5px] focus:border-[#0A3761] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[12.5px] font-bold text-[#0A3761]">
                  Pagina-inhoud (Markdown)
                </span>
                <textarea
                  rows={10}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="## Koptekst&#10;&#10;Schrijf hier SEO-vriendelijke Nederlandse tekst..."
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] p-3 font-mono text-[13px] leading-relaxed focus:border-[#0A3761] focus:outline-none"
                />
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="h-10 rounded-lg border border-[#E2E8F0] px-4 text-[13.5px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Annuleren
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 rounded-lg bg-[#0A3761] px-5 text-[13.5px] font-bold text-white hover:bg-[#11497D] disabled:opacity-60"
                >
                  {saving ? 'Opslaan...' : editing ? 'Wijzigingen opslaan' : 'Pagina aanmaken'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
