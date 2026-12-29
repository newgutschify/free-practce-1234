import { ChangeEvent, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AdminCategory } from './CategoriesManager';

export interface ImportJob {
  id: string;
  network_name: string;
  file_name: string;
  total_rows: number;
  inserted_count: number;
  updated_count: number;
  skipped_count: number;
  error_count: number;
  created_at: string;
}

interface PreviewResponse {
  file_name: string;
  network_name: 'awin' | 'custom_csv';
  headers: string[];
  total_rows: number;
  preview_rows: Record<string, string>[];
  all_rows: Record<string, string>[];
  suggested_mapping: Record<string, string>;
}

const TARGET_FIELDS: { key: string; label: string; required?: boolean }[] = [
  { key: 'title_nl', label: 'Productnaam', required: true },
  { key: 'price_eur', label: 'Prijs (€)', required: true },
  { key: 'merchant_name', label: 'Winkelnaam' },
  { key: 'affiliate_url', label: 'Affiliate URL (deep link)' },
  { key: 'external_product_id', label: 'Externe product-ID (aw_product_id)' },
  { key: 'ean_gtin', label: 'EAN / GTIN' },
  { key: 'old_price_eur', label: 'Adviesprijs / Oude prijs' },
  { key: 'shipping_cost_eur', label: 'Verzendkosten' },
  { key: 'brand', label: 'Merk' },
  { key: 'image_url', label: 'Afbeeldings-URL' },
  { key: 'description_nl', label: 'Beschrijving' },
  { key: 'availability_status', label: 'Voorraadstatus' },
];

