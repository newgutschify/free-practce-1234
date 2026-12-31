import { FormEvent, useState } from 'react';
import {
  KeyRound,
  Pencil,
  Plus,
  Shield,
  ShieldCheck,
  Tag,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';

export type AdminRole = 'super_admin' | 'part1_admin' | 'part2_admin';

export interface AdminUserItem {
  id: string;
  username: string;
  display_name?: string;
  role: AdminRole;
  created_at: string;
}

const ROLE_META: Record<
  AdminRole,
  {
    label: string;
    shortLabel: string;
    desc: string;
    badgeClass: string;
  }
> = {
  super_admin: {
    label: 'Volledige admin (Deel 1 + 2 + Gebruikers)',
    shortLabel: 'Volledige admin',
    desc: 'Volledige toegang tot prijsvergelijker, kortingscodes, gedeelde blog/pagina’s, gebruikers en back-ups.',
    badgeClass: 'bg-[#0A3761] text-white',
  },
  part1_admin: {
    label: 'Deel 1: Prijsvergelijker (/)',
    shortLabel: 'Deel 1 (Prijsvergelijker)',
    desc: 'Toegang tot Home & Garden categorieën, producten, SEO, Awin import en gedeelde blog/pagina’s.',
    badgeClass: 'bg-[#FFF4EC] text-[#C2410C] border border-[#FF6600]/30',
  },
  part2_admin: {
    label: 'Deel 2: Kortingscodes (/kortingscode)',
    shortLabel: 'Deel 2 (Kortingscodes)',
    desc: 'Toegang tot winkels, banners, kortingscodes, hub-pagina’s, coupon import en gedeelde blog/pagina’s.',
    badgeClass: 'bg-[#ECFDF5] text-[#047857] border border-[#10B981]/30',
  },
};

interface UsersManagerProps {
  users: AdminUserItem[];
  currentUsername: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function UsersManager({
  users,
  currentUsername,
  onRefresh,
  onToast,
}: UsersManagerProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUserItem | null>(null);

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<AdminRole>('part1_admin');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setEditing(null);
    setUsername('');
    setDisplayName('');
    setRole('part1_admin');
    setPassword('');
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (u: AdminUserItem) => {
    setEditing(u);
    setUsername(u.username);
    setDisplayName(u.display_name ?? '');
    setRole(u.role);
    setPassword('');
    setError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        const payload: { display_name?: string; role: AdminRole; new_password?: string } = {
          display_name: displayName.trim(),
          role,
        };
        if (password.trim()) {
          payload.new_password = password.trim();
        }
        await apiRequest(`/api/admin/users/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast(`Gebruiker "${editing.username}" bijgewerkt.`);
      } else {
        await apiRequest('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify({
            username: username.trim().toLowerCase(),
            display_name: displayName.trim() || username.trim(),
            role,
            password,
          }),
        });
        onToast(`Nieuwe gebruiker "${username.trim()}" aangemaakt.`);
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan mislukt.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: AdminUserItem) => {
    if (u.username === currentUsername) {
      onToast('Je kunt je eigen account niet verwijderen.');
      return;
    }
    try {
      await apiRequest(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      onToast(`Gebruiker "${u.username}" verwijderd.`);
      await onRefresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Verwijderen mislukt.');
    }
  };

  const superCount = users.filter((u) => u.role === 'super_admin').length;
  const part1Count = users.filter((u) => u.role === 'part1_admin').length;
  const part2Count = users.filter((u) => u.role === 'part2_admin').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#0A3761] tracking-tight">
            Gebruikers &amp; Rollen
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Maak beheerders aan met toegang tot <strong>Deel 1 (Prijsvergelijker)</strong>,{' '}
            <strong>Deel 2 (Kortingscodes)</strong> of <strong>Volledige admin</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] self-start sm:self-auto shrink-0"
        >
          <UserPlus className="h-4 w-4" />
          <span>Nieuwe gebruiker</span>
        </button>
      </div>

      {/* Role summary KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-slate-500">Volledige admin</span>
            <ShieldCheck className="h-4 w-4 text-[#0A3761]" />
          </div>
          <div className="mt-1 text-[24px] font-extrabold text-[#0A3761] tabular-nums">
            {superCount}
          </div>
          <p className="mt-0.5 text-[11.5px] text-slate-500">Alle onderdelen &amp; gebruikers</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-slate-500">Deel 1: Prijsvergelijker</span>
            <Shield className="h-4 w-4 text-[#FF6600]" />
          </div>
          <div className="mt-1 text-[24px] font-extrabold text-[#FF6600] tabular-nums">
            {part1Count}
          </div>
          <p className="mt-0.5 text-[11.5px] text-slate-500">Producten, categorieën &amp; SEO</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-slate-500">Deel 2: Kortingscodes</span>
            <Tag className="h-4 w-4 text-[#047857]" />
          </div>
          <div className="mt-1 text-[24px] font-extrabold text-[#047857] tabular-nums">
            {part2Count}
          </div>
          <p className="mt-0.5 text-[11.5px] text-slate-500">Winkels, deals &amp; hub-pagina’s</p>
        </div>
      </div>

      {/* Users table */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white overflow-x-auto">
        <table className="w-full min-w-[640px] text-left border-collapse text-[13.5px]">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-[11.5px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Gebruiker</th>
              <th className="px-4 py-3">Gebruikersnaam</th>
              <th className="px-4 py-3">Rol &amp; Toegang</th>
              <th className="px-4 py-3">Aangemaakt</th>
              <th className="px-4 py-3 text-right">Acties</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  Geen gebruikers gevonden.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const meta = ROLE_META[u.role] ?? ROLE_META.super_admin;
                const isSelf = u.username === currentUsername;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-[#0A3761]">
                      <span className="inline-flex items-center gap-2">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F0F4F8] text-[12px] font-extrabold text-[#0A3761] uppercase">
                          {(u.display_name || u.username).slice(0, 2)}
                        </span>
                        <span>
                          {u.display_name || u.username}
                          {isSelf && (
                            <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-bold text-slate-600">
                              Jij
                            </span>
                          )}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[12.5px] text-slate-600">
                      {u.username}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-[11.5px] font-bold ${meta.badgeClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-slate-500 tabular-nums">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString('nl-NL') : '—'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100 mr-1.5"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Bewerken</span>
                      </button>
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleDelete(u)}
                        title={isSelf ? 'Je kunt jezelf niet verwijderen' : `Verwijder ${u.username}`}
                        className="inline-flex items-center justify-center rounded-md border border-slate-200 p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed"
                        aria-label={`Verwijder ${u.username}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#072746]/55 p-4"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-[540px] max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-[#0A3761]" />
                <h2 className="text-[19px] font-extrabold text-[#0A3761]">
                  {editing ? 'Gebruiker bewerken' : 'Nieuwe beheerder aanmaken'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                    Gebruikersnaam *
                  </label>
                  <input
                    required
                    disabled={Boolean(editing)}
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._@-]/g, ''))}
                    placeholder="bijv. redactie-p1"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[13px] disabled:bg-slate-100 disabled:text-slate-500 focus:border-[#0A3761] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1">
                    Weergavenaam
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="bijv. Lisa (Prijsvergelijker)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px] focus:border-[#0A3761] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-slate-700 mb-2">
                  Toegangsrol *
                </label>
                <div className="space-y-2">
                  {(['part1_admin', 'part2_admin', 'super_admin'] as AdminRole[]).map((r) => {
                    const meta = ROLE_META[r];
                    const selected = role === r;
                    const disabledSelfDemote =
                      Boolean(editing && editing.username === currentUsername && r !== 'super_admin');
                    return (
                      <label
                        key={r}
                        className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                          disabledSelfDemote
                            ? 'opacity-50 cursor-not-allowed border-slate-200 bg-slate-50'
                            : selected
                              ? 'border-[#0A3761] bg-[#F0F4F8]/70 cursor-pointer'
                              : 'border-slate-200 bg-white hover:border-slate-300 cursor-pointer'
                        }`}
                      >
                        <input
                          type="radio"
                          name="role"
                          value={r}
                          checked={selected}
                          disabled={disabledSelfDemote}
                          onChange={() => setRole(r)}
                          className="mt-1 accent-[#0A3761]"
                        />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-bold text-[#0A3761]">{meta.label}</div>
                          <div className="text-[12px] text-slate-600 leading-snug">{meta.desc}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-700 mb-1">
                  <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    {editing ? 'Nieuw wachtwoord (optioneel, min. 8 tekens)' : 'Wachtwoord * (min. 8 tekens)'}
                  </span>
                </label>
                <input
                  type="password"
                  required={!editing}
                  minLength={editing ? 0 : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editing ? 'Laat leeg om huidige te behouden' : 'Kies een sterk wachtwoord'}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px] focus:border-[#0A3761] focus:outline-none"
                />
              </div>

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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-5 py-2 text-[13.5px] font-bold text-white hover:bg-[#E55B00] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  <span>{saving ? 'Opslaan...' : editing ? 'Wijzigingen opslaan' : 'Gebruiker aanmaken'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
