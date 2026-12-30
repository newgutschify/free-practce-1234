import { FormEvent, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { DealyxLogo } from '../DealyxLogo';
import { apiRequest, setAdminToken } from '../../lib/api';

interface AdminLoginProps {
  needsSetup: boolean;
  onAuthenticated: (user: { username: string; role: string }) => void;
  onBackToSite: () => void;
}

export function AdminLogin({
  needsSetup,
  onAuthenticated,
  onBackToSite,
}: AdminLoginProps) {
  const [username, setUsername] = useState('shahzaib');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (needsSetup) {
      if (password.length < 6) {
        setError('Kies een wachtwoord van minimaal 6 tekens.');
        return;
      }
      if (password !== confirmPassword) {
        setError('De wachtwoorden komen niet overeen.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/admin/bootstrap' : '/api/admin/login';
      const data = await apiRequest<{
        authenticated: boolean;
        token: string;
        user: { username: string; role: string };
      }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });
      setAdminToken(data.token);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inloggen mislukt.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <div className="bg-[#0A3761] px-6 py-4 flex items-center justify-between">
        <button type="button" onClick={onBackToSite} className="focus-visible:outline-white rounded">
          <DealyxLogo dark />
        </button>
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-white/85 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Terug naar website</span>
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-[440px] rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0A3761] text-white">
            {needsSetup ? <KeyRound className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
          </div>

          <h1 className="mt-5 text-[24px] font-extrabold text-[#0A3761] tracking-tight">
            {needsSetup ? 'Beheeraccount instellen' : 'Admin Portaal'}
          </h1>
          <p className="mt-1.5 text-[14px] text-slate-600 leading-relaxed">
            {needsSetup
              ? 'Eerste keer opstarten: stel direct een wachtwoord in voor het beheeraccount. Dit wordt veilig versleuteld opgeslagen.'
              : 'Log in om producten, aanbiedingen, Awin CSV-feeds, kortingscodes, pagina’s en blogs te beheren.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-username" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                Gebruikersnaam
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[14px] text-slate-900 focus:border-[#0A3761] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                {needsSetup ? 'Nieuw wachtwoord' : 'Wachtwoord'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[14px] text-slate-900 focus:border-[#0A3761] focus:outline-none"
              />
            </div>

            {needsSetup && (
              <div>
                <label htmlFor="admin-password-confirm" className="block text-[13px] font-semibold text-slate-700 mb-1.5">
                  Herhaal wachtwoord
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[14px] text-slate-900 focus:border-[#0A3761] focus:outline-none"
                />
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#FF6600] px-4 py-2.5 text-[14px] font-bold text-white shadow-sm transition-colors hover:bg-[#E55B00] disabled:opacity-60"
            >
              {submitting
                ? 'Bezig...'
                : needsSetup
                  ? 'Account activeren & inloggen'
                  : 'Inloggen'}
            </button>
          </form>

          <div className="mt-6 flex items-center gap-2 rounded-lg bg-[#F0F4F8] px-3.5 py-2.5 text-[12px] text-slate-600">
            <ShieldCheck className="h-4 w-4 text-[#10B981] shrink-0" />
            <span>Beveiligd met scrypt-hashing, gesigneerde sessiecookies en snelheidslimiet.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