interface CsvImportManagerProps {
  categories: AdminCategory[];
  jobs: ImportJob[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function CsvImportManager({
  categories,
  jobs,
  onRefresh,
  onToast,
}: CsvImportManagerProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [targetCategoryId, setTargetCategoryId] = useState(categories[0]?.id ?? '');
  const [conflictMode, setConflictMode] = useState<'update' | 'skip'>('update');
  const [lastJob, setLastJob] = useState<ImportJob | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const data = await apiRequest<PreviewResponse>('/api/admin/comparison/csv/preview', {
        method: 'POST',
        body: fd,
      });
      setPreview(data);
      setMapping(data.suggested_mapping);
      setStep(2);
      onToast(`${data.total_rows} rijen ingelezen (${data.network_name.toUpperCase()} gedetecteerd).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kon CSV niet uitlezen.');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const downloadSampleAwinCsv = () => {
    const sample = [
      'aw_product_id,product_name,brand_name,merchant_name,search_price,rrp_price,delivery_cost,aw_deep_link,ean,stock_status',
      'AW-9901,Gardena Sileno Minimo 250 Robotmaaier,Gardena,Bol.com,549.00,679.00,0.00,https://www.bol.com,4078500053105,in_stock',
      'AW-9902,Makita DDF482 Accuboormachine 18V,Makita,Hornbach,149.00,199.00,4.95,https://www.hornbach.nl,0088381698450,in_stock',
      'AW-9903,Ongeldig Voorbeeld Product,Test,Praxis,GEEN_PRIJS,99.00,0.00,https://www.praxis.nl,1234567890123,in_stock',
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'voorbeeld-awin-feed.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCommit = async () => {
    if (!preview) return;
    if (!mapping.title_nl || !mapping.price_eur) {
      setError('Koppel minimaal Productnaam en Prijs (€).');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ job: ImportJob }>('/api/admin/comparison/csv/commit', {
        method: 'POST',
        body: JSON.stringify({
          network_name: preview.network_name,
          file_name: preview.file_name,
          target_category_id: targetCategoryId,
          conflict_mode: conflictMode,
          mapping,
          rows: preview.all_rows,
        }),
      });
      setLastJob(res.job);
      setStep(3);
      onToast(`Import afgerond: +${res.job.inserted_count} nieuw, ${res.job.updated_count} bijgewerkt.`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import mislukt.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
            Awin &amp; Multi-Platform CSV Import
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Upload een Awin- of eigen affiliate CSV-feed, koppel kolommen, voeg prijzen toe aan de historie en download foutenrapporten.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadSampleAwinCsv}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0A3761] hover:bg-slate-50 self-start sm:self-auto"
        >
          <Download className="h-4 w-4 text-[#FF6600]" />
          <span>Voorbeeld Awin CSV</span>
        </button>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-3 text-[13px] font-semibold">
        {[
          { num: 1, label: '1. Bestand uploaden' },
          { num: 2, label: '2. Kolommen & categorie koppelen' },
          { num: 3, label: '3. Resultaat & rapport' },
        ].map((item) => (
          <div
            key={item.num}
            className={`rounded-lg px-3.5 py-2 ${
              step === item.num
                ? 'bg-[#0A3761] text-white'
                : step > item.num
                  ? 'bg-[#ECFDF5] text-[#047857]'
                  : 'bg-slate-100 text-slate-500'
            }`}
          >
            {item.label}
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Step 1: Upload */}
      {step === 1 && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF4EC] text-[#FF6600]">
            <FileSpreadsheet className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-[18px] font-bold text-[#0A3761]">
            Upload een .csv of .tsv productfeed
          </h2>
          <p className="mt-1.5 max-w-md mx-auto text-[13.5px] text-slate-500">
            Awin headers (<code className="font-mono text-[12px]">aw_product_id</code>, <code className="font-mono text-[12px]">product_name</code>, <code className="font-mono text-[12px]">search_price</code>, <code className="font-mono text-[12px]">aw_deep_link</code>, <code className="font-mono text-[12px]">ean</code>) worden automatisch herkend.
          </p>
          <label className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#FF6600] px-5 py-2.5 text-[14px] font-bold text-white hover:bg-[#E55B00] cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>{loading ? 'Bestand analyseren...' : 'Kies CSV-bestand'}</span>
            <input type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" className="sr-only" onChange={handleFileUpload} />
          </label>
        </div>
      )}

      {/* Step 2: Column mapping + preview */}
      {step === 2 && preview && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-[16px] font-bold text-[#0A3761]">
                  {preview.file_name} ({preview.total_rows} rijen)
                </h2>
                <p className="text-[12.5px] text-slate-500">
                  Gedetecteerd netwerk: <strong className="uppercase">{preview.network_name}</strong>
                </p>
              </div>
              <button type="button" onClick={() => setStep(1)} className="text-[13px] font-semibold text-slate-600 hover:underline">
                Ander bestand kiezen
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 pb-5 border-b border-slate-100">
              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Doelcategorie / subcategorie</label>
                <select value={targetCategoryId} onChange={(e) => setTargetCategoryId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px]">
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.parent_id ? `↳ ${c.name_nl}` : c.name_nl}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Conflictbeleid (bij bestaande EAN / ID)</label>
                <select value={conflictMode} onChange={(e) => setConflictMode(e.target.value as 'update' | 'skip')} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14px]">
                  <option value="update">Prijs bijwerken &amp; toevoegen aan prijshistorie</option>
                  <option value="skip">Bestaande producten overslaan</option>
                </select>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {TARGET_FIELDS.map((field) => (
                <div key={field.key}>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                    {field.label} {field.required && <span className="text-[#FF6600]">*</span>}
                  </label>
                  <select
                    value={mapping[field.key] ?? ''}
                    onChange={(e) => setMapping((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[13px]"
                  >
                    <option value="">— Overslaan —</option>
                    {preview.headers.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setStep(1)} className="rounded-lg border border-slate-300 px-4 py-2 text-[13.5px] font-semibold text-slate-700 hover:bg-slate-50">
                Annuleren
              </button>
              <button type="button" disabled={loading} onClick={handleCommit} className="rounded-lg bg-[#FF6600] px-5 py-2.5 text-[14px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60">
                {loading ? 'Importeren...' : `Start import (${preview.total_rows} rijen)`}
              </button>
            </div>
          </div>

          {/* Preview first 20 rows */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-3 text-[13px] font-bold text-[#0A3761]">
              Voorbeeld (eerste {preview.preview_rows.length} rijen)
            </div>
            <div className="overflow-x-auto max-h-[300px]">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead className="bg-[#F8FAFC] sticky top-0 border-b border-slate-200">
                  <tr>
                    {preview.headers.map((h) => (
                      <th key={h} className="px-3 py-2 font-bold text-slate-600 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.preview_rows.map((row, idx) => (
                    <tr key={idx}>
                      {preview.headers.map((h) => (
                        <td key={h} className="px-3 py-2 text-slate-600 whitespace-nowrap max-w-[200px] truncate">{row[h]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Result */}
      {step === 3 && lastJob && (
        <div className="rounded-2xl border border-[#10B981]/35 bg-white p-6 space-y-5">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-[19px] font-extrabold text-[#0A3761]">Import voltooid</h2>
              <p className="text-[13.5px] text-slate-600">{lastJob.file_name}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200">
              <div className="text-[22px] font-extrabold text-[#047857] tabular-nums">{lastJob.inserted_count}</div>
              <div className="text-[12px] text-slate-500">Nieuw toegevoegd</div>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200">
              <div className="text-[22px] font-extrabold text-[#0A3761] tabular-nums">{lastJob.updated_count}</div>
              <div className="text-[12px] text-slate-500">Bijgewerkt</div>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200">
              <div className="text-[22px] font-extrabold text-slate-600 tabular-nums">{lastJob.skipped_count}</div>
              <div className="text-[12px] text-slate-500">Overgeslagen</div>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-4 border border-slate-200">
              <div className="text-[22px] font-extrabold text-rose-600 tabular-nums">{lastJob.error_count}</div>
              <div className="text-[12px] text-slate-500">Fouten</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {lastJob.error_count > 0 && (
              <a
                href={`/api/admin/comparison/import-jobs/${lastJob.id}/errors.csv`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-[13px] font-bold text-rose-700 hover:bg-rose-100"
              >
                <Download className="h-4 w-4" />
                <span>Download fouten-CSV</span>
              </a>
            )}
            <button type="button" onClick={() => setStep(1)} className="rounded-lg bg-[#0A3761] px-4 py-2 text-[13px] font-bold text-white hover:bg-[#11497D]">
              Nog een bestand importeren
            </button>
          </div>
        </div>
      )}

      {/* Import History */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
        <div className="border-b border-slate-100 px-4 py-3 text-[14px] font-bold text-[#0A3761]">
          Importgeschiedenis
        </div>
        <table className="w-full text-left border-collapse text-[13px]">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[11.5px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Bestand</th>
              <th className="px-4 py-2.5">Netwerk</th>
              <th className="px-4 py-2.5">Resultaat</th>
              <th className="px-4 py-2.5">Datum</th>
              <th className="px-4 py-2.5 text-right">Foutenrapport</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {jobs.map((job) => (
              <tr key={job.id}>
                <td className="px-4 py-3 font-semibold text-[#0F172A]">{job.file_name}</td>
                <td className="px-4 py-3 uppercase text-slate-500 font-semibold text-[11.5px]">{job.network_name}</td>
                <td className="px-4 py-3 tabular-nums text-slate-700">
                  +{job.inserted_count} nieuw · {job.updated_count} bijgewerkt · {job.error_count} fouten
                </td>
                <td className="px-4 py-3 text-slate-500 tabular-nums">
                  {new Date(job.created_at).toLocaleDateString('nl-NL')}
                </td>
                <td className="px-4 py-3 text-right">
                  {job.error_count > 0 ? (
                    <a
                      href={`/api/admin/comparison/import-jobs/${job.id}/errors.csv`}
                      className="inline-flex items-center gap-1 text-[12px] font-bold text-[#FF6600] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download CSV</span>
                    </a>
                  ) : (
                    <span className="text-[12px] text-slate-400">Geen fouten</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
