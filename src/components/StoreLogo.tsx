import { StoreId } from '../types/catalog';

interface StoreLogoProps {
  storeId: StoreId;
  size?: 'sm' | 'md' | 'lg';
  grayscaleOnRest?: boolean;
}

export function StoreLogo({ storeId, size = 'md', grayscaleOnRest = false }: StoreLogoProps) {
  const heightClass =
    size === 'sm' ? 'h-5 text-sm' : size === 'lg' ? 'h-8 text-xl' : 'h-7 text-base';
  const restClass = grayscaleOnRest
    ? 'grayscale opacity-70 transition-all duration-200 group-hover:grayscale-0 group-hover:opacity-100'
    : '';

  const renderWordmark = () => {
    switch (storeId) {
      case 'bol':
        return (
          <span className={`inline-flex items-center font-extrabold tracking-tight ${heightClass} text-[#0000A4]`}>
            bol<span className="text-[#0000A4]">.com</span>
            <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-[#0000A4]" />
          </span>
        );
      case 'coolblue':
        return (
          <span className={`inline-flex items-center gap-1.5 font-extrabold tracking-tight ${heightClass}`}>
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0090E3] text-[10px] font-black text-white">
              C
            </span>
            <span className="text-[#0090E3]">cool</span>
            <span className="-ml-1.5 text-[#FF6600]">blue</span>
          </span>
        );
      case 'praxis':
        return (
          <span className={`inline-flex items-center font-black tracking-tight ${heightClass}`}>
            <span className="rounded bg-[#FFB800] px-2 py-0.5 text-[13px] font-black tracking-wide text-[#111827]">
              PRAXIS
            </span>
          </span>
        );
      case 'hornbach':
        return (
          <span className={`inline-flex items-center font-black tracking-tight ${heightClass}`}>
            <span className="rounded bg-[#FF6600] px-2 py-0.5 text-[12px] font-black tracking-wider text-white">
              HORNBACH
            </span>
          </span>
        );
      case 'gamma':
        return (
          <span className={`inline-flex items-center font-black tracking-tight ${heightClass}`}>
            <span className="rounded border-2 border-[#004B93] bg-white px-2 py-0.5 text-[12px] font-black tracking-wider text-[#004B93]">
              GAMMA
            </span>
          </span>
        );
      case 'karwei':
        return (
          <span className={`inline-flex items-center font-extrabold tracking-[0.14em] ${heightClass} text-[#1E293B]`}>
            KARWEI
          </span>
        );
      case 'fonq':
        return (
          <span className={`inline-flex items-center font-black tracking-tight ${heightClass} text-[#1E293B]`}>
            fon<span className="text-[#E1306C]">Q</span>
          </span>
        );
      case 'leenbakker':
        return (
          <span className={`inline-flex items-center font-black tracking-tight ${heightClass}`}>
            <span className="text-[#E30613]">Leen</span>
            <span className="ml-1 font-bold text-[#1E293B]">Bakker</span>
          </span>
        );
    }
  };

  return <span className={`inline-flex items-center select-none whitespace-nowrap ${restClass}`}>{renderWordmark()}</span>;
}
