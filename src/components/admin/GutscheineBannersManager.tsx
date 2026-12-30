import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AdminCpnBrand } from './GutscheineBrandsManager';

export interface AdminCpnBanner {
  id: string;
  badge: 'Gesponsord' | 'HOT DEAL' | 'GESPONSERT' | 'HOT OFFER';
  title: string;
  subtitle?: string;
  shop_name: string;
  shop_slug?: string;
  discount_text: string;
  image_url: string;
  affiliate_url: string;
  placement?: 'hero' | 'highlight';
  is_sponsored?: boolean;
  is_active: boolean;
}

interface GutscheineBannersManagerProps {
  banners: AdminCpnBanner[];
  brands: AdminCpnBrand[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function GutscheineBannersManager({
  banners,
  brands,
  onRefresh,
  onToast,
}: GutscheineBannersManagerProps) {
  const [sectionFilter, setSectionFilter] = useState<'hero' | 'highlight'>('hero');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCpnBanner | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [placement, setPlacement] = useState<'hero' | 'highlight'>('hero');
  const [badge, setBadge] = useState<'Gesponsord' | 'HOT DEAL'>('Gesponsord');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopSlug, setShopSlug] = useState('');
  const [discountText, setDiscountText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [affiliateUrl, setAffiliateUrl] = useState('https://');
  const [isSponsored, setIsSponsored] = useState(true);
  const [isActive, setIsActive] = useState(true);

  const heroBanners = useMemo(
    () => banners.filter((b) => (b.placement || 'hero') === 'hero'),
    [banners],
  );
  const highlightBanners = useMemo(
    () => banners.filter((b) => b.placement === 'highlight'),
    [banners],
  );
  const visibleList = sectionFilter === 'hero' ? heroBanners : highlightBanners;

  const openNew = (defaultPlacement: 'hero' | 'highlight') => {
    setEditing(null);
    setPlacement(defaultPlacement);
    setBadge(defaultPlacement === 'hero' ? 'HOT DEAL' : 'Gesponsord');
    setTitle('');
    setSubtitle('');
    setShopName('');
    setShopSlug('');
    setDiscountText('');
    setImageUrl('');
    setAffiliateUrl('https://');
    setIsSponsored(defaultPlacement === 'highlight');
    setIsActive(true);
    setFormOpen(true);
  };

  const openEdit = (b: AdminCpnBanner) => {
    setEditing(b);
    setPlacement(b.placement === 'highlight' ? 'highlight' : 'hero');
    setBadge(
      b.badge === 'HOT DEAL' || b.badge === 'HOT OFFER' ? 'HOT DEAL' : 'Gesponsord',
    );
    setTitle(b.title);
    setSubtitle(b.subtitle ?? '');
    setShopName(b.shop_name);
    setShopSlug(b.shop_slug ?? '');
    setDiscountText(b.discount_text);
    setImageUrl(b.image_url);
    setAffiliateUrl(b.affiliate_url);
    setIsSponsored(b.is_sponsored ?? b.badge !== 'HOT DEAL');
    setIsActive(b.is_active);
    setFormOpen(true);
  };

  const handleBrandQuickSelect = (brandId: string) => {
    const found = brands.find((b) => b.id === brandId);
    if (!found) return;
    setShopName(found.name);
    setShopSlug(found.slug);
    if (!affiliateUrl || affiliateUrl === 'https://') {
      setAffiliateUrl(found.affiliate_url || found.website_url);
    }
  };

  const handleUploadImage = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest<{ url: string }>('/api/admin/upload-image', {
        method: 'POST',
        body: fd,
      });
      setImageUrl(res.url);
      onToast('Banner afbeelding geüpload.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Upload mislukt.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!imageUrl.trim()) {
      onToast('Upload eerst een banner afbeelding of vul een afbeeldings-URL in.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        placement,
        badge,
        title,
        subtitle,
        shop_name: shopName,
        shop_slug: shopSlug,
        discount_text: discountText,
        image_url: imageUrl.trim(),
        affiliate_url: affiliateUrl.trim(),
        is_sponsored: isSponsored,
        is_active: isActive,
      };
      if (editing) {
        await apiRequest(`/api/admin/gutscheine/banners/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('Banner bijgewerkt.');
      } else {
        await apiRequest('/api/admin/gutscheine/banners', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Nieuwe banner toegevoegd.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (banner: AdminCpnBanner) => {
    try {
      await apiRequest(`/api/admin/gutscheine/banners/${banner.id}`, {
        method: 'DELETE',
      });
      onToast('Banner verwijderd.');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Verwijderen mislukt.');
    }
  };

  const handleToggleActive = async (banner: AdminCpnBanner) => {
    try {
      await apiRequest(`/api/admin/gutscheine/banners/${banner.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          placement: banner.placement === 'highlight' ? 'highlight' : 'hero',
          badge:
            banner.badge === 'HOT DEAL' || banner.badge === 'HOT OFFER'
              ? 'HOT DEAL'
              : 'Gesponsord',
          title: banner.title,
          subtitle: banner.subtitle ?? '',
          shop_name: banner.shop_name,
          shop_slug: banner.shop_slug ?? '',
          discount_text: banner.discount_text,
          image_url: banner.image_url,
          affiliate_url: banner.affiliate_url,
          is_sponsored: banner.is_sponsored ?? banner.badge !== 'HOT DEAL',
          is_active: !banner.is_active,
        }),
      });
      onToast(banner.is_active ? 'Banner verborgen.' : 'Banner geactiveerd.');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Status wijzigen mislukt.');
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const listIds = visibleList.map((b) => b.id);
    const target = index + direction;
    if (target < 0 || target >= listIds.length) return;
    [listIds[index], listIds[target]] = [listIds[target], listIds[index]];
    const otherIds = banners
      .filter((b) => !listIds.includes(b.id))
      .map((b) => b.id);
    try {
      await apiRequest('/api/admin/gutscheine/banners/reorder', {
        method: 'POST',
        body: JSON.stringify({
          orderedIds:
            sectionFilter === 'hero'
              ? [...listIds, ...otherIds]
              : [...otherIds, ...listIds],
        }),
      });
      onToast('Volgorde bijgewerkt.');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Volgorde wijzigen mislukt.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-[24px] font-extrabold text-[#0A3761]">
            Home Hero Slider &amp; Sponsored Banners (Dealyx)
          </h1>
          <p className="mt-1 text-[13.5px] text-slate-600">
            Beheer de 3 roterende Hero-banners (7s slider) en de 2 grote gesponsorde banners op{' '}
            <strong className="text-[#0A3761]">/kortingscode</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openNew(sectionFilter)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6600] px-4 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#E55B00] transition-colors shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>
            {sectionFilter === 'hero' ? 'Nieuwe Hero Banner' : 'Nieuwe Sponsored Banner'}
          </span>
        </button>
      </div>

      {/* Placement Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSectionFilter('hero')}
          className={`rounded-xl px-4 py-2.5 text-[13.5px] font-bold transition-colors ${
            sectionFilter === 'hero'
              ? 'bg-[#0A3761] text-white'
              : 'border border-[#E2E8F0] bg-white text-slate-700 hover:border-[#0A3761]'
          }`}
        >
          Hero Slider Banners ({heroBanners.length})
        </button>
        <button
          type="button"
          onClick={() => setSectionFilter('highlight')}
          className={`rounded-xl px-4 py-2.5 text-[13.5px] font-bold transition-colors ${
            sectionFilter === 'highlight'
              ? 'bg-[#0A3761] text-white'
              : 'border border-[#E2E8F0] bg-white text-slate-700 hover:border-[#0A3761]'
          }`}
        >
          Gesponsorde Full Banners ({highlightBanners.length})
        </button>
      </div>

      {/* Helpful info strip */}
      <div className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-[13px] text-slate-600">
        {sectionFilter === 'hero' ? (
          <span>
            De <strong>eerste 3 actieve Hero-banners</strong> worden automatisch getoond in de
            slider op de homepage (wisselt elke 7 seconden, swipeable op mobiel). Aanbevolen
            formaat: <strong>16:9 widescreen (bijv. 1600×900 px)</strong>.
          </span>
        ) : (
          <span>
            De <strong>eerste 2 actieve Sponsored Full Banners</strong> worden side-by-side onder
            de categorieën getoond. Aanbevolen formaat: <strong>16:9 landscape</strong>.
          </span>
        )}
      </div>

      {/* Banners Grid */}
      {visibleList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <ImageIcon className="mx-auto h-9 w-9 text-slate-400" />
          <p className="mt-3 text-[14.5px] font-bold text-[#0A3761]">
            Nog geen banners in deze sectie.
          </p>
          <button
            type="button"
            onClick={() => openNew(sectionFilter)}
            className="mt-3 text-[13.5px] font-bold text-[#FF6600] hover:underline"
          >
            Voeg de eerste banner toe
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleList.map((banner, idx) => (
            <article
              key={banner.id}
              className={`rounded-2xl border bg-white overflow-hidden transition-all ${
                banner.is_active ? 'border-[#E2E8F0]' : 'border-dashed border-slate-300 opacity-70'
              }`}
            >
              <div className="relative aspect-[16/8] w-full bg-slate-100 overflow-hidden">
                <img
                  src={banner.image_url}
                  alt={banner.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#072746]/80 via-[#072746]/25 to-transparent" />
                <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#0A3761]/90 px-2 py-0.5 text-[11px] font-extrabold text-white">
                    #{idx + 1}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                      banner.badge === 'HOT DEAL' || banner.badge === 'HOT OFFER'
                        ? 'bg-[#FF6600] text-white'
                        : 'bg-white text-[#0A3761]'
                    }`}
                  >
                    {banner.badge === 'GESPONSERT' ? 'Gesponsord' : banner.badge}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      banner.is_active
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-600 text-white'
                    }`}
                  >
                    {banner.is_active ? 'Actief' : 'Verborgen'}
                  </span>
                </div>
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <div className="text-[12px] font-bold text-amber-300 tabular-nums">
                    {banner.shop_name} · {banner.discount_text}
                  </div>
                  <div className="text-[15px] font-extrabold leading-snug line-clamp-1">
                    {banner.title}
                  </div>
                </div>
              </div>

              <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-slate-600 hover:border-[#0A3761] hover:text-[#0A3761] disabled:opacity-35"
                    title="Omhoog"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === visibleList.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-slate-600 hover:border-[#0A3761] hover:text-[#0A3761] disabled:opacity-35"
                    title="Omlaag"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(banner)}
                    className="ml-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-[12px] font-bold text-[#0A3761] hover:bg-slate-50"
                  >
                    {banner.is_active ? 'Verberg' : 'Activeer'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={banner.affiliate_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-slate-600 hover:text-[#FF6600]"
                    title="Open link"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => openEdit(banner)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[12.5px] font-bold text-[#0A3761] hover:border-[#0A3761]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Bewerk</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(banner)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                    title="Verwijder banner"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Form */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-[660px] max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-[#E2E8F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between bg-[#0A3761] px-5 py-4 text-white">
              <h2 className="text-[16.5px] font-extrabold">
                {editing ? 'Banner bewerken' : 'Nieuwe banner toevoegen'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-[12.5px] font-bold text-[#0A3761]">Plaatsing</span>
                  <select
                    value={placement}
                    onChange={(e) => setPlacement(e.target.value as 'hero' | 'highlight')}
                    className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] bg-white focus:border-[#FF6600] focus:outline-none"
                  >
                    <option value="hero">Hero Slider (bovenaan, 7s)</option>
                    <option value="highlight">Sponsored Full Banner (onder categorieën)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[12.5px] font-bold text-[#0A3761]">Label / Badge</span>
                  <select
                    value={badge}
                    onChange={(e) => {
                      const next = e.target.value as 'Gesponsord' | 'HOT DEAL';
                      setBadge(next);
                      setIsSponsored(next === 'Gesponsord');
                    }}
                    className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] bg-white focus:border-[#FF6600] focus:outline-none"
                  >
                    <option value="Gesponsord">Gesponsord</option>
                    <option value="HOT DEAL">HOT DEAL</option>
                  </select>
                </label>
              </div>

              {/* Quick select from existing stores */}
              <label className="block">
                <span className="text-[12.5px] font-bold text-[#0A3761]">
                  Snel invullen vanuit bestaande winkel (optioneel)
                </span>
                <select
                  defaultValue=""
                  onChange={(e) => handleBrandQuickSelect(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] bg-[#F8FAFC] focus:border-[#FF6600] focus:outline-none"
                >
                  <option value="">— Kies een winkel —</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} (/kortingscode/{b.slug})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-[12.5px] font-bold text-[#0A3761]">Winkelnaam *</span>
                  <input
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="bijv. Praxis"
                    className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] focus:border-[#FF6600] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-[12.5px] font-bold text-[#0A3761]">Winkelslug</span>
                  <input
                    value={shopSlug}
                    onChange={(e) => setShopSlug(e.target.value.toLowerCase())}
                    placeholder="bijv. praxis"
                    className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] focus:border-[#FF6600] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-[12.5px] font-bold text-[#0A3761]">Kortingstekst *</span>
                  <input
                    required
                    value={discountText}
                    onChange={(e) => setDiscountText(e.target.value)}
                    placeholder="bijv. Tot -30%"
                    className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] focus:border-[#FF6600] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-[12.5px] font-bold text-[#0A3761]">Hoofdtitel *</span>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="bijv. Voorjaarsdeals: Tot 30% korting op loungesets"
                  className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] focus:border-[#FF6600] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[12.5px] font-bold text-[#0A3761]">Ondertitel</span>
                <textarea
                  rows={2}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Korte toelichting onder de titel..."
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] p-3 text-[13.5px] focus:border-[#FF6600] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[12.5px] font-bold text-[#0A3761]">Doel / Affiliate URL *</span>
                <input
                  required
                  type="url"
                  value={affiliateUrl}
                  onChange={(e) => setAffiliateUrl(e.target.value)}
                  placeholder="https://www.praxis.nl"
                  className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] px-3 text-[13.5px] focus:border-[#FF6600] focus:outline-none"
                />
              </label>

              {/* Image Upload + URL */}
              <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-[#0A3761]">
                    Banner afbeelding * (aanbevolen 16:9)
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0A3761] px-3 py-1.5 text-[12px] font-bold text-white hover:bg-[#11497D]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading ? 'Uploaden...' : 'Upload afbeelding'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={uploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadImage(file);
                      }}
                    />
                  </label>
                </div>

                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Of plak een afbeeldings-URL (/uploads/... of https://...)"
                  className="h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-[13px] focus:border-[#FF6600] focus:outline-none"
                />

                {imageUrl && (
                  <div className="relative mt-2 aspect-[16/7] w-full overflow-hidden rounded-lg border border-[#E2E8F0] bg-slate-200">
                    <img
                      src={imageUrl}
                      alt="Banner preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0A3761] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isSponsored}
                    onChange={(e) => setIsSponsored(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#FF6600]"
                  />
                  <span>Markeer als Gesponsord (rel=&quot;sponsored&quot;)</span>
                </label>

                <label className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0A3761] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#10B981]"
                  />
                  <span>Actief op homepage</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-[#CBD5E1] px-4 py-2 text-[13.5px] font-bold text-slate-700 hover:bg-slate-50"
                >
                  Annuleren
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#FF6600] px-5 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60"
                >
                  {saving ? 'Opslaan...' : editing ? 'Wijzigingen opslaan' : 'Banner toevoegen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
