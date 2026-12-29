import { CheckCircle2, Clock, Scale, ShieldCheck } from 'lucide-react';
import { PARTNER_STORES } from '../data/catalog';
import { StoreId } from '../types/catalog';
import { StoreLogo } from './StoreLogo';

interface TrustAndPartnersProps {
  activeStoreFilter: StoreId | null;
  onSelectStore: (storeId: StoreId) => void;
}

const TRUST_PILLARS = [
  {
    icon: Clock,
    title: 'Realtime prijsupdates',
    subtitle: 'Meerdere keren per dag automatisch ververst',
  },
  {
    icon: Scale,
    title: '100% Onafhankelijk',
    subtitle: 'Wij rangschikken eerlijk op de laagste totaalprijs',
  },
  {
    icon: CheckCircle2,
    title: 'Handmatig gecontroleerde codes',
    subtitle: 'Geen verlopen acties, alleen werkende kortingen',
  },
  {
    icon: ShieldCheck,
    title: 'Alleen betrouwbare NL winkels',
    subtitle: 'Gekoppeld aan erkende Nederlandse webshops',
  },
];

export function TrustAndPartners({ activeStoreFilter, onSelectStore }: TrustAndPartnersProps) {
  return (
    <>
      {/* Trust & USP Strip */}
      <section className="w-full border-y border-slate-200/80 bg-[#F0F4F8]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4">
            {TRUST_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className={`flex items-start gap-3.5 ${
                    idx > 0 ? 'lg:border-l lg:border-slate-300/60 lg:pl-6' : ''
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#0A3761] shadow-sm border border-slate-200/80">
                    <Icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <div>
                    <h3 className="text-[14px] font-bold text-[#0A3761] leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="mt-0.5 text-[12.5px] text-slate-600 leading-snug">
                      {pillar.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Partner Winkels Logo Wall */}
      <section id="winkels" className="mx-auto max-w-[1360px] px-4 sm:px-6 py-12 scroll-mt-24">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-[22px] font-bold tracking-tight text-[#0A3761]">
            Aangesloten Partnerwinkels
          </h2>
          <p className="mt-1.5 text-[14px] text-slate-600">
            Klik op een bouwmarkt of webshop om direct het aanbod en beschikbare kortingscodes te filteren.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {PARTNER_STORES.map((store) => {
            const isSelected = activeStoreFilter === store.id;
            return (
              <button
                key={store.id}
                type="button"
                onClick={() => onSelectStore(store.id)}
                className={`group flex flex-col items-center justify-center gap-2 rounded-xl border px-4 py-5 transition-all duration-200 ${
                  isSelected
                    ? 'border-[#0A3761] bg-[#F0F4F8] shadow-sm'
                    : 'border-[#E2E8F0] bg-white hover:border-[#0A3761]/30 hover:shadow-md'
                }`}
                aria-pressed={isSelected}
              >
                <div className={isSelected ? '' : 'grayscale opacity-70 transition-all duration-200 group-hover:grayscale-0 group-hover:opacity-100'}>
                  <StoreLogo storeId={store.id} size="lg" />
                </div>
                <span className="text-[11.5px] text-slate-500 tabular-nums">
                  {store.offerCount.toLocaleString('nl-NL')} prijzen · ★ {store.rating.toFixed(1).replace('.', ',')}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
