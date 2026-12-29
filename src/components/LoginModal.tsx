import { FormEvent, useState } from 'react';
import { LogOut, ShieldCheck, X } from 'lucide-react';

interface LoginModalProps {
  userEmail: string | null;
  onClose: () => void;
  onLogin: (email: string) => void;
  onLogout: () => void;
}

export function LoginModal({ userEmail, onClose, onLogin, onLogout }: LoginModalProps) {
  const [email, setEmail] = useState(userEmail ?? '');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Vul een geldig e-mailadres in.');
      return;
    }
    setError('');
    onLogin(trimmed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#072746]/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-[420px] rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="login-modal-title" className="text-[20px] font-extrabold text-[#0A3761]">
              {userEmail ? 'Jouw account' : 'Inloggen'}
            </h2>
            <p className="mt-1 text-[13.5px] text-slate-600">
              {userEmail
                ? 'Je prijsalerts en favoriete producten staan opgeslagen.'
                : 'Bewaar je prijsalerts en vergelijkingslijst op dit apparaat.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
            aria-label="Sluiten"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {userEmail ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="text-[12px] font-semibold text-slate-500">Ingelogd als</div>
              <div className="mt-0.5 text-[15px] font-bold text-[#0A3761] break-all">
                {userEmail}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-[13.5px] font-bold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              <span>Uitloggen</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-[13px] font-semibold text-slate-700 mb-1.5"
              >
                E-mailadres
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="naam@voorbeeld.nl"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-[#0A3761] focus:outline-none"
              />
              {error && <p className="mt-1 text-[12px] font-medium text-rose-600">{error}</p>}
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#FF6600] px-4 py-2.5 text-[14px] font-bold text-white hover:bg-[#E55B00] transition-colors"
            >
              Doorgaan
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[12px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Lokaal opgeslagen, geen wachtwoord nodig.</span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
