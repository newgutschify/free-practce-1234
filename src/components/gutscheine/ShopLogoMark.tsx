import { useState } from 'react';

interface ShopLogoMarkProps {
  name: string;
  slug: string;
  logoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

interface BrandVisual {
  bg: string;
  fg: string;
  accent?: string;
  border?: string;
  label: string;
  textClass: string;
}

function getBrandVisual(slug: string, name: string): BrandVisual {
  switch (slug) {
    case 'praxis':
      return {
        bg: 'bg-[#003366]',
        fg: 'text-[#FACC15]',
        accent: 'bg-[#FACC15]',
        label: 'PRAXIS',
        textClass: 'font-black tracking-[0.08em]',
      };
    case 'bol-com':
    case 'bol':
      return {
        bg: 'bg-[#0000A4]',
        fg: 'text-white',
        accent: 'bg-white',
        label: 'bol.',
        textClass: 'font-black tracking-tight lowercase',
      };
    case 'gamma':
      return {
        bg: 'bg-[#003865]',
        fg: 'text-white',
        accent: 'bg-[#E2E8F0]',
        label: 'GAMMA',
        textClass: 'font-black tracking-[0.09em]',
      };
    case 'karwei':
      return {
        bg: 'bg-[#111827]',
        fg: 'text-white',
        accent: 'bg-[#D97706]',
        label: 'KARWEI',
        textClass: 'font-extrabold tracking-[0.12em]',
      };
    case 'hornbach':
      return {
        bg: 'bg-[#FF6600]',
        fg: 'text-white',
        accent: 'bg-[#0F172A]',
        label: 'HORNBACH',
        textClass: 'font-black tracking-tight',
      };
    case 'ikea':
      return {
        bg: 'bg-[#0058A3]',
        fg: 'text-[#FFDA1A]',
        accent: 'bg-[#FFDA1A]',
        label: 'IKEA',
        textClass: 'font-black tracking-[0.12em]',
      };
    case 'coolblue':
      return {
        bg: 'bg-[#0090E3]',
        fg: 'text-white',
        accent: 'bg-[#FF6600]',
        label: 'coolblue',
        textClass: 'font-extrabold tracking-tight lowercase',
      };
    case 'fonq':
      return {
        bg: 'bg-[#0A3761]',
        fg: 'text-white',
        accent: 'bg-[#E11D48]',
        label: 'fonQ',
        textClass: 'font-extrabold tracking-tight',
      };
    case 'leen-bakker':
    case 'leenbakker':
      return {
        bg: 'bg-[#B91C1C]',
        fg: 'text-white',
        label: 'Leen Bakker',
        textClass: 'font-extrabold tracking-tight',
      };
    case 'kwantum':
      return {
        bg: 'bg-[#047857]',
        fg: 'text-white',
        accent: 'bg-[#FACC15]',
        label: 'KWANTUM',
        textClass: 'font-black tracking-[0.04em]',
      };
    case 'intratuin':
      return {
        bg: 'bg-[#166534]',
        fg: 'text-white',
        accent: 'bg-[#86EFAC]',
        label: 'Intratuin',
        textClass: 'font-extrabold tracking-tight',
      };
    case 'allpowers':
      return {
        bg: 'bg-[#0F172A]',
        fg: 'text-[#38BDF8]',
        accent: 'bg-[#10B981]',
        label: 'ALLPOWERS',
        textClass: 'font-black tracking-tight',
      };
    default:
      return {
        bg: 'bg-[#F8FAFC]',
        fg: 'text-[#0A3761]',
        border: 'border-[#E2E8F0]',
        label: name,
        textClass: 'font-extrabold tracking-tight',
      };
  }
}

const SIZE_CLASSES = {
  sm: {
    box: 'h-10 w-[86px] px-2 rounded-lg',
    img: 'max-h-7 max-w-[74px]',
    text: 'text-[11px]',
  },
  md: {
    box: 'h-12 w-[108px] px-2.5 rounded-xl',
    img: 'max-h-8 max-w-[92px]',
    text: 'text-[12.5px]',
  },
  lg: {
    box: 'h-16 w-[144px] px-3 rounded-2xl',
    img: 'max-h-11 max-w-[120px]',
    text: 'text-[15px]',
  },
};

export function ShopLogoMark({ name, slug, logoUrl, size = 'md' }: ShopLogoMarkProps) {
  const [imgError, setImgError] = useState(false);
  const s = SIZE_CLASSES[size];

  if (logoUrl && !imgError) {
    return (
      <div
        className={`${s.box} shrink-0 flex items-center justify-center border border-[#E2E8F0] bg-white overflow-hidden`}
      >
        <img
          src={logoUrl}
          alt={`${name} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${s.img} w-auto object-contain`}
        />
      </div>
    );
  }

  const v = getBrandVisual(slug, name);
  const isCompactLabel = v.label.length > 9;

  return (
    <div
      className={`${s.box} ${v.bg} ${
        v.border ? `border ${v.border}` : 'border border-black/5'
      } shrink-0 relative flex items-center justify-center overflow-hidden shadow-xs select-none`}
      aria-label={`${name} logo`}
    >
      {v.accent && (
        <span
          aria-hidden="true"
          className={`absolute bottom-0 left-0 right-0 h-[3px] ${v.accent} opacity-90`}
        />
      )}
      <span
        className={`${v.fg} ${v.textClass} ${
          isCompactLabel ? 'text-[10px] leading-none text-center' : s.text
        } truncate max-w-full`}
      >
        {v.label}
      </span>
    </div>
  );
}
