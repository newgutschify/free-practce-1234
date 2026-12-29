import { FormEvent, useState } from 'react';
import { ArrowRight, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';

export interface RedirectRule {
  id: string;
  module: 'comparison' | 'coupons';
  old_path: string;
  new_path: string;
  created_at: string;
}

export function RedirectsManager({
  redirects,
  moduleLabel,
  onRefresh,
  onToast,
}: {
  redirects: RedirectRule[];
  moduleLabel: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/admin/redirects/${id}`, { method: 'DELETE' });
      onToast('Redirect verwijderd.');
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Verwijderen mislukt.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
          SEO 308 Redirects — {moduleLabel}
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Automatisch geregistreerd per module telkens wanneer een URL-slug wordt gewijzigd.
        </p>
      </div>

      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13.5px]">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[12px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Module</th>
              <th className="px-4 py-3">Van (oud pad)</th>
              <th className="px-4 py-3">Naar (nieuw pad)</th>
              <th className="px-4 py-3">Datum</th>
              <th className="px-4 py-3 text-right">Actie</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {redirects.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Nog geen 308-redirects geregistreerd in deze module.
                </td>
              </tr>
            ) : (
              redirects.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 uppercase text-[11.5px] font-bold text-[#0A3761]">{r.module}</td>
                  <td className="px-4 py-3 font-mono text-[12.5px] text-rose-700">{r.old_path}</td>
                  <td className="px-4 py-3 font-mono text-[12.5px] text-[#047857]">
                    <span className="inline-flex items-center gap-1.5">
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                      {r.new_path}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500 tabular-nums">
                    {new Date(r.created_at).toLocaleDateString('nl-NL')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="rounded-md border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:text-rose-600"
                      aria-label="Verwijder redirect"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSettings({
  username,
  onToast,
}: {
  username: string;
  onToast: (msg: string) => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    if (newPassword.length < 8) {
      setError('Nieuw wachtwoord moet minimaal 8 tekens bevatten.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('De nieuwe wachtwoorden komen niet overeen.');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/api/admin/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess(true);
      onToast('Wachtwoord succesvol bijgewerkt.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kon wachtwoord niet wijzigen.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
          Instellingen &amp; Beveiliging
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Ingelogd als <strong>{username}</strong>. Wijzig hier het beheerwachtwoord.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 text-[16px] font-bold text-[#0A3761]">
          <KeyRound className="h-5 w-5 text-[#FF6600]" />
          <span>Wachtwoord wijzigen</span>
        </div>

        <div>
          <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Huidig wachtwoord</label>
          <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
        </div>
        <div>
          <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Nieuw wachtwoord (min. 8 tekens)</label>
          <input type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
        </div>
        <div>
          <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">Bevestig nieuw wachtwoord</label>
          <input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[14px]" />
        </div>

        {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-[13px] text-rose-700">{error}</div>}
        {success && <div className="rounded-lg bg-[#ECFDF5] border border-[#10B981]/30 px-3.5 py-2 text-[13px] font-semibold text-[#047857]">Wachtwoord opgeslagen met scrypt-versleuteling.</div>}

        <button type="submit" disabled={saving} className="rounded-lg bg-[#FF6600] px-5 py-2.5 text-[14px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60">
          {saving ? 'Opslaan...' : 'Wachtwoord opslaan'}
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-[#F0F4F8] p-5 text-[13px] text-slate-700 space-y-2">
        <div className="flex items-center gap-2 font-bold text-[#0A3761]">
          <ShieldCheck className="h-4 w-4 text-[#10B981]" />
          <span>Dual-Module Sitemaps &amp; Scheiding</span>
        </div>
        <ul className="list-disc list-inside space-y-1 text-[12.5px]">
          <li>Price Comparison Sitemap: <code className="font-mono">/sitemap-comparison.xml</code></li>
          <li>Gutscheine / Coupons Sitemap: <code className="font-mono">/gutscheine/sitemap.xml</code></li>
          <li>Database migratie: <code className="font-mono">supabase/migrations/0001_initial_schema.sql</code> (<code className="font-mono">cmp_*</code> &amp; <code className="font-mono">cpn_*</code>)</li>
        </ul>
      </div>
    </div>
  );
}
