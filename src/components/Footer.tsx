import { DEFAULT_COMPARISON_CATEGORIES } from '../data/catalog';
import { CategoryId, ComparisonCategory } from '../types/catalog';
import type { PublicCmsPage } from './PublicContentViews';
import { DealyxLogo } from './DealyxLogo';

interface FooterProps {
  cmsPages?: PublicCmsPage[];
  categories?: ComparisonCategory[];
  onSelectCategory: (category: CategoryId) => void;
  onScrollTo: (id: string) => void;
  onNavigatePath: (path: string) => void;
}

export function Footer({
  cmsPages = [],
  categories = DEFAULT_COMPARISON_CATEGORIES,
  onSelectCategory,
  onScrollTo,
  onNavigatePath,
}: FooterProps) {
  const source = categories.length ? categories : DEFAULT_COMPARISON_CATEGORIES;
  const parents = [...source]
    .filter((c) => c.parent_id === null && c.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);
  const featuredSubs = source
    .filter((c) => c.parent_id !== null && c.is_active)
    .sort((a, b) => (b.product_count ?? 0) - (a.product_count ?? 0))
    .slice(0, 2);
  const footerCats = [...parents, ...featuredSubs];

  return (
    <footer className="bg-[#0A3761] text-slate-200 border-t border-white/10">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/10">
          <div className="md:col-span-5">
            <DealyxLogo dark />
            <p className="mt-4 max-w-[42ch] text-[13.5px] leading-[1.6] text-slate-300">
              Dealyx.nl is het onafhankelijke Nederlandse platform voor prijsvergelijking
              en de beste deals voor wonen, tuin en dagelijks shoppen. Transparant vergeleken op totaalprijs inclusief verzending.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-white mb-3">
              Populaire categorieën
            </h3>
            <ul className="space-y-2 text-[13.5px] text-slate-300">
              {footerCats.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.slug)}
                    className="hover:text-white transition-colors"
                  >
                    {cat.name_nl}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-white mb-3">
              Ontdekken
            </h3>
            <ul className="space-y-2 text-[13.5px] text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigatePath('/');
                    setTimeout(() => onScrollTo('prijsdalingen'), 80);
                  }}
                  className="hover:text-white"
                >
                  Prijsdalingen
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigatePath('/');
                    setTimeout(() => onScrollTo('winkels'), 80);
                  }}
                  className="hover:text-white"
                >
                  Winkels
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigatePath('/blog')}
                  className="hover:text-white"
                >
                  Koopgidsen &amp; Blog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigatePath('/admin')}
                  className="hover:text-white text-white/90 font-semibold"
                >
                  Beheerportaal
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-[13px] font-bold uppercase tracking-wider text-white mb-3">
              Informatie
            </h3>
            <ul className="space-y-2 text-[13.5px] text-slate-300">
              {cmsPages.length > 0 ? (
                cmsPages.slice(0, 6).map((page) => (
                  <li key={page.id}>
                    <button
                      type="button"
                      onClick={() => onNavigatePath(`/${page.slug}`)}
                      className="hover:text-white transition-colors"
                    >
                      {page.title_nl}
                    </button>
                  </li>
                ))
              ) : (
                <>
                  <li><button type="button" onClick={() => onNavigatePath('/over-ons')} className="hover:text-white">Over ons</button></li>
                  <li><button type="button" onClick={() => onNavigatePath('/hoe-wij-vergelijken')} className="hover:text-white">Hoe wij vergelijken</button></li>
                  <li><button type="button" onClick={() => onNavigatePath('/privacybeleid')} className="hover:text-white">Privacybeleid</button></li>
                  <li><button type="button" onClick={() => onNavigatePath('/cookieverklaring')} className="hover:text-white">Cookieverklaring</button></li>
                  <li><button type="button" onClick={() => onNavigatePath('/affiliate-verklaring')} className="hover:text-white">Affiliate-verklaring</button></li>
                  <li><button type="button" onClick={() => onNavigatePath('/contact')} className="hover:text-white">Contact</button></li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-slate-300/85">
          <span>© 2026 Dealyx.nl · Alle rechten voorbehouden.</span>
          <span>Prijzen zijn inclusief btw en kunnen per winkel wijzigen.</span>
        </div>
      </div>
    </footer>
  );
}
