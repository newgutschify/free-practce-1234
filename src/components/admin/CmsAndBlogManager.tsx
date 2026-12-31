import { FormEvent, useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { apiRequest, slugifyNl } from '../../lib/api';
import type { AdminCategory } from './CategoriesManager';
import type { AdminProduct } from './ProductsManager';

export interface AdminCmsPage {
  id: string;
  title_nl: string;
  slug: string;
  content_mdx_or_html: string;
  meta_title: string;
  meta_description: string;
  canonical_url?: string;
  is_published: boolean;
  updated_at: string;
}

export interface AdminBlogPost {
  id: string;
  title_nl: string;
  slug: string;
  excerpt_nl: string;
  content_mdx_or_html: string;
  cover_image_url: string | null;
  category_id: string | null;
  category_label?: string;
  product_ids: string[];
  meta_title: string;
  meta_description: string;
  canonical_url?: string;
  status: 'draft' | 'published';
  published_at: string | null;
  updated_at: string;
}

export function CmsPagesManager({
  pages,
  onRefresh,
  onToast,
}: {
  pages: AdminCmsPage[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCmsPage | null>(null);
  const [titleNl, setTitleNl] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [content, setContent] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setTitleNl('');
    setSlug('');
    setSlugTouched(false);
    setContent('## Nieuwe sectie\n\nSchrijf hier de inhoud in overzichtelijke alinea’s.');
    setMetaTitle('');
    setMetaDescription('');
    setCanonicalUrl('');
    setIsPublished(true);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (p: AdminCmsPage) => {
    setEditing(p);
    setTitleNl(p.title_nl);
    setSlug(p.slug);
    setSlugTouched(true);
    setContent(p.content_mdx_or_html);
    setMetaTitle(p.meta_title);
    setMetaDescription(p.meta_description);
    setCanonicalUrl(p.canonical_url ?? '');
    setIsPublished(p.is_published);
    setError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title_nl: titleNl,
        slug: slugifyNl(slug || titleNl),
        content_mdx_or_html: content,
        meta_title: metaTitle,
        meta_description: metaDescription,
        canonical_url: canonicalUrl.trim(),
        is_published: isPublished,
      };
      if (editing) {
        const res = await apiRequest<{ redirectedFrom?: string | null }>(
          `/api/admin/comparison/cms-pages/${editing.id}`,
          { method: 'PUT', body: JSON.stringify(payload) },
        );
        onToast(
          res.redirectedFrom
            ? `Pagina opgeslagen · 308 redirect van /${res.redirectedFrom}`
            : 'CMS pagina opgeslagen.',
        );
      } else {
        await apiRequest('/api/admin/comparison/cms-pages', { method: 'POST', body: JSON.stringify(payload) });
        onToast('Nieuwe CMS pagina aangemaakt.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: AdminCmsPage) => {
    try {
      await apiRequest(`/api/admin/comparison/cms-pages/${p.id}`, { method: 'DELETE' });
      onToast(`Pagina "${p.title_nl}" verwijderd.`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Verwijderen mislukt.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
            Over ons, Contact &amp; Juridisch (Gedeeld)
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Eén set gedeelde pagina’s voor heel <strong>Dealyx.nl</strong> (Prijsvergelijker én Kortingscodes) — geen duplicaten.
          </p>
        </div>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          <span>Nieuwe pagina</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13.5px]">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[12px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Titel</th>
              <th className="px-4 py-3">URL Slug</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pages.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-bold text-[#0F172A]">{p.title_nl}</td>
                <td className="px-4 py-3 font-mono text-[12px] text-slate-600">/{p.slug}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-md px-2 py-0.5 text-[11.5px] font-bold ${p.is_published ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-slate-100 text-slate-600'}`}>
                    {p.is_published ? 'Gepubliceerd' : 'Concept'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button type="button" onClick={() => openEdit(p)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100 mr-1.5">
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Bewerken</span>
                  </button>
                  <button type="button" onClick={() => handleDelete(p)} className="inline-flex items-center justify-center rounded-md border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#072746]/55 p-4" onClick={() => setFormOpen(false)}>
          <div className="animate-modal-pop w-full max-w-[720px] max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-[19px] font-extrabold text-[#0A3761]">{editing ? 'Pagina bewerken' : 'Nieuwe CMS pagina'}</h2>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Paginatitel</label>
                  <input required value={titleNl} onChange={(e) => { setTitleNl(e.target.value); if (!slugTouched) setSlug(slugifyNl(e.target.value)); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">SEO Slug</label>
                  <input required value={slug} onChange={(e) => { setSlugTouched(true); setSlug(slugifyNl(e.target.value)); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[13px]" />
                </div>
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Inhoud (Markdown: ## kopjes, - opsomming)</label>
                <textarea rows={9} value={content} onChange={(e) => setContent(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[13px]" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input placeholder="Meta titel" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
                <input placeholder="Meta beschrijving" value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Canonical URL (optioneel)</label>
                <input type="url" placeholder={`https://dealyx.nl/${slugifyNl(slug || titleNl || 'pagina')}`} value={canonicalUrl} onChange={(e) => setCanonicalUrl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[12.5px]" />
              </div>
              <label className="inline-flex items-center gap-2 text-[13.5px] font-medium text-slate-700">
                <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="h-4 w-4 accent-[#0A3761]" />
                <span>Gepubliceerd</span>
              </label>
              {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-[13px] text-rose-700">{error}</div>}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-[13.5px] font-semibold text-slate-700 hover:bg-slate-50">Annuleren</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-[#FF6600] px-5 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60">{saving ? 'Opslaan...' : 'Opslaan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function BlogManager({
  posts,
  categories,
  products,
  onRefresh,
  onToast,
}: {
  posts: AdminBlogPost[];
  categories: AdminCategory[];
  products: AdminProduct[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminBlogPost | null>(null);
  const [titleNl, setTitleNl] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categoryLabel, setCategoryLabel] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setTitleNl('');
    setSlug('');
    setSlugTouched(false);
    setExcerpt('');
    setContent('## Waar moet je op letten?\n\nVergelijk hieronder onze best geteste aanbiedingen.');
    setCoverImageUrl('/src/assets/images/hero_dutch_garden_1798561859604.jpg');
    setCategoryId(categories[0]?.id ?? '');
    setCategoryLabel('Bespaartips');
    setSelectedProductIds([]);
    setProductSearch('');
    setMetaTitle('');
    setMetaDescription('');
    setCanonicalUrl('');
    setStatus('published');
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (post: AdminBlogPost) => {
    setEditing(post);
    setTitleNl(post.title_nl);
    setSlug(post.slug);
    setSlugTouched(true);
    setExcerpt(post.excerpt_nl);
    setContent(post.content_mdx_or_html);
    setCoverImageUrl(post.cover_image_url ?? '');
    setCategoryId(post.category_id ?? '');
    setCategoryLabel(post.category_label ?? '');
    setSelectedProductIds(post.product_ids ?? []);
    setProductSearch('');
    setMetaTitle(post.meta_title);
    setMetaDescription(post.meta_description);
    setCanonicalUrl(post.canonical_url ?? '');
    setStatus(post.status);
    setError(null);
    setFormOpen(true);
  };

  const toggleProduct = (pid: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid],
    );
  };

  const moveProduct = (idx: number, direction: -1 | 1) => {
    setSelectedProductIds((prev) => {
      const next = [...prev];
      const target = idx + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title_nl: titleNl,
        slug: slugifyNl(slug || titleNl),
        excerpt_nl: excerpt,
        content_mdx_or_html: content,
        cover_image_url: coverImageUrl || null,
        category_id: categoryId || null,
        category_label: categoryLabel.trim(),
        product_ids: selectedProductIds,
        meta_title: metaTitle,
        meta_description: metaDescription,
        canonical_url: canonicalUrl.trim(),
        status,
      };
      if (editing) {
        const res = await apiRequest<{ redirectedFrom?: string | null }>(
          `/api/admin/comparison/blog-posts/${editing.id}`,
          { method: 'PUT', body: JSON.stringify(payload) },
        );
        onToast(
          res.redirectedFrom
            ? `Blog opgeslagen · 308 redirect van /${res.redirectedFrom}`
            : 'Blogartikel opgeslagen.',
        );
      } else {
        await apiRequest('/api/admin/comparison/blog-posts', { method: 'POST', body: JSON.stringify(payload) });
        onToast('Nieuw blogartikel aangemaakt.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: AdminBlogPost) => {
    try {
      await apiRequest(`/api/admin/comparison/blog-posts/${post.id}`, { method: 'DELETE' });
      onToast(`Blog "${post.title_nl}" verwijderd.`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Verwijderen mislukt.');
    }
  };

  const filteredProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    return !q || p.title_nl.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
            Blog &amp; Bespaartips (Gedeeld)
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Eén gedeeld blog voor heel <strong>Dealyx.nl</strong> (zichtbaar op <code>/blog</code> en bij Bespaartips). Koppel optioneel categorieën en producten.
          </p>
        </div>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          <span>Nieuwe koopgids</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13.5px]">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[12px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Artikel</th>
              <th className="px-4 py-3">Categorie</th>
              <th className="px-4 py-3">Gekoppelde producten</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {posts.map((post) => {
              const cat = categories.find((c) => c.id === post.category_id)?.name_nl ?? 'Algemeen';
              return (
                <tr key={post.id}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#0F172A]">{post.title_nl}</div>
                    <div className="font-mono text-[11.5px] text-slate-500">/blog/{post.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{cat}</td>
                  <td className="px-4 py-3 tabular-nums font-semibold text-[#0A3761]">
                    {post.product_ids.length} producten
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-md px-2 py-0.5 text-[11.5px] font-bold ${post.status === 'published' ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-amber-50 text-amber-800'}`}>
                      {post.status === 'published' ? 'Gepubliceerd' : 'Concept'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(post)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100 mr-1.5">
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Bewerken</span>
                    </button>
                    <button type="button" onClick={() => handleDelete(post)} className="inline-flex items-center justify-center rounded-md border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#072746]/55 p-4" onClick={() => setFormOpen(false)}>
          <div className="animate-modal-pop w-full max-w-[820px] max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-[20px] font-extrabold text-[#0A3761]">{editing ? 'Koopgids bewerken' : 'Nieuwe koopgids'}</h2>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Titel</label>
                  <input required value={titleNl} onChange={(e) => { setTitleNl(e.target.value); if (!slugTouched) setSlug(slugifyNl(e.target.value)); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">SEO Slug</label>
                  <input required value={slug} onChange={(e) => { setSlugTouched(true); setSlug(slugifyNl(e.target.value)); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[13px]" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Categorie</label>
                  <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
                    <option value="">Algemeen</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name_nl}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Status</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value as 'draft' | 'published')} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
                    <option value="draft">Concept</option>
                    <option value="published">Gepubliceerd</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Label (bijv. Bespaartips)</label>
                  <input value={categoryLabel} onChange={(e) => setCategoryLabel(e.target.value)} placeholder="Bespaartips" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13px]" />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Omslagafbeelding URL</label>
                  <input value={coverImageUrl} onChange={(e) => setCoverImageUrl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13px]" />
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Samenvatting</label>
                <textarea rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Artikeltekst (Markdown: ## kopjes, - opsomming)</label>
                <textarea rows={6} value={content} onChange={(e) => setContent(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[13px]" />
              </div>

              {/* Searchable Product Linking & Reordering */}
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-[14px] font-bold text-[#0A3761]">
                    Gekoppelde producten ({selectedProductIds.length})
                  </div>
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <input
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Zoek product..."
                      className="rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-[12.5px]"
                    />
                  </div>
                </div>

                {/* Ordered selected list */}
                {selectedProductIds.length > 0 && (
                  <div className="space-y-1.5">
                    {selectedProductIds.map((pid, idx) => {
                      const prod = products.find((p) => p.id === pid);
                      if (!prod) return null;
                      return (
                        <div key={pid} className="flex items-center justify-between gap-2 rounded-lg border border-[#0A3761]/20 bg-white px-3 py-2 text-[13px]">
                          <span className="truncate font-semibold text-[#0A3761]">
                            {idx + 1}. {prod.title_nl}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button type="button" onClick={() => moveProduct(idx, -1)} className="p-1 rounded hover:bg-slate-100" aria-label="Omhoog"><ArrowUp className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => moveProduct(idx, 1)} className="p-1 rounded hover:bg-slate-100" aria-label="Omlaag"><ArrowDown className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => toggleProduct(pid)} className="p-1 rounded text-rose-500 hover:bg-rose-50" aria-label="Verwijder koppeling"><X className="h-3.5 w-3.5" /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {filteredProducts
                    .filter((p) => !selectedProductIds.includes(p.id))
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleProduct(p.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-700 hover:border-[#FF6600] hover:text-[#FF6600]"
                      >
                        <Plus className="h-3 w-3" />
                        <span>{p.title_nl}</span>
                      </button>
                    ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input placeholder="Meta titel" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
                <input placeholder="Meta beschrijving" value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Canonical URL (optioneel)</label>
                <input type="url" placeholder={`https://dealyx.nl/blog/${slugifyNl(slug || titleNl || 'artikel')}`} value={canonicalUrl} onChange={(e) => setCanonicalUrl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[12.5px]" />
              </div>

              {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-[13px] text-rose-700">{error}</div>}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-[13.5px] font-semibold text-slate-700 hover:bg-slate-50">Annuleren</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-[#FF6600] px-5 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60">{saving ? 'Opslaan...' : 'Koopgids opslaan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
