export function getBrandWordmarkClass(slug: string): string {
  switch (slug) {
    case 'praxis':
      return 'text-[#FACC15] bg-[#0A3761] px-2.5 py-0.5 rounded font-black uppercase tracking-wide';
    case 'bol-com':
      return 'text-[#0000A4] font-black tracking-tight lowercase';
    case 'gamma':
      return 'text-[#003366] bg-[#E2E8F0] px-2 py-0.5 rounded font-black uppercase tracking-wider';
    case 'karwei':
      return 'text-[#0F172A] font-extrabold tracking-widest uppercase';
    case 'hornbach':
      return 'text-[#EA580C] font-black uppercase tracking-tight';
    case 'ikea':
      return 'text-[#0058A3] font-black uppercase tracking-wider';
    case 'coolblue':
      return 'text-[#0090E3] font-extrabold tracking-tight lowercase';
    case 'fonq':
      return 'text-[#0A3761] font-extrabold tracking-tight';
    case 'leen-bakker':
      return 'text-[#BE123C] font-extrabold tracking-tight';
    case 'kwantum':
      return 'text-[#047857] font-black uppercase tracking-tight';
    case 'intratuin':
      return 'text-[#15803D] font-extrabold tracking-tight';
    case 'allpowers':
      return 'text-[#0F172A] font-black uppercase tracking-tighter';
    default:
      return 'text-[#0A3761] font-extrabold tracking-tight';
  }
}

export function formatDutchDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('nl-NL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDutchExpiry(expiresAt: string | null): string {
  if (!expiresAt) return 'Zolang de voorraad strekt';
  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) return `Geldig t/m ${expiresAt}`;
  return `Geldig t/m ${parsed.toLocaleDateString('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;
}

export function parseDiscountParts(badge: string, dealType: 'code' | 'deal') {
  const clean = badge.trim();
  const label = dealType === 'code' ? 'Code' : 'Deal';
  return { value: clean, label };
}
