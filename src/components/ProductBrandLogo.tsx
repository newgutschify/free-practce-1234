interface ProductBrandLogoProps {
  brand: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

function normalizeBrand(brand: string): string {
  return brand
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function ProductBrandLogo({
  brand,
  size = 'sm',
  className = '',
}: ProductBrandLogoProps) {
  const key = normalizeBrand(brand || '');
  const label = (brand || 'Merk').trim();

  const sizeWrap =
    size === 'xs'
      ? 'h-[22px] px-1.5 text-[9.5px]'
      : size === 'md'
        ? 'h-[30px] px-2.5 text-[12px]'
        : 'h-[25px] px-2 text-[10.5px]';

  const base = `inline-flex items-center justify-center rounded-[5px] border bg-white font-black tracking-tight select-none whitespace-nowrap shrink-0 leading-none ${sizeWrap} ${className}`;

  if (key.includes('bosch')) {
    return (
      <span className={`${base} border-slate-200 gap-1`} title="Bosch">
        <span className="inline-flex h-3 w-3 items-center justify-center rounded-full border-[1.5px] border-[#0A3761] text-[7px] font-black text-[#E20015]">
          B
        </span>
        <span className="text-[#E20015] tracking-[0.06em]">BOSCH</span>
      </span>
    );
  }

  if (key.includes('weber')) {
    return (
      <span className={`${base} border-[#B91C1C]/25 bg-[#FEF2F2] text-[#B91C1C] tracking-[0.06em]`} title="Weber">
        weber
      </span>
    );
  }

  if (key.includes('hartman')) {
    return (
      <span className={`${base} border-[#0A3761]/25 bg-[#F0F4F8] text-[#0A3761] tracking-[0.08em]`} title="Hartman">
        HARTMAN
      </span>
    );
  }

  if (key.includes('karcher') || key.includes('kaercher')) {
    return (
      <span className={`${base} border-[#EAB308] bg-[#FEF08A] text-[#111827] tracking-[0.06em]`} title="Kärcher">
        KÄRCHER
      </span>
    );
  }

  if (key.includes('philipshue') || key === 'hue') {
    return (
      <span className={`${base} border-[#0B5ED7]/25 bg-[#EFF6FF] gap-1`} title="Philips Hue">
        <span className="text-[#0B5ED7] tracking-[0.05em]">PHILIPS</span>
        <span className="text-[#7C3AED] font-bold">hue</span>
      </span>
    );
  }

  if (key.includes('philips')) {
    return (
      <span className={`${base} border-[#0B5ED7]/25 bg-[#EFF6FF] text-[#0B5ED7] tracking-[0.08em]`} title="Philips">
        PHILIPS
      </span>
    );
  }

  if (key.includes('makita')) {
    return (
      <span className={`${base} border-[#008C95] bg-[#008C95] text-white tracking-[0.05em] italic`} title="Makita">
        Makita
      </span>
    );
  }

  if (key.includes('gardena')) {
    return (
      <span className={`${base} border-[#004E8A]/25 bg-[#FFF7ED] gap-1`} title="Gardena">
        <span className="inline-block h-2 w-2 rounded-full bg-[#FF6600]" />
        <span className="text-[#004E8A] tracking-[0.04em]">GARDENA</span>
      </span>
    );
  }

  if (key.includes('husqvarna')) {
    return (
      <span className={`${base} border-[#0A3761]/30 bg-[#F0F4F8] gap-1`} title="Husqvarna">
        <span className="inline-flex h-3 w-3 items-center justify-center rounded-sm bg-[#0A3761] text-[8px] font-black text-white">
          H
        </span>
        <span className="text-[#0A3761] tracking-[0.03em]">Husqvarna</span>
      </span>
    );
  }

  if (key.includes('delonghi')) {
    return (
      <span className={`${base} border-[#0A3761]/25 bg-white text-[#0A3761] italic font-serif tracking-normal`} title="De'Longhi">
        De&apos;Longhi
      </span>
    );
  }

  if (key.includes('dyson')) {
    return (
      <span className={`${base} border-slate-900 bg-slate-900 text-white tracking-[0.12em] font-semibold`} title="Dyson">
        dyson
      </span>
    );
  }

  if (key.includes('samsung')) {
    return (
      <span className={`${base} border-[#1428A0] bg-[#1428A0] text-white tracking-[0.08em] rounded-full`} title="Samsung">
        SAMSUNG
      </span>
    );
  }

  if (key.includes('leenbakker')) {
    return (
      <span className={`${base} border-[#E30613]/25 bg-[#FEF2F2] text-[#E30613] tracking-normal`} title="Leen Bakker">
        Leen Bakker
      </span>
    );
  }

  if (key.includes('miele')) {
    return (
      <span className={`${base} border-[#8C0014] bg-[#8C0014] text-white tracking-[0.08em]`} title="Miele">
        Miele
      </span>
    );
  }

  if (key.includes('worx')) {
    return (
      <span className={`${base} border-[#EA580C] bg-[#FF6600] text-white tracking-[0.08em]`} title="Worx">
        WORX
      </span>
    );
  }

  if (key.includes('lecreuset')) {
    return (
      <span className={`${base} border-[#EA580C]/30 bg-[#FFF7ED] text-[#C2410C] tracking-[0.05em]`} title="Le Creuset">
        LE CREUSET
      </span>
    );
  }

  // Clean monogram fallback for any new brand added via Admin
  const initial = label.charAt(0).toUpperCase() || 'M';
  return (
    <span className={`${base} border-slate-200 bg-slate-50 text-[#0A3761] gap-1`} title={label}>
      <span className="inline-flex h-3 w-3 items-center justify-center rounded-[3px] bg-[#0A3761] text-[7.5px] font-black text-white">
        {initial}
      </span>
      <span className="uppercase tracking-[0.05em] max-w-[76px] truncate">{label}</span>
    </span>
  );
}
