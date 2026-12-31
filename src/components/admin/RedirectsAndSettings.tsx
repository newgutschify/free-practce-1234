import { FormEvent, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CloudDownload,
  CloudUpload,
  Database,
  KeyRound,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { auth, firebaseMeta, logOutFirebase, signInWithGoogle, testConnection } from '../../firebase';
import { apiRequest } from '../../lib/api';
import {
  getFirestoreOverview,
  pullFullSnapshotFromFirestore,
  pushFullSnapshotToFirestore,
  type FirebaseSnapshot,
  type FirestoreOverview,
} from '../../lib/firebaseSync';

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
  isSuperAdmin = true,
  onToast,
}: {
  username: string;
  isSuperAdmin?: boolean;
  onToast: (msg: string) => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [fbUser, setFbUser] = useState<User | null>(auth.currentUser);
  const [fbConnected, setFbConnected] = useState<boolean | null>(null);
  const [fbOverview, setFbOverview] = useState<FirestoreOverview | null>(null);
  const [fbLoading, setFbLoading] = useState(true);
  const [fbSyncing, setFbSyncing] = useState(false);
  const [fbRestoring, setFbRestoring] = useState(false);
  const [fbAuthBusy, setFbAuthBusy] = useState(false);
  const [fbError, setFbError] = useState<string | null>(null);

  const loadFirebaseStatus = useCallback(async (user: User | null) => {
    setFbLoading(true);
    setFbError(null);
    try {
      const ok = await testConnection();
      setFbConnected(ok);
      if (ok && user?.emailVerified) {
        const overview = await getFirestoreOverview(true);
        setFbOverview(overview);
      } else {
        setFbOverview(null);
      }
    } catch (err) {
      setFbError(err instanceof Error ? err.message : 'Kon Firebase-status niet ophalen.');
    } finally {
      setFbLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSuperAdmin) {
      setFbLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      void loadFirebaseStatus(user);
    });
    return unsub;
  }, [isSuperAdmin, loadFirebaseStatus]);

  const handleGoogleSignIn = async () => {
    setFbAuthBusy(true);
    setFbError(null);
    try {
      const cred = await signInWithGoogle();
      setFbUser(cred.user);
      onToast(`Ingelogd in Firebase als ${cred.user.email ?? 'Google gebruiker'}.`);
      await loadFirebaseStatus(cred.user);
    } catch (err) {
      setFbError(err instanceof Error ? err.message : 'Google-login mislukt.');
    } finally {
      setFbAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setFbAuthBusy(true);
    try {
      await logOutFirebase();
      setFbUser(null);
      setFbOverview(null);
      onToast('Uitgelogd uit Firebase.');
    } finally {
      setFbAuthBusy(false);
    }
  };

  const handlePushToFirebase = async () => {
    if (!fbUser) {
      setFbError('Log eerst in met Google (hellogutschify@gmail.com) om naar Firebase te schrijven.');
      return;
    }
    setFbSyncing(true);
    setFbError(null);
    try {
      const snapshot = await apiRequest<FirebaseSnapshot>('/api/admin/firebase/export');
      const meta = await pushFullSnapshotToFirestore(snapshot, fbUser.email);
      await loadFirebaseStatus(fbUser);
      onToast(
        `Succesvol gesynchroniseerd naar Firebase: ${meta.part1Count} Deel 1 + ${meta.part2Count} Deel 2 documenten.`,
      );
    } catch (err) {
      setFbError(
        err instanceof Error
          ? err.message
          : 'Synchroniseren naar Firebase mislukt. Controleer of je bent ingelogd met het beheerdersaccount.',
      );
    } finally {
      setFbSyncing(false);
    }
  };

  const handleRestoreFromFirebase = async () => {
    if (!fbUser) {
      setFbError('Log eerst in met Google om data vanuit Firebase te herstellen.');
      return;
    }
    setFbRestoring(true);
    setFbError(null);
    try {
      const snapshot = await pullFullSnapshotFromFirestore();
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/admin/firebase/import', {
        method: 'POST',
        body: JSON.stringify(snapshot),
      });
      onToast(res.message);
    } catch (err) {
      setFbError(err instanceof Error ? err.message : 'Herstellen vanuit Firebase mislukt.');
    } finally {
      setFbRestoring(false);
    }
  };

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
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
          Instellingen &amp; Beveiliging
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Ingelogd als <strong>{username}</strong>. Beheer hier je wachtwoord en de Firebase Cloud Database.
        </p>
      </div>

      {/* Firebase Cloud Database Card (Super Admin only) */}
      {isSuperAdmin && (
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0A3761]/10 text-[#0A3761]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[#0A3761]">Firebase Cloud Database (Deel 1 &amp; Deel 2)</h2>
              <p className="text-[12.5px] text-slate-500">
                Project: <code className="font-mono text-slate-700">{firebaseMeta.projectId}</code>
              </p>
            </div>
          </div>

          {fbLoading ? (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-[12px] font-semibold text-slate-600">
              Controleren...
            </span>
          ) : fbConnected && fbUser ? (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ECFDF5] border border-[#10B981]/30 px-2.5 py-1 text-[12px] font-bold text-[#047857]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verbonden
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 border border-amber-200 px-2.5 py-1 text-[12px] font-bold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" />
              {fbConnected ? 'Log in met Google' : 'Verbinding controleren'}
            </span>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[13px] text-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="font-semibold text-[#0A3761]">
              {fbUser ? `Firebase account: ${fbUser.email}` : 'Niet ingelogd in Firebase Auth'}
            </p>
            <p className="text-[12px] text-slate-500">
              {fbOverview?.syncMeta?.lastSyncAt
                ? `Laatste cloud-sync: ${new Date(fbOverview.syncMeta.lastSyncAt).toLocaleString('nl-NL')} (${fbOverview.syncMeta.totalDocs} documenten)`
                : 'Klik op "Alle data naar Firebase sturen" om Deel 1 (cmp_*) en Deel 2 (cpn_*) in de cloud op te slaan.'}
            </p>
          </div>

          {fbUser ? (
            <button
              type="button"
              onClick={() => void handleGoogleSignOut()}
              disabled={fbAuthBusy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Uitloggen
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={fbAuthBusy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A3761] px-3.5 py-2 text-[12.5px] font-bold text-white hover:bg-[#082C4E] disabled:opacity-50"
            >
              <LogIn className="h-3.5 w-3.5" />
              {fbAuthBusy ? 'Bezig...' : 'Inloggen met Google'}
            </button>
          )}
        </div>

        {fbOverview && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              { label: 'Producten (P1)', value: fbOverview.counts.cmp_products },
              { label: 'Cat. (P1)', value: fbOverview.counts.cmp_categories },
              { label: 'Winkels (P1)', value: fbOverview.counts.cmp_merchants },
              { label: 'Merken (P2)', value: fbOverview.counts.cpn_brands },
              { label: 'Deals (P2)', value: fbOverview.counts.cpn_deals },
              { label: 'Banners (P2)', value: fbOverview.counts.cpn_sponsored_offers },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-center"
              >
                <div className="text-[18px] font-extrabold text-[#0A3761] tabular-nums">{item.value}</div>
                <div className="text-[11px] font-semibold text-slate-500">{item.label}</div>
              </div>
            ))}
          </div>
        )}

        {fbError && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2 text-[13px] text-rose-700 break-words">
            {fbError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handlePushToFirebase()}
            disabled={fbSyncing || !fbUser}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-50"
          >
            <CloudUpload className="h-4 w-4" />
            {fbSyncing ? 'Bezig met opslaan...' : 'Alle data naar Firebase sturen'}
          </button>
          <button
            type="button"
            onClick={() => void handleRestoreFromFirebase()}
            disabled={fbRestoring || !fbUser}
            className="inline-flex items-center gap-2 rounded-lg border border-[#0A3761] bg-white px-4 py-2 text-[13.5px] font-bold text-[#0A3761] hover:bg-[#0A3761]/5 disabled:opacity-50"
          >
            <CloudDownload className="h-4 w-4" />
            {fbRestoring ? 'Herstellen...' : 'Herstellen vanuit Firebase'}
          </button>
          <button
            type="button"
            onClick={() => void loadFirebaseStatus(fbUser)}
            disabled={fbLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${fbLoading ? 'animate-spin' : ''}`} />
            Vernieuwen
          </button>
        </div>

        <p className="text-[12.5px] text-slate-500 border-t border-slate-100 pt-3">
          Geen extra <code className="font-mono">.env</code> database-sleutels nodig op GitHub of Hostinger — Firebase werkt direct via{' '}
          <code className="font-mono text-[#0A3761]">firebase-applet-config.json</code>. Deel 1 (<code className="font-mono">cmp_*</code>) en Deel 2 (<code className="font-mono">cpn_*</code>) blijven strikt gescheiden.
        </p>
      </section>
      )}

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

      <div className="rounded-xl border border-slate-200 bg-[#F0F4F8] p-5 text-[13px] text-slate-700 space-y-2.5">
        <div className="flex items-center gap-2 font-bold text-[#0A3761]">
          <ShieldCheck className="h-4 w-4 text-[#10B981]" />
          <span>Automatische Nederlandse XML Sitemaps</span>
        </div>
        <p className="text-[12.5px] text-slate-600">
          Elke nieuwe categorie, subcategorie, product, winkel, blogartikel of pagina wordt automatisch toegevoegd.
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[12px]">
          {[
            '/sitemap.xml',
            '/sitemap-paginas.xml',
            '/sitemap-hoofdcategorieen.xml',
            '/sitemap-subcategorieen.xml',
            '/sitemap-producten.xml',
            '/sitemap-blog.xml',
            '/sitemap-kortingscode-paginas.xml',
            '/sitemap-kortingscode-winkels.xml',
            '/sitemap-kortingscode-categorieen.xml',
            '/robots.txt',
          ].map((sm) => (
            <li key={sm}>
              <a
                href={sm}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[#0A3761] hover:text-[#FF6600] hover:underline"
              >
                {sm}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
