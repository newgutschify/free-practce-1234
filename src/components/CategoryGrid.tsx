import {
  Armchair,
  Cpu,
  Flame,
  Hammer,
  Lamp,
  Scissors,
  Sofa,
  UtensilsCrossed,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { CategoryId } from '../types/catalog';

interface CategoryGridProps {
  activeCategory: CategoryId;
  onSelectCategory: (category: CategoryId) => void;
}

function CategoryIcon({ id, className }: { id: CategoryId; className?: string }) {
  const cls = className ?? 'h-6 w-6';
  switch (id) {
    case 'tuinmeubelen':
      return <Armchair className={cls} strokeWidth={1.8} />;
    case 'grasmaaiers':
      return <Scissors className={cls} strokeWidth={1.8} />;
    case 'barbecues':
      return <Flame className={cls} strokeWidth={1.8} />;
    case 'wonen':
      return <Sofa className={cls} strokeWidth={1.8} />;
    case 'verlichting':
      return <Lamp className={cls} strokeWidth={1.8} />;
    case 'smarthome':
      return <Cpu className={cls} strokeWidth={1.8} />;
    case 'keuken':
      return <UtensilsCrossed className={cls} strokeWidth={1.8} />;
    case 'klus':
    default:
      return <Hammer className={cls} strokeWidth={1.8} />;
  }
}

export function CategoryGrid({ activeCategory, onSelectCategory }: CategoryGridProps) {
  return (
    <section id="categorieen" className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-12 pb-6 scroll-mt-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <h2 className="text-[24px] font-bold tracking-tight text-[#0A3761]">
            Populaire Categorieën
          </h2>
          <p className="mt-1 text-[14px] text-slate-600">
            Kies een categorie en vergelijk direct actuele aanbiedingen bij Nederlandse winkels.
          </p>
        </div>
        {activeCategory !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="text-[13px] font-semibold text-[#FF6600] hover:text-[#E55B00] hover:underline self-start sm:self-auto whitespace-nowrap"
          >
            Toon alle categorieën
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
        {CATEGORIES.map((category) => {
          const isActive = activeCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelectCategory(isActive ? 'all' : category.id)}
              className={`group flex items-center gap-3.5 rounded-xl border p-4 text-left transition-all duration-150 ${
                isActive
                  ? 'border-[#0A3761] bg-[#F0F4F8] shadow-sm'
                  : 'border-[#E2E8F0] bg-white hover:border-[#0A3761]/35 hover:shadow-md hover:-translate-y-0.5'
              }`}
              aria-pressed={isActive}
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105 ${category.iconBg} ${category.iconColor}`}
              >
                <CategoryIcon id={category.id} className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-bold leading-snug text-[#0F172A] group-hover:text-[#0A3761] truncate">
                  {category.label}
                </span>
                <span className="mt-0.5 block text-[12px] text-slate-500 tabular-nums">
                  {category.count}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
