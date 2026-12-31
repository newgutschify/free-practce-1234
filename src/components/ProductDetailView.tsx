import { ArrowLeft, CheckCircle2, ExternalLink, Heart, Star, TrendingDown } from 'lucide-react';
import { formatEur } from '../lib/api';
import { Product } from '../types/catalog';
import { ProductBrandLogo } from './ProductBrandLogo';
import { StoreLogo } from './StoreLogo';

interface ProductDetailViewProps {
  product: Product;
  isSaved: boolean;
  onBack: () => void;
  onToggleSave: (productId: string) => void;
}

export function ProductDetailView({
  product,
  isSaved,
  onBack,
  onToggleSave,
}: ProductDetailViewProps) {
  const history = product.priceHistory.length > 1 ? product.priceHistory : [product.originalPrice, product.lowestPrice];
  const minPrice = Math.min(...history);
  const maxPrice = Math.max(...history);
  const range = Math.max(1, maxPrice - minPrice);

  const svgWidth = 560;
  const svgHeight = 160;
  const padX = 16;
  const padY = 18;
  const points = history
    .map((price, idx) => {
      const x = padX + (idx / Math.max(1, history.length - 1)) * (svgWidth - padX * 2);
      const y = svgHeight - padY - ((price - minPrice) / range) * (svgHeight - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPoints = `${padX},${svgHeight - padY} ${points} ${svgWidth - padX},${svgHeight - padY}`;
  const sortedOffers = [...product.offers].sort(
    (a, b) => a.price + a.shippingCost - (b.price + b.shippingCost),
  );

  return (
    <div className="mx-auto max-w-[1360px] px-4 sm:px-6 py-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0A3761] hover:underline mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Terug naar prijsvergelijking</span>
      </button>

      {/* Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm">
        <div className="lg:col-span-5 flex items-center justify-center rounded-xl bg-[#F8FAFC] p-6">
          <img
            src={product.image}
            alt={product.title}
            referrerPolicy="no-referrer"
            className="max-h-[340px] w-full object-contain"
          />
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold">
              <ProductBrandLogo brand={product.brand} size="sm" />
              <span className="text-slate-300">·</span>
              <span className="text-[#0A3761]">{product.categoryLabel}</span>
              {product.dropPercent > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[#047857]">
                  <TrendingDown className="h-3.5 w-3.5" />
                  -{product.dropPercent}% prijsdaling
                </span>
              )}
            </div>

            <h1 className="mt-2 text-[26px] sm:text-[32px] font-extrabold tracking-tight text-[#0A3761]">
              {product.title}
            </h1>

            <div className="mt-2 inline-flex items-center gap-1.5 text-[13.5px] text-slate-600">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="font-bold text-slate-900 tabular-nums">{product.rating.toFixed(1)}</span>
              <span className="tabular-nums">({product.reviewCount} beoordelingen)</span>
            </div>

            <p className="mt-4 text-[15px] leading-relaxed text-slate-600">{product.shortDesc}</p>

            {product.specs.length > 0 && (
              <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13.5px] text-slate-700">
                {product.specs.map((spec) => (
                  <li key={spec} className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-[12px] font-medium text-slate-500">Laagste totaalprijs vandaag</span>
              <div className="flex items-baseline gap-3">
                <span className="text-[32px] font-extrabold text-[#0A3761] tabular-nums">
                  {formatEur(product.lowestPrice)}
                </span>
                {product.originalPrice > product.lowestPrice && (
                  <span className="text-[15px] text-slate-400 line-through tabular-nums">
                    {formatEur(product.originalPrice)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onToggleSave(product.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2.5 text-[13.5px] font-semibold transition-colors ${
                  isSaved
                    ? 'border-[#FF6600] bg-[#FFF4EC] text-[#C2410C]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#FF6600] text-[#FF6600]' : ''}`} />
                <span>{isSaved ? 'Bewaard' : 'Bewaar'}</span>
              </button>
              {sortedOffers[0] && (
                <a
                  href={sortedOffers[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#FF6600] px-5 py-2.5 text-[14px] font-bold text-white hover:bg-[#E55B00] transition-colors"
                >
                  <span>Naar goedkoopste winkel</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Merchant Price Comparison Table + 90-Day History */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-[#0A3761]">
              Prijsvergelijking ({sortedOffers.length} aanbiedingen)
            </h2>
            <span className="text-[12px] font-medium text-slate-500">Gesorteerd op totaalprijs</span>
          </div>

          <div className="divide-y divide-slate-100">
            {sortedOffers.map((offer, idx) => {
              const total = offer.price + offer.shippingCost;
              return (
                <div
                  key={`${offer.storeId}-${idx}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <StoreLogo storeId={offer.storeId} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0A3761]">{offer.storeName}</span>
                        {idx === 0 && (
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#047857]">
                            Laagste prijs
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] text-slate-500 truncate">{offer.deliveryText}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                    <div className="text-right">
                      <div className="text-[20px] font-extrabold text-[#0A3761] tabular-nums">
                        {formatEur(total)}
                      </div>
                      <div className="text-[11.5px] text-[#047857]">
                        {offer.shippingCost === 0
                          ? 'Gratis verzending'
                          : `+ ${formatEur(offer.shippingCost)} verzendkosten`}
                      </div>
                    </div>
                    <a
                      href={offer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6600] px-4 py-2 text-[13px] font-bold text-white hover:bg-[#E55B00] whitespace-nowrap"
                    >
                      <span>Naar winkel</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
          <h2 className="text-[17px] font-bold text-[#0A3761]">90-dagen prijshistorie</h2>
          <p className="mt-1 text-[12.5px] text-slate-500">
            Verloop van de laagste geregistreerde winkelprijs.
          </p>

          <div className="mt-5 rounded-xl bg-[#F8FAFC] p-3 border border-slate-100">
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto" role="img" aria-label="Prijsverloop grafiek">
              <defs>
                <linearGradient id="htv-price-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <polygon points={areaPoints} fill="url(#htv-price-grad)" />
              <polyline
                fill="none"
                stroke="#0A3761"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={points}
              />
            </svg>
          </div>

          <dl className="mt-5 space-y-2.5 text-[13.5px]">
            <div className="flex justify-between">
              <dt className="text-slate-500">Laagste prijs ooit</dt>
              <dd className="font-bold text-[#047857] tabular-nums">{formatEur(minPrice)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Hoogste prijs (90 dagen)</dt>
              <dd className="font-bold text-slate-800 tabular-nums">{formatEur(maxPrice)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2.5">
              <dt className="text-slate-500">Besparing vandaag</dt>
              <dd className="font-bold text-[#FF6600] tabular-nums">
                {formatEur(Math.max(0, maxPrice - product.lowestPrice))}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
