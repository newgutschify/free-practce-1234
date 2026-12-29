import { ChangeEvent, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import { apiRequest } from '../../lib/api';

interface CouponPreview {
  file_name: string;
  headers: string[];
  total_rows: number;
  preview_rows: Record<string, string>[];
  all_rows: Record<string, string>[];
  suggested_mapping: Record<string, string>;
}

const FIELDS = [
  { key: 'brand_slug', label: 'Brand / Slug *' },
  { key: 'category_slug', label: 'Categorie Slug' },
  { key: 'deal_type', label: 'Type (code/deal)' },
  { key: 'title', label: 'Titel *' },
  { key: 'description', label: 'Beschrijving' },
  { key: 'code', label: 'Coupon Code' },
  { key: 'discount_badge', label: 'Discount Badge' },
  { key: 'min_spend_eur', label: 'Min. besteding' },
  { key: 'affiliate_url', label: 'Affiliate URL' },
  { key: 'expires_at', label: 'Vervaldatum' },
];

export function GutscheineCsvImport({
  onRefresh,
  onToast,
}: {
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [preview, setPreview] = useState<CouponPreview | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [conflictMode, setConflictMode] = useState<'update' | 'skip'>('update');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ inserted_count: number; updated_count: number; skipped_count: number; error_count: number } | null>(null);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const data = await apiRequest<CouponPreview>('/api/admin/gutscheine/csv/preview', {
        method: 'POST',
        body: fd,
      });
      setPreview(data);
      setMapping(data.suggested_mapping);
      onToast(`${data.total_rows} couponrijen geladen voor preview.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Preview mislukt.');
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!preview) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ job: { inserted_count: number; updated_count: number; skipped_count: number; error_count: number } }>(
        '/api/admin/gutscheine/csv/commit',
        {
          method: 'POST',
          body: JSON.stringify({
            file_name: preview.file_name,
            conflict_mode: conflictMode,
            mapping,
            rows: preview.all_rows,
          }),
        },
      );
      setResult(res.job);
      setPreview(null);
      onToast(`Import voltooid: +${res.job.inserted_count} nieuw, ${res.job.updated_count} bijgewerkt.`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Import mislukt.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
          Coupon Bulk CSV Import
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Importeer coupons/deals gekoppeld op <code className="font-mono text-[12px]">brand_slug</code> en <code className="font-mono text-[12px]">category_slug</code>.
        </p>
      </div>

      <div className="rounded-xl border border-dashed border-[#0A3761]/30 bg-white p-8 text-center">
        <FileSpreadsheet className="mx-auto h-10 w-10 text-[#FF6600]" />
        <p className="mt-3 text-[15px] font-bold text-[#0A3761]">Upload een coupons CSV-bestand</p>
        <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0A3761] px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#11497D]">
          <Upload className="h-4 w-4" />
          <span>{loading ? 'Bezig...' : 'Bestand kiezen'}</span>
          <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleFile} />
        </label>
      </div>

      {result && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 flex items-center gap-3 text-[#047857]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <div className="text-[14px] font-semibold">
            Import voltooid: +{result.inserted_count} toegevoegd, {result.updated_count} bijgewerkt, {result.skipped_count} overgeslagen, {result.error_count} fouten.
          </div>
        </div>
      )}

      {preview && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold text-[#0A3761]">{preview.file_name}</h2>
              <p className="text-[13px] text-slate-500">{preview.total_rows} rijen gedetecteerd</p>
            </div>
            <select value={conflictMode} onChange={(e) => setConflictMode(e.target.value as 'update' | 'skip')} className="rounded-lg border border-slate-300 px-3 py-2 text-[13px]">
              <option value="update">Bestaande bijwerken</option>
              <option value="skip">Bestaande overslaan</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FIELDS.map((f) => (
              <div key={f.key}>
                <label className="block text-[12px] font-semibold text-slate-600 mb-1">{f.label}</label>
                <select
                  value={mapping[f.key] ?? ''}
                  onChange={(e) => setMapping((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[13px]"
                >
                  <option value="">— Niet koppelen —</option>
                  {preview.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPreview(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-[13.5px] font-semibold">Annuleren</button>
            <button type="button" disabled={loading} onClick={handleCommit} className="rounded-lg bg-[#FF6600] px-5 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00]">
              Import starten ({preview.total_rows} rijen)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
