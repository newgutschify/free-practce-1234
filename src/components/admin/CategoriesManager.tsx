import { FormEvent, useMemo, useState } from 'react';
import {
  CornerDownRight,
  FolderTree,
  Globe,
  HelpCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest, slugifyNl } from '../../lib/api';

export interface CategoryFaqItem {
  question: string;
  answer: string;
}

export interface AdminCategory {
  id: string;
  name_nl: string;
  slug: string;
  parent_id: string | null;
  description_nl: string;
  bottom_content_nl?: string;
  faqs?: CategoryFaqItem[];
  icon_name: string;
  meta_title: string;
  meta_description: string;
  canonical_url?: string;
  robots_index?: boolean;
  sort_order: number;
  is_active: boolean;
  product_count?: number;
  subcategory_count?: number;
}

type ModalTab = 'general' | 'content' | 'seo';

const ICON_OPTIONS = [
  'Sofa',
  'Trees',
  'UtensilsCrossed',
  'Armchair',
  'Lamp',
  'Sparkles',
  'Box',
  'Cpu',
  'Scissors',
  'Flame',
  'Hammer',
  'Home',
  'ChefHat',
  'Coffee',
  'Folder',
];

interface CategoriesManagerProps {
  categories: AdminCategory[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function CategoriesManager({ categories, onRefresh, onToast }: CategoriesManagerProps) {
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [modalTab, setModalTab] = useState<ModalTab>('general');
  const [search, setSearch] = useState('');
  const [parentFilter, setParentFilter] = useState<string>('ALL');

  const [nameNl, setNameNl] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [parentId, setParentId] = useState<string>('');
  const [descriptionNl, setDescriptionNl] = useState('');
  const [bottomContentNl, setBottomContentNl] = useState('');
  const [faqs, setFaqs] = useState<CategoryFaqItem[]>([]);
  const [iconName, setIconName] = useState('Folder');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [robotsIndex, setRobotsIndex] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const roots = useMemo(
    () =>
      categories
        .filter((c) => !c.parent_id)
        .sort((a, b) => a.sort_order - b.sort_order || a.name_nl.localeCompare(b.name_nl, 'nl')),
    [categories],
  );

  const subcategoriesCount = useMemo(
    () => categories.filter((c) => Boolean(c.parent_id)).length,
    [categories],
  );
  const activeCount = useMemo(
    () => categories.filter((c) => c.is_active).length,
    [categories],
  );

  const filteredRoots = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roots.filter((r) => {
      if (parentFilter !== 'ALL' && r.id !== parentFilter) return false;
      if (!q) return true;
      const matchesRoot =
        r.name_nl.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q);
      const matchesChild = categories
        .filter((c) => c.parent_id === r.id)
        .some((c) => c.name_nl.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q));
      return matchesRoot || matchesChild;
    });
  }, [roots, categories, parentFilter, search]);

  const openNew = (defaultParentId = '') => {
    setEditing(null);
    setModalTab('general');
    setNameNl('');
    setSlug('');
    setSlugTouched(false);
    setParentId(defaultParentId);
    setDescriptionNl('');
    setBottomContentNl('');
    setFaqs([]);
    setIconName(defaultParentId ? 'Folder' : 'Home');
    setMetaTitle('');
    setMetaDescription('');
    setCanonicalUrl('');
    setRobotsIndex(true);
    const siblingCount = defaultParentId
      ? categories.filter((c) => c.parent_id === defaultParentId).length
      : roots.length;
    setSortOrder(siblingCount + 1);
    setIsActive(true);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (cat: AdminCategory, tab: ModalTab = 'general') => {
    setEditing(cat);
    setModalTab(tab);
    setNameNl(cat.name_nl);
    setSlug(cat.slug);
    setSlugTouched(true);
    setParentId(cat.parent_id ?? '');
    setDescriptionNl(cat.description_nl);
    setBottomContentNl(cat.bottom_content_nl ?? '');
    setFaqs(Array.isArray(cat.faqs) ? cat.faqs.map((f) => ({ ...f })) : []);
    setIconName(cat.icon_name || 'Folder');
    setMetaTitle(cat.meta_title);
    setMetaDescription(cat.meta_description);
    setCanonicalUrl(cat.canonical_url ?? '');
    setRobotsIndex(cat.robots_index !== false);
    setSortOrder(cat.sort_order);
    setIsActive(cat.is_active);
    setError(null);
    setFormOpen(true);
  };

  const addFaq = () => {
    setFaqs((prev) => [...prev, { question: '', answer: '' }]);
  };

  const updateFaq = (index: number, field: keyof CategoryFaqItem, value: string) => {
    setFaqs((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };

  const removeFaq = (index: number) => {
    setFaqs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const cleanedFaqs = faqs
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter((f) => f.question && f.answer);

      const payload = {
        name_nl: nameNl.trim(),
        slug: slugifyNl(slug || nameNl),
        parent_id: parentId || null,
        description_nl: descriptionNl,
        bottom_content_nl: bottomContentNl,
        faqs: cleanedFaqs,
        meta_title: metaTitle.trim(),
        meta_description: metaDescription.trim(),
        canonical_url: canonicalUrl.trim(),
        robots_index: robotsIndex,
        sort_order: Number(sortOrder) || 0,
        is_active: isActive,
        icon_name: iconName || 'Folder',
      };
      if (editing) {
        const res = await apiRequest<{ redirectedFrom?: string | null }>(
          `/api/admin/comparison/categories/${editing.id}`,
          { method: 'PUT', body: JSON.stringify(payload) },
        );
        onToast(
          res.redirectedFrom
            ? `Categorie bijgewerkt · 308 redirect aangemaakt van ${res.redirectedFrom}`
            : 'Categorie en SEO-instellingen opgeslagen.',
        );
      } else {
        await apiRequest('/api/admin/comparison/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast(parentId ? 'Nieuwe subcategorie toegevoegd.' : 'Nieuwe hoofdcategorie aangemaakt.');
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

  const previewPath = `/categorie/${slugifyNl(slug || nameNl || 'categorie')}`;
  const defaultCanonical = `https://dealyx.nl${previewPath}`;
  const serpUrl = canonicalUrl.trim() || defaultCanonical;
  const serpTitle = metaTitle.trim() || `${nameNl || 'Categorie'} vergelijken | Dealyx.nl`;
  const serpDesc =
    metaDescription.trim() ||
    descriptionNl.trim() ||
    `Vergelijk actuele prijzen en aanbiedingen voor ${nameNl || 'deze categorie'} bij Nederlandse webshops op Dealyx.nl.`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
            Home &amp; Garden Categorieën &amp; SEO
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Beheer <strong>Indoor</strong>, <strong>Outdoor</strong>, <strong>Dining &amp; Kitchen</strong>,
            hun subcategorieën, SEO-content onderaan de pagina, FAQs, meta tags en canonical URL’s.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openNew('')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] self-start sm:self-auto shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Nieuwe categorie</span>
        </button>
      </div>

      {/* Live summary stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 max-w-[660px]">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-[12px] font-semibold text-slate-500">Hoofdcategorieën</div>
          <div className="mt-1 text-[24px] font-extrabold text-[#0A3761] tabular-nums">
            {roots.length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-[12px] font-semibold text-slate-500">Subcategorieën</div>
          <div className="mt-1 text-[24px] font-extrabold text-[#FF6600] tabular-nums">
            {subcategoriesCount}
          </div>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-[12px] font-semibold text-slate-500">Actief</div>
          <div className="mt-1 text-[24px] font-extrabold text-[#047857] tabular-nums">
            {activeCount}
          </div>
        </div>
      </div>

      {/* Search & Parent filter */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="flex h-11 flex-1 max-w-md items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 shadow-xs focus-within:border-[#0A3761]">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Zoek categorie of subcategorie..."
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

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => setParentFilter('ALL')}
            className={`min-h-[40px] rounded-lg px-3.5 text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 ${
              parentFilter === 'ALL'
                ? 'bg-[#0A3761] text-white'
                : 'border border-[#E2E8F0] bg-white text-[#0A3761] hover:border-[#FF6600]'
            }`}
          >
            Alle ({roots.length})
          </button>
          {roots.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setParentFilter(r.id)}
              className={`min-h-[40px] rounded-lg px-3.5 text-[13px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                parentFilter === r.id
                  ? 'bg-[#FF6600] text-white'
                  : 'border border-[#E2E8F0] bg-white text-[#0A3761] hover:border-[#FF6600]'
              }`}
            >
              {r.name_nl}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped Parent + Subcategory Cards */}
      <div className="space-y-5">
        {filteredRoots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            Geen categorieën gevonden.
          </div>
        ) : (
          filteredRoots.map((root) => {
            const q = search.trim().toLowerCase();
            const children = categories
              .filter((c) => c.parent_id === root.id)
              .filter(
                (c) =>
                  !q ||
                  root.name_nl.toLowerCase().includes(q) ||
                  c.name_nl.toLowerCase().includes(q) ||
                  c.slug.toLowerCase().includes(q),
              )
              .sort((a, b) => a.sort_order - b.sort_order);

            return (
              <section
                key={root.id}
                className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white"
              >
                {/* Parent header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 bg-[#F8FAFC] px-5 py-4">
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0A3761] text-white">
                      <FolderTree className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[17px] font-extrabold text-[#0A3761]">
                          {root.name_nl}
                        </h2>
                        <span className="font-mono text-[12px] text-slate-500">
                          /{root.slug}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            root.is_active
                              ? 'bg-[#ECFDF5] text-[#047857]'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {root.is_active ? 'Actief' : 'Verborgen'}
                        </span>
                        {root.robots_index === false && (
                          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                            noindex
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-slate-500 tabular-nums">
                        {children.length} subcategorieën · {root.product_count ?? 0} producten ·{' '}
                        {root.faqs?.length ?? 0} FAQs
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openNew(root.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0A3761] px-3 py-1.5 text-[12px] font-bold text-white hover:bg-[#11497D]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Subcategorie</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(root, 'seo')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#0A3761] hover:bg-slate-100"
                    >
                      <Globe className="h-3.5 w-3.5 text-[#FF6600]" />
                      <span>SEO</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(root, 'general')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Bewerk</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(root)}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Verwijder ${root.name_nl}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Subcategories table */}
                {children.length === 0 ? (
                  <div className="px-5 py-6 text-[13.5px] text-slate-500 flex items-center justify-between gap-3">
                    <span>Nog geen subcategorieën onder {root.name_nl}.</span>
                    <button
                      type="button"
                      onClick={() => openNew(root.id)}
                      className="font-bold text-[#FF6600] hover:underline"
                    >
                      + Eerste subcategorie toevoegen
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[660px] text-left border-collapse text-[13.5px]">
                      <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        <tr>
                          <th className="px-5 py-2.5">Subcategorie</th>
                          <th className="px-5 py-2.5">SEO Slug</th>
                          <th className="px-5 py-2.5">Producten</th>
                          <th className="px-5 py-2.5">SEO / FAQs</th>
                          <th className="px-5 py-2.5">Status</th>
                          <th className="px-5 py-2.5 text-right">Acties</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {children.map((sub) => (
                          <tr key={sub.id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3 font-semibold text-[#0A3761]">
                              <span className="inline-flex items-center gap-2">
                                <CornerDownRight className="h-3.5 w-3.5 text-slate-400" />
                                <span>{sub.name_nl}</span>
                              </span>
                            </td>
                            <td className="px-5 py-3 font-mono text-[12px] text-slate-600">
                              /{sub.slug}
                            </td>
                            <td className="px-5 py-3 tabular-nums font-semibold text-slate-700">
                              {sub.product_count ?? 0}
                            </td>
                            <td className="px-5 py-3 text-[12px] text-slate-600 tabular-nums">
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10.5px] font-bold ${
                                    sub.robots_index === false
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-sky-50 text-[#0A3761]'
                                  }`}
                                >
                                  {sub.robots_index === false ? 'noindex' : 'index'}
                                </span>
                                <span>{sub.faqs?.length ?? 0} FAQs</span>
                                {sub.canonical_url?.trim() && (
                                  <span className="text-[#047857] font-semibold">· canonical</span>
                                )}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className={`inline-flex rounded-md px-2 py-0.5 text-[11.5px] font-bold ${
                                  sub.is_active
                                    ? 'bg-[#ECFDF5] text-[#047857]'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {sub.is_active ? 'Actief' : 'Verborgen'}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openEdit(sub, 'content')}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100 mr-1.5"
                                title="Content & FAQs bewerken"
                              >
                                <HelpCircle className="h-3.5 w-3.5 text-[#FF6600]" />
                                <span>FAQs</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(sub, 'general')}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100 mr-1.5"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Bewerk</span>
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
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>

      {/* 3-Tab Create / Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#072746]/55 p-4"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-[740px] max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-[19px] font-extrabold text-[#0A3761]">
                {editing
                  ? `${editing.name_nl} bewerken`
                  : parentId
                    ? 'Nieuwe subcategorie toevoegen'
                    : 'Nieuwe categorie'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="mb-5 flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
              {(
                [
                  { id: 'general', label: 'Algemeen' },
                  { id: 'content', label: `Content & FAQs (${faqs.length})` },
                  { id: 'seo', label: 'SEO & Canonical' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModalTab(tab.id)}
                  className={`flex-1 min-w-[130px] rounded-lg px-3 py-2 text-[13px] font-bold transition-colors ${
                    modalTab === tab.id
                      ? 'bg-[#0A3761] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0A3761]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {modalTab === 'general' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                        Naam *
                      </label>
                      <input
                        required
                        value={nameNl}
                        onChange={(e) => {
                          setNameNl(e.target.value);
                          if (!slugTouched) setSlug(slugifyNl(e.target.value));
                        }}
                        placeholder="bijv. Salontafels"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px] focus:border-[#0A3761] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                        SEO Slug *
                      </label>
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

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                        Hoofdcategorie
                      </label>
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
                      <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                        Icoon
                      </label>
                      <select
                        value={iconName}
                        onChange={(e) => setIconName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px] focus:border-[#0A3761] focus:outline-none"
                      >
                        {ICON_OPTIONS.map((ic) => (
                          <option key={ic} value={ic}>
                            {ic}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                        Volgorde
                      </label>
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
                    <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                      Korte introductietekst (boven de producten)
                    </label>
                    <textarea
                      rows={3}
                      value={descriptionNl}
                      onChange={(e) => setDescriptionNl(e.target.value)}
                      placeholder="Korte samenvatting die bovenaan de categoriepagina wordt getoond..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px] focus:border-[#0A3761] focus:outline-none"
                    />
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
                </>
              )}

              {modalTab === 'content' && (
                <>
                  <div>
                    <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                      SEO tekst onderaan de categoriepagina (Markdown: ## kopjes, - opsomming)
                    </label>
                    <textarea
                      rows={7}
                      value={bottomContentNl}
                      onChange={(e) => setBottomContentNl(e.target.value)}
                      placeholder={`## Waar let je op bij het kopen van ${nameNl || 'deze categorie'}?\n\nSchrijf hier uitgebreide koopgids-informatie voor betere Google-rankings.\n\n- Tip 1: Let op afmetingen en materiaal\n- Tip 2: Vergelijk verzendkosten per webshop`}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[13px] focus:border-[#0A3761] focus:outline-none"
                    />
                    <p className="mt-1 text-[11.5px] text-slate-500">
                      Wordt veilig weergegeven als kopjes, alinea’s en opsommingen onder de productenlijst.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-[14px] font-bold text-[#0A3761]">
                          Veelgestelde vragen (FAQs)
                        </h3>
                        <p className="text-[12px] text-slate-500">
                          Automatisch verrijkt met Google FAQPage structured data (JSON-LD).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addFaq}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0A3761] px-3 py-1.5 text-[12px] font-bold text-white hover:bg-[#11497D] shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>FAQ toevoegen</span>
                      </button>
                    </div>

                    {faqs.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center text-[13px] text-slate-500">
                        Nog geen eigen FAQs ingesteld. Standaard Dealyx FAQs worden gebruikt totdat je er zelf toevoegt.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {faqs.map((item, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11.5px] font-bold uppercase tracking-wider text-[#FF6600]">
                                Vraag {idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeFaq(idx)}
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11.5px] font-semibold text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Verwijder</span>
                              </button>
                            </div>
                            <input
                              value={item.question}
                              onChange={(e) => updateFaq(idx, 'question', e.target.value)}
                              placeholder="Typ de vraag..."
                              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-[13px] focus:border-[#0A3761] focus:outline-none"
                            />
                            <textarea
                              rows={2}
                              value={item.answer}
                              onChange={(e) => updateFaq(idx, 'answer', e.target.value)}
                              placeholder="Typ het antwoord..."
                              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-[13px] focus:border-[#0A3761] focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {modalTab === 'seo' && (
                <>
                  {/* Live Google SERP Preview */}
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Google zoekresultaat voorbeeld
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-1">
                      <div className="text-[12px] text-[#047857] truncate font-medium">
                        {serpUrl}
                      </div>
                      <div className="text-[17px] font-semibold text-[#1a0dab] leading-snug line-clamp-1">
                        {serpTitle}
                      </div>
                      <div className="text-[13px] text-slate-600 leading-relaxed line-clamp-2">
                        {serpDesc}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[12.5px] font-semibold text-slate-700">
                        Meta titel
                      </label>
                      <span
                        className={`text-[11.5px] tabular-nums font-semibold ${
                          metaTitle.length > 65 ? 'text-rose-600' : 'text-slate-400'
                        }`}
                      >
                        {metaTitle.length}/60 aanbevolen
                      </span>
                    </div>
                    <input
                      value={metaTitle}
                      onChange={(e) => setMetaTitle(e.target.value)}
                      placeholder={`${nameNl || 'Categorie'} vergelijken & beste prijzen | Dealyx.nl`}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px] focus:border-[#0A3761] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[12.5px] font-semibold text-slate-700">
                        Meta beschrijving
                      </label>
                      <span
                        className={`text-[11.5px] tabular-nums font-semibold ${
                          metaDescription.length > 165 ? 'text-rose-600' : 'text-slate-400'
                        }`}
                      >
                        {metaDescription.length}/155 aanbevolen
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={metaDescription}
                      onChange={(e) => setMetaDescription(e.target.value)}
                      placeholder={`Vergelijk actuele prijzen voor ${nameNl || 'producten'} bij Nederlandse webshops.`}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px] focus:border-[#0A3761] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                      Canonical URL (optioneel)
                    </label>
                    <input
                      type="url"
                      value={canonicalUrl}
                      onChange={(e) => setCanonicalUrl(e.target.value)}
                      placeholder={defaultCanonical}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[12.5px] focus:border-[#0A3761] focus:outline-none"
                    />
                    <p className="mt-1 text-[11.5px] text-slate-500">
                      Laat leeg om automatisch <span className="font-mono">{defaultCanonical}</span> te gebruiken.
                    </p>
                  </div>

                  <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={robotsIndex}
                      onChange={(e) => setRobotsIndex(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded accent-[#0A3761]"
                    />
                    <div>
                      <div className="text-[13.5px] font-bold text-[#0A3761]">
                        Laat zoekmachines deze categorie indexeren (index, follow)
                      </div>
                      <div className="text-[12px] text-slate-500">
                        Schakel uit om <span className="font-mono">noindex, follow</span> in te stellen en deze URL uit sitemap.xml te verbergen.
                      </div>
                    </div>
                  </label>
                </>
              )}

              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-[13px] text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-[13.5px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Annuleren
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#FF6600] px-5 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60"
                >
                  {saving ? 'Opslaan...' : 'Categorie opslaan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
