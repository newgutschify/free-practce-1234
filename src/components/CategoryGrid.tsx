import {
  ArrowRight,
  Sofa,
  Trees,
  UtensilsCrossed,
} from 'lucide-react';
import { DEFAULT_COMPARISON_CATEGORIES } from '../data/catalog';
import { CategoryId, ComparisonCategory } from '../types/catalog';

interface CategoryGridProps {
  categories?: ComparisonCategory[];
  activeCategory: CategoryId;
  onSelectCategory: (category: CategoryId) => void;
}

const PARENT_STYLE: Record<string, { iconBg: string; iconColor: string; accentBorder: string; tag: string }> = {
  indoor: {
    iconBg: 'bg-sky-50',
    iconColor: 'text-[#0A3761]',
    accentBorder: 'hover:border-[#0A3761]/45',
    tag: 'Wonen & Interieur',
  },
  buiten: {
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-700',
    accentBorder: 'hover:border-emerald-600/45',
    tag: 'Tuin & Buitenleven',
  },
  outdoor: {
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-700',
    accentBorder: 'hover:border-emerald-600/45',
    tag: 'Tuin & Buitenleven',
  },
  'keuken-eten': {
    iconBg: 'bg-orange-50',
    iconColor: 'text-[#C2410C]',
    accentBorder: 'hover:border-[#FF6600]/45',
    tag: 'Koken & Tafelen',
  },
  'dining-kitchen': {
    iconBg: 'bg-orange-50',
    iconColor: 'text-[#C2410C]',
    accentBorder: 'hover:border-[#FF6600]/45',
    tag: 'Koken & Tafelen',
  },
};

function ParentIcon({ slug, className }: { slug: string; className?: string }) {
  const cls = className ?? 'h-6 w-6';
  if (slug === 'binnen' || slug === 'indoor') return <Sofa className={cls} strokeWidth={1.9} />;
  if (slug === 'buiten' || slug === 'outdoor') return <Trees className={cls} strokeWidth={1.9} />;
  return <UtensilsCrossed className={cls} strokeWidth={1.9} />;
}

export function CategoryGrid({
  categories = DEFAULT_COMPARISON_CATEGORIES,
  activeCategory,
  onSelectCategory,
}: CategoryGridProps) {
  const source = categories.length ? categories : DEFAULT_COMPARISON_CATEGORIES;
  const parents = [...source]
    .filter((c) => c.parent_id === null && c.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <section id="categorieen" className="bg-white border-t border-[#E2E8F0] py-9 scroll-mt-24">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="text-[22px] font-extrabold tracking-tight text-[#0A3761]">
              Shop op categorie · Home &amp; Garden
            </h2>
            <p className="mt-1 text-[14px] text-slate-600">
              Drie overzichtelijke hoofdcategorieën met directe subcategorieën en actuele totaalprijzen.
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {parents.map((parent) => {
            const subs = source
              .filter((s) => s.parent_id === parent.id && s.is_active)
              .sort((a, b) => a.sort_order - b.sort_order);
            const style = PARENT_STYLE[parent.slug] ?? PARENT_STYLE.indoor;
            const isParentActive = activeCategory === parent.slug;

            return (
              <div
                key={parent.id}
                className={`flex flex-col rounded-2xl border bg-white p-5 transition-all duration-150 ${
                  isParentActive
                    ? 'border-[#0A3761] bg-[#F8FAFC] shadow-md'
                    : `border-[#E2E8F0] ${style.accentBorder} hover:shadow-md`
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectCategory(isParentActive ? 'all' : parent.slug)}
                  className="group flex items-start gap-3.5 text-left"
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105 ${style.iconBg} ${style.iconColor}`}
                  >
                    <ParentIcon slug={parent.slug} className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[17px] font-extrabold text-[#0A3761] group-hover:text-[#FF6600] transition-colors">
                        {parent.name_nl}
                      </h3>
                      <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#FF6600] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                    <p className="mt-0.5 text-[12px] font-medium text-slate-500">
                      {style.tag} · {subs.length} subcategorieën
                      {typeof parent.product_count === 'number' && parent.product_count > 0
                        ? ` · ${parent.product_count} ${parent.product_count === 1 ? 'product' : 'producten'}`
                        : ''}
                    </p>
                  </div>
                </button>

                {subs.length > 0 && (
                  <ul className="mt-4 pt-3.5 border-t border-slate-100 flex flex-col gap-1.5">
                    {subs.map((sub) => {
                      const isSubActive = activeCategory === sub.slug;
                      return (
                        <li key={sub.id}>
                          <button
                            type="button"
                            onClick={() => onSelectCategory(isSubActive ? 'all' : sub.slug)}
                            className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors text-left ${
                              isSubActive
                                ? 'bg-[#0A3761] text-white font-semibold'
                                : 'text-slate-700 hover:bg-[#F0F4F8] hover:text-[#0A3761]'
                            }`}
                          >
                            <span className="truncate">{sub.name_nl}</span>
                            {typeof sub.product_count === 'number' && sub.product_count > 0 && (
                              <span
                                className={`text-[11px] font-semibold tabular-nums shrink-0 ${
                                  isSubActive ? 'text-white/90' : 'text-slate-400'
                                }`}
                              >
                                {sub.product_count}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
