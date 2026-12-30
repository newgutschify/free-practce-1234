import { CATEGORIES } from '../data/catalog';
import { CategoryId } from '../types/catalog';
import type { PublicCmsPage } from './PublicContentViews';
import { DealyxLogo } from './DealyxLogo';

interface FooterProps {
  cmsPages?: PublicCmsPage[];
  onSelectCategory: (category: CategoryId) => void;
  onScrollTo: (id: string) => void;
  onNavigatePath: (path: string) => void;
}

export function Footer({
  cmsPages = [],
  onSelectCategory,
  onScrollTo,
  onNavigatePath,
}: FooterProps) {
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
              {CATEGORIES.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigatePath('/');
                      onSelectCategory(cat.id);
                      setTimeout(() => onScrollTo('prijsdalingen'), 80);
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {cat.label}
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
                cmsPages.slice(0, 5).map((page) => (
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
