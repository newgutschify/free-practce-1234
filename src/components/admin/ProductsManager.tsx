import { ChangeEvent, FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, formatEur, slugifyNl } from '../../lib/api';
import type { AdminCategory } from './CategoriesManager';

export interface AdminMerchant {
  id: string;
  name: string;
  slug: string;
}

export interface AdminOfferForm {
  id?: string;
  merchant_id: string;
  external_product_id?: string | null;
  price_eur: number;
  old_price_eur: number | null;
  shipping_cost_eur: number;
  availability_status: 'in_stock' | 'limited' | 'out_of_stock' | 'preorder';
  delivery_text: string;
  affiliate_url: string;
}

export interface AdminProduct {
  id: string;
  title_nl: string;
  slug: string;
  brand: string;
  sku: string | null;
  ean_gtin: string | null;
  description_nl: string;
  image_url: string;
  specs: string[];
  primary_category_id: string;
  category_ids: string[];
  lowest_price_eur: number;
  original_price_eur: number;
  rating_avg: number;
  review_count: number;
  is_featured: boolean;
  status: 'draft' | 'published' | 'archived';
  offers: AdminOfferForm[];
  store_count?: number;
  drop_percent?: number;
}

interface ProductsManagerProps {
  products: AdminProduct[];
  categories: AdminCategory[];
  merchants: AdminMerchant[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ProductsManager({
  products,
  categories,
  merchants,
  onRefresh,
  onToast,
}: ProductsManagerProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [titleNl, setTitleNl] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [brand, setBrand] = useState('');
  const [ean, setEan] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [specsText, setSpecsText] = useState('');
  const [primaryCategoryId, setPrimaryCategoryId] = useState(categories[0]?.id ?? '');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [originalPrice, setOriginalPrice] = useState(0);
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('published');
  const [isFeatured, setIsFeatured] = useState(false);
  const [offers, setOffers] = useState<AdminOfferForm[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setTitleNl('');
    setSlug('');
    setSlugTouched(false);
    setBrand('');
    setEan('');
    setDescription('');
    setImageUrl('');
    setSpecsText('');
    const firstCat = categories[0]?.id ?? '';
    setPrimaryCategoryId(firstCat);
    setCategoryIds(firstCat ? [firstCat] : []);
    setOriginalPrice(0);
    setStatus('published');
    setIsFeatured(true);
    setOffers([
      {
        merchant_id: merchants[0]?.id ?? 'bol',
        price_eur: 99,
        old_price_eur: 129,
        shipping_cost_eur: 0,
        availability_status: 'in_stock',
        delivery_text: 'Morgen in huis',
        affiliate_url: 'https://www.bol.com',
      },
    ]);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (p: AdminProduct) => {
    setEditing(p);
    setTitleNl(p.title_nl);
    setSlug(p.slug);
    setSlugTouched(true);
    setBrand(p.brand);
    setEan(p.ean_gtin ?? '');
    setDescription(p.description_nl);
    setImageUrl(p.image_url);
    setSpecsText((p.specs ?? []).join('\n'));
    setPrimaryCategoryId(p.primary_category_id);
    setCategoryIds(p.category_ids?.length ? p.category_ids : [p.primary_category_id]);
    setOriginalPrice(p.original_price_eur);
    setStatus(p.status);
    setIsFeatured(p.is_featured);
    setOffers(
      p.offers.map((o) => ({
        id: o.id,
        merchant_id: o.merchant_id,
        external_product_id: o.external_product_id ?? null,
        price_eur: o.price_eur,
        old_price_eur: o.old_price_eur ?? null,
        shipping_cost_eur: o.shipping_cost_eur,
        availability_status: o.availability_status,
        delivery_text: o.delivery_text,
        affiliate_url: o.affiliate_url,
      })),
    );
    setError(null);
    setFormOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const data = await apiRequest<{ url: string }>('/api/admin/upload-image', {
        method: 'POST',
        body: fd,
      });
      setImageUrl(data.url);
      onToast('Afbeelding succesvol geüpload.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload mislukt.');
    } finally {
      setUploading(false);
    }
  };

  const addOfferRow = () => {
    setOffers((prev) => [
      ...prev,
      {
        merchant_id: merchants[0]?.id ?? 'bol',
        price_eur: 0,
        old_price_eur: null,
        shipping_cost_eur: 0,
        availability_status: 'in_stock',
        delivery_text: '1–2 werkdagen',
        affiliate_url: 'https://www.bol.com',
      },
    ]);
  };

  const updateOffer = (idx: number, patch: Partial<AdminOfferForm>) => {
    setOffers((prev) => prev.map((o, i) => (i === idx ? { ...o, ...patch } : o)));
  };

  const removeOffer = (idx: number) => {
    setOffers((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleCategory = (catId: string) => {
    setCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title_nl: titleNl,
        slug: slugifyNl(slug || titleNl),
        brand,
        ean_gtin: ean || null,
        description_nl: description,
        image_url: imageUrl,
        specs: specsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        primary_category_id: primaryCategoryId,
        category_ids: categoryIds.includes(primaryCategoryId)
          ? categoryIds
          : [primaryCategoryId, ...categoryIds],
        original_price_eur: Number(originalPrice) || 0,
        is_featured: isFeatured,
        status,
        offers,
      };
      if (editing) {
        const res = await apiRequest<{ redirectedFrom?: string | null }>(
          `/api/admin/comparison/products/${editing.id}`,
          { method: 'PUT', body: JSON.stringify(payload) },
        );
        onToast(
          res.redirectedFrom
            ? `Product opgeslagen · 308 redirect van /${res.redirectedFrom}`
            : 'Product & aanbiedingen opgeslagen.',
        );
      } else {
        await apiRequest('/api/admin/comparison/products', { method: 'POST', body: JSON.stringify(payload) });
        onToast('Product toegevoegd.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: AdminProduct) => {
    try {
      await apiRequest(`/api/admin/comparison/products/${p.id}`, { method: 'DELETE' });
      onToast(`${p.title_nl} verwijderd.`);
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
            Producten &amp; Winkelaanbiedingen
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Voeg handmatig producten en meerdere winkelaanbiedingen toe. De laagste prijs en prijshistorie worden automatisch bijgewerkt.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Nieuw product</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13.5px]">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[12px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">EAN / Merk</th>
              <th className="px-4 py-3">Laagste prijs</th>
              <th className="px-4 py-3">Winkels</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3 min-w-[220px]">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.title_nl} className="h-11 w-11 rounded-lg border border-slate-200 bg-white object-contain p-1 shrink-0" />
                    ) : (
                      <div className="h-11 w-11 rounded-lg border border-slate-200 bg-slate-50 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-[#0F172A] truncate max-w-[280px]">{p.title_nl}</div>
                      <div className="font-mono text-[11px] text-slate-500 truncate">/{p.slug}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="text-[12px] font-bold uppercase text-slate-500">{p.brand || '—'}</div>
                  <div className="font-mono text-[11.5px] text-slate-400">{p.ean_gtin || 'Geen EAN'}</div>
                </td>
                <td className="px-4 py-3 tabular-nums">
                  <div className="font-extrabold text-[#0A3761]">{formatEur(p.lowest_price_eur)}</div>
                  {p.original_price_eur > p.lowest_price_eur && (
                    <div className="text-[11.5px] text-[#047857] font-semibold">
                      was {formatEur(p.original_price_eur)}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 tabular-nums font-semibold text-slate-700">
                  {p.offers.length}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-md px-2 py-0.5 text-[11.5px] font-bold ${
                      p.status === 'published'
                        ? 'bg-[#ECFDF5] text-[#047857]'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {p.status === 'published' ? 'Gepubliceerd' : p.status === 'draft' ? 'Concept' : 'Archief'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100 mr-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Bewerken</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="inline-flex items-center justify-center rounded-md border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Verwijder ${p.title_nl}`}
                  >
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
          <div className="animate-modal-pop w-full max-w-[880px] max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
              <h2 className="text-[20px] font-extrabold text-[#0A3761]">
                {editing ? 'Product & aanbiedingen bewerken' : 'Nieuw product aanmaken'}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Producttitel (NL)</label>
                  <input
                    required
                    value={titleNl}
                    onChange={(e) => {
                      setTitleNl(e.target.value);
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
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Merk</label>
                  <input value={brand} onChange={(e) => setBrand(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">EAN / GTIN</label>
                  <input value={ean} onChange={(e) => setEan(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[13px]" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                    Categorie / Subcategorie
                  </label>
                  <select
                    value={primaryCategoryId}
                    onChange={(e) => setPrimaryCategoryId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px]"
                  >
                    {categories
                      .filter((c) => !c.parent_id)
                      .map((parent) => {
                        const subs = categories.filter((c) => c.parent_id === parent.id);
                        return (
                          <optgroup key={parent.id} label={parent.name_nl}>
                            <option value={parent.id}>{parent.name_nl} (algemeen)</option>
                            {subs.map((sub) => (
                              <option key={sub.id} value={sub.id}>
                                {parent.name_nl} › {sub.name_nl}
                              </option>
                            ))}
                          </optgroup>
                        );
                      })}
                  </select>
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Adviesprijs (€)</label>
                  <input type="number" step="0.01" min={0} value={originalPrice} onChange={(e) => setOriginalPrice(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px] tabular-nums" />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Status</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value as 'draft' | 'published' | 'archived')} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px]">
                    <option value="published">Gepubliceerd</option>
                    <option value="draft">Concept</option>
                    <option value="archived">Gearchiveerd</option>
                  </select>
                </div>
              </div>

              {/* Multi-category assignment grouped by parent */}
              <div className="space-y-3">
                <div className="text-[12.5px] font-semibold text-slate-700">
                  Extra categorieën (gegroepeerd per hoofdcategorie)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {categories
                    .filter((c) => !c.parent_id)
                    .map((parent) => {
                      const subs = categories.filter((c) => c.parent_id === parent.id);
                      return (
                        <div
                          key={parent.id}
                          className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2"
                        >
                          <div className="text-[12px] font-extrabold uppercase tracking-wider text-[#0A3761]">
                            {parent.name_nl}
                          </div>
                          <div className="flex flex-col gap-1.5">
                            {subs.map((cat) => {
                              const checked =
                                categoryIds.includes(cat.id) || cat.id === primaryCategoryId;
                              return (
                                <label
                                  key={cat.id}
                                  className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[12.5px] cursor-pointer ${
                                    checked
                                      ? 'border-[#0A3761] bg-white text-[#0A3761] font-semibold'
                                      : 'border-transparent text-slate-600 hover:bg-white'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={cat.id === primaryCategoryId}
                                    onChange={() => toggleCategory(cat.id)}
                                    className="accent-[#0A3761]"
                                  />
                                  <span className="truncate">{cat.name_nl}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Image URL + upload */}
              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Productafbeelding (URL of upload)</label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://... of upload bestand" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
                  <label className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-[#F8FAFC] px-4 py-2 text-[13px] font-semibold text-[#0A3761] hover:bg-slate-100 cursor-pointer whitespace-nowrap">
                    <Upload className="h-4 w-4" />
                    <span>{uploading ? 'Uploaden...' : 'Upload afbeelding'}</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={handleImageUpload} />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Beschrijving</label>
                  <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Specificaties (1 per regel)</label>
                  <textarea rows={3} value={specsText} onChange={(e) => setSpecsText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-[13.5px] font-medium text-slate-700">
                <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="h-4 w-4 accent-[#FF6600]" />
                <span>Uitgelicht op de homepage</span>
              </label>

              {/* Multi-Merchant Offers */}
              <div className="border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-[15px] font-bold text-[#0A3761]">
                    Winkelaanbiedingen ({offers.length})
                  </h3>
                  <button type="button" onClick={addOfferRow} className="inline-flex items-center gap-1 rounded-lg border border-[#0A3761]/30 px-3 py-1.5 text-[12.5px] font-bold text-[#0A3761] hover:bg-[#F0F4F8]">
                    <Plus className="h-3.5 w-3.5" />
                    <span>Winkel toevoegen</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {offers.map((offer, idx) => (
                    <div key={offer.id ?? idx} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                      <select
                        value={offer.merchant_id}
                        onChange={(e) => updateOffer(idx, { merchant_id: e.target.value })}
                        className="md:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px]"
                      >
                        {merchants.map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        placeholder="Prijs"
                        value={offer.price_eur}
                        onChange={(e) => updateOffer(idx, { price_eur: Number(e.target.value) })}
                        className="md:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px] tabular-nums"
                      />
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        placeholder="Verzending"
                        value={offer.shipping_cost_eur}
                        onChange={(e) => updateOffer(idx, { shipping_cost_eur: Number(e.target.value) })}
                        className="md:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px] tabular-nums"
                      />
                      <select
                        value={offer.availability_status}
                        onChange={(e) => updateOffer(idx, { availability_status: e.target.value as AdminOfferForm['availability_status'] })}
                        className="md:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px]"
                      >
                        <option value="in_stock">Op voorraad</option>
                        <option value="limited">Beperkt</option>
                        <option value="preorder">Pre-order</option>
                        <option value="out_of_stock">Uitverkocht</option>
                      </select>
                      <input
                        required
                        placeholder="https://affiliate-url..."
                        value={offer.affiliate_url}
                        onChange={(e) => updateOffer(idx, { affiliate_url: e.target.value })}
                        className="md:col-span-3 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[12.5px]"
                      />
                      <button
                        type="button"
                        onClick={() => removeOffer(idx)}
                        className="md:col-span-1 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:text-rose-600 py-2"
                        aria-label="Verwijder aanbieding"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-[13px] text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-[13.5px] font-semibold text-slate-700 hover:bg-slate-50">
                  Annuleren
                </button>
                <button type="submit" disabled={saving} className="rounded-lg bg-[#FF6600] px-5 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60">
                  {saving ? 'Opslaan...' : 'Product opslaan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
