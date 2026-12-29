import { FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AdminCategory } from './CategoriesManager';
import type { AdminMerchant } from './ProductsManager';

export interface AdminCoupon {
  id: string;
  merchant_id: string;
  title_nl: string;
  description_nl: string;
  code: string | null;
  discount_label: string;
  min_spend_eur: number | null;
  affiliate_url: string;
  category_id: string | null;
  verified_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  terms: string[];
}

interface CouponsManagerProps {
  coupons: AdminCoupon[];
  merchants: AdminMerchant[];
  categories: AdminCategory[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function CouponsManager({
  coupons,
  merchants,
  categories,
  onRefresh,
  onToast,
}: CouponsManagerProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCoupon | null>(null);
  const [merchantId, setMerchantId] = useState(merchants[0]?.id ?? 'bol');
  const [titleNl, setTitleNl] = useState('');
  const [descriptionNl, setDescriptionNl] = useState('');
  const [code, setCode] = useState('');
  const [discountLabel, setDiscountLabel] = useState('');
  const [minSpend, setMinSpend] = useState('');
  const [affiliateUrl, setAffiliateUrl] = useState('https://www.bol.com');
  const [categoryId, setCategoryId] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [termsText, setTermsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setMerchantId(merchants[0]?.id ?? 'bol');
    setTitleNl('');
    setDescriptionNl('');
    setCode('');
    setDiscountLabel('10% KORTING');
    setMinSpend('');
    setAffiliateUrl('https://www.bol.com');
    setCategoryId('');
    setExpiresAt('');
    setIsActive(true);
    setTermsText('');
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (c: AdminCoupon) => {
    setEditing(c);
    setMerchantId(c.merchant_id);
    setTitleNl(c.title_nl);
    setDescriptionNl(c.description_nl);
    setCode(c.code ?? '');
    setDiscountLabel(c.discount_label);
    setMinSpend(c.min_spend_eur !== null ? String(c.min_spend_eur) : '');
    setAffiliateUrl(c.affiliate_url);
    setCategoryId(c.category_id ?? '');
    setExpiresAt(c.expires_at ?? '');
    setIsActive(c.is_active);
    setTermsText((c.terms ?? []).join('\n'));
    setError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        merchant_id: merchantId,
        title_nl: titleNl,
        description_nl: descriptionNl,
        code: code.trim() || null,
        discount_label: discountLabel,
        min_spend_eur: minSpend ? Number(minSpend) : null,
        affiliate_url: affiliateUrl,
        category_id: categoryId || null,
        expires_at: expiresAt || null,
        is_active: isActive,
        terms: termsText.split('\n').map((s) => s.trim()).filter(Boolean),
      };
      if (editing) {
        await apiRequest(`/api/admin/coupons/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('Kortingscode bijgewerkt.');
      } else {
        await apiRequest('/api/admin/coupons', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Nieuwe kortingscode toegevoegd.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: AdminCoupon) => {
    try {
      await apiRequest(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
      onToast('Kortingscode verwijderd.');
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
            Kortingscodes &amp; Deals
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Beheer kortingscodes, verificatiedatums, minimale besteding en vervaldatums.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Nieuwe actie</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13.5px]">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[12px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Winkel</th>
              <th className="px-4 py-3">Actie</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Geldig t/m</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {coupons.map((c) => {
              const merchant = merchants.find((m) => m.id === c.merchant_id)?.name ?? c.merchant_id;
              return (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-[#0A3761]">{merchant}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#0F172A]">{c.title_nl}</div>
                    <div className="text-[11.5px] font-bold text-[#C2410C]">{c.discount_label}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[12.5px] text-slate-700">
                    {c.code || 'Geen code (deal)'}
                  </td>
                  <td className="px-4 py-3 text-slate-600 tabular-nums">
                    {c.expires_at || 'Onbeperkt'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-md px-2 py-0.5 text-[11.5px] font-bold ${c.is_active ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-slate-100 text-slate-600'}`}>
                      {c.is_active ? 'Actief' : 'Gepauzeerd'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(c)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100 mr-1.5">
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Bewerken</span>
                    </button>
                    <button type="button" onClick={() => handleDelete(c)} className="inline-flex items-center justify-center rounded-md border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600" aria-label="Verwijder actie">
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
          <div className="animate-modal-pop w-full max-w-[600px] max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-[19px] font-extrabold text-[#0A3761]">
                {editing ? 'Kortingscode bewerken' : 'Nieuwe kortingscode'}
              </h2>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Winkel</label>
                  <select value={merchantId} onChange={(e) => setMerchantId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px]">
                    {merchants.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Kortingslabel</label>
                  <input required value={discountLabel} onChange={(e) => setDiscountLabel(e.target.value)} placeholder="bijv. 10% KORTING" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
                </div>
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Titel (NL)</label>
                <input required value={titleNl} onChange={(e) => setTitleNl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Omschrijving</label>
                <textarea rows={2} value={descriptionNl} onChange={(e) => setDescriptionNl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Actiecode (optioneel)</label>
                  <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="ZOMER10" className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[13px]" />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Min. besteding (€)</label>
                  <input type="number" min={0} value={minSpend} onChange={(e) => setMinSpend(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px] tabular-nums" />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Vervaldatum</label>
                  <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Affiliate URL</label>
                  <input required value={affiliateUrl} onChange={(e) => setAffiliateUrl(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px]" />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Categorie (optioneel)</label>
                  <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
                    <option value="">Alle categorieën</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name_nl}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Voorwaarden (1 per regel)</label>
                <textarea rows={2} value={termsText} onChange={(e) => setTermsText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13px]" />
              </div>
              <label className="inline-flex items-center gap-2 text-[13.5px] font-medium text-slate-700">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 accent-[#0A3761]" />
                <span>Actief &amp; geverifieerd</span>
              </label>
              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-[13px] text-rose-700">{error}</div>
              )}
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
