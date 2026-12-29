import { useState } from 'react';
import {
  Armchair,
  Cpu,
  Flame,
  Hammer,
  Scissors,
  Sofa,
  Tag,
  Trees,
} from 'lucide-react';
import { HERO_IMAGE, QUICK_FILTERS } from '../data/catalog';
import { CategoryId } from '../types/catalog';

interface HeroSectionProps {
  activeCategory: CategoryId;
  onQuickFilter: (category?: CategoryId, scrollTo?: string) => void;
}

function getFilterIcon(id: string) {
  const cls = 'h-3.5 w-3.5 shrink-0';
  switch (id) {
    case 'tuinmeubelen':
      return <Armchair className={cls} />;
    case 'grasmaaiers':
      return <Scissors className={cls} />;
    case 'barbecues':
      return <Flame className={cls} />;
    case 'kortingscodes':
      return <Tag className={cls} />;
    case 'gereedschap':
      return <Hammer className={cls} />;
    case 'binnenmeubels':
      return <Sofa className={cls} />;
    case 'smarthome':
      return <Cpu className={cls} />;
    default:
      return <Trees className={cls} />;
  }
}

export function HeroSection({ activeCategory, onQuickFilter }: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-[1360px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[380px] lg:min-h-[430px]">
          {/* Left Content Column */}
          <div className="relative z-10 lg:col-span-6 flex flex-col justify-center px-5 py-10 sm:px-8 lg:py-12 lg:pr-10 bg-white">
            <h1 className="text-[clamp(2rem,3.4vw,3rem)] font-extrabold leading-[1.1] tracking-[-0.025em] text-[#0A3761] [text-wrap:balance]">
              Vergelijk slim. Bespaar op alles voor Huis &amp; Tuin.
            </h1>

            <p className="mt-4 max-w-[54ch] text-[16px] leading-[1.6] text-slate-600">
              Vind direct de laagste prijzen &amp; beste kortingscodes van alle Nederlandse
              bouwmarkten en webshops.
            </p>

            {/* Quick filter interactive buttons */}
            <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Snelfilters">
              {QUICK_FILTERS.map((filter) => {
                const isActive = filter.category && activeCategory === filter.category;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => onQuickFilter(filter.category, filter.scrollTo)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-[#0A3761] bg-[#0A3761] text-white shadow-sm'
                        : filter.scrollTo === 'kortingscodes'
                          ? 'border-[#FF6600]/30 bg-[#FFF4EC] text-[#C2410C] hover:border-[#FF6600] hover:bg-[#FF6600] hover:text-white'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:border-[#0A3761]/40 hover:bg-[#F0F4F8] hover:text-[#0A3761]'
                    }`}
                  >
                    {getFilterIcon(filter.id)}
                    <span>{filter.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Quiet inline proof line */}
            <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-500">
              <span className="font-semibold text-[#047857] tabular-nums">12.550+ producten</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">150+ NL bouwmarkten &amp; webshops</span>
              <span aria-hidden="true">·</span>
              <span>Dagelijks gecontroleerd</span>
            </div>
          </div>

          {/* Right Lifestyle Visual Column */}
          <div className="relative lg:col-span-6 min-h-[260px] lg:min-h-full overflow-hidden bg-slate-100">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE}
                alt="Moderne Nederlandse tuin met luxe houten pergola, lounge set en sfeervolle buitenverlichting"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A3761] via-[#11497D] to-[#10B981]/60 p-8 text-white">
                <div className="flex flex-col items-center text-center">
                  <Trees className="h-12 w-12 opacity-90" />
                  <p className="mt-3 text-lg font-bold">Huis &amp; Tuin Inspiratie</p>
                </div>
              </div>
            )}
            {/* Seamless soft gradient transition from left white panel */}
            <div
              className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-white via-white/75 to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-white/50 to-transparent lg:hidden"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
