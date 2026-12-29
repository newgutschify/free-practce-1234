import { FormEvent, useState } from 'react';
import {
  Bell,
  Check,
  ExternalLink,
  Heart,
  Star,
  TrendingDown,
  Truck,
  X,
} from 'lucide-react';
import { formatEuro, formatEuroExact } from '../data/catalog';
import { Product } from '../types/catalog';
import { StoreLogo } from './StoreLogo';

interface PriceComparisonModalProps {
  product: Product;
  isSaved: boolean;
  priceAlertTarget?: number;
  onClose: () => void;
  onToggleSave: (productId: string) => void;
  onSetPriceAlert: (productId: string, targetPrice: number) => void;
  onStoreVisit: (storeName: string, productTitle: string) => void;
}

function PriceTrendChart({ history, currentLowest }: { history: number[]; currentLowest: number }) {
  const width = 460;
  const height = 108;
  const padX = 10;
  const padY = 14;
  const minVal = Math.min(...history) - 15;
  const maxVal = Math.max(...history) + 15;
  const range = Math.max(1, maxVal - minVal);

  const points = history.map((val, i) => {
    const x = padX + (i / (history.length - 1)) * (width - padX * 2);
    const y = padY + ((maxVal - val) / range) * (height - padY * 2);
    return { x, y, val };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;
  const lastPoint = points[points.length - 1];

  return (
    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
      <div className="flex items-center justify-between text-[12px] mb-2">
        <span className="font-semibold text-[#0A3761]">Prijsverloop (laatste 90 dagen)</span>
        <span className="font-semibold text-[#047857] tabular-nums">
          Laagste punt: {formatEuro(currentLowest)}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[96px] overflow-visible"
        role="img"
        aria-label={`Prijsverloop daalde van ${formatEuro(history[0])} naar ${formatEuro(currentLowest)}`}
      >
        <defs>
          <linearGradient id="priceAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line
          x1={padX}
          y1={points[0].y}
          x2={width - padX}
          y2={points[0].y}
          stroke="#CBD5E1"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        <path d={areaPath} fill="url(#priceAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="#0A3761"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={lastPoint.x} cy={lastPoint.y} r="5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />
      </svg>
      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
        <span>90 dagen geleden ({formatEuro(history[0])})</span>
        <span>Vandaag ({formatEuro(currentLowest)})</span>
      </div>
    </div>
  );
}

export function PriceComparisonModal({
  product,
  isSaved,
  priceAlertTarget,
  onClose,
  onToggleSave,
  onSetPriceAlert,
  onStoreVisit,
}: PriceComparisonModalProps) {
  const defaultTarget = priceAlertTarget ?? Math.max(10, Math.round(product.lowestPrice * 0.92));
  const [targetInput, setTargetInput] = useState(String(defaultTarget));
  const [alertSaved, setAlertSaved] = useState(Boolean(priceAlertTarget));

  const sortedOffers = [...product.offers].sort(
    (a, b) => a.price + a.shippingCost - (b.price + b.shippingCost),
  );

  const handleAlertSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(targetInput);
    if (Number.isFinite(parsed) && parsed > 0) {
      onSetPriceAlert(product.id, Math.round(parsed));
      setAlertSaved(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#072746]/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop relative flex max-h-[92vh] w-full max-w-[920px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 bg-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[12px] text-slate-500">
              <span className="font-bold uppercase tracking-wider text-slate-400">
                {product.brand}
              </span>
              <span aria-hidden="true">·</span>
              <span>{product.categoryLabel}</span>
            </div>
            <h2
              id="compare-modal-title"
              className="mt-0.5 text-[20px] sm:text-[22px] font-extrabold text-[#0A3761] leading-snug"
            >
              {product.title}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(product.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                isSaved
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
              <span className="hidden sm:inline">{isSaved ? 'Opgeslagen' : 'Bewaren'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Sluit prijsvergelijking"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left overview */}
            <div className="md:col-span-5 flex flex-col gap-4">
              <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-slate-200 bg-white p-4">
                <img
                  src={product.image}
                  alt={product.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>

              <p className="text-[13.5px] leading-[1.55] text-slate-600">{product.shortDesc}</p>

              <ul className="space-y-1.5 text-[13px] text-slate-700">
                {product.specs.map((spec) => (
                  <li key={spec} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#10B981] shrink-0" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>

              <div className="flex items-center gap-2 text-[13px] pt-1">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-4 w-4 ${
                        s <= Math.round(product.rating)
                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                          : 'fill-slate-100 text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-bold text-slate-900 tabular-nums">
                  {product.rating.toFixed(1).replace('.', ',')}
                </span>
                <span className="text-slate-500 tabular-nums">
                  ({product.reviewCount} beoordelingen)
                </span>
              </div>
            </div>

            {/* Right comparison & chart */}
            <div className="md:col-span-7 flex flex-col gap-5">
              {/* Summary card */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#10B981]/30 bg-[#ECFDF5] px-4 py-3.5">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#047857]">
                    <TrendingDown className="h-4 w-4 text-[#10B981]" />
                    <span>{product.dropLabel} t.o.v. adviesprijs</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <span className="text-[28px] font-extrabold text-[#0A3761] tabular-nums leading-none">
                      {formatEuro(product.lowestPrice)}
                    </span>
                    <span className="text-[14px] text-slate-500 line-through tabular-nums">
                      {formatEuro(product.originalPrice)}
                    </span>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <div className="text-[12px] text-[#047857] font-semibold">Jouw voordeel</div>
                  <div className="text-[18px] font-extrabold text-[#047857] tabular-nums">
                    {formatEuro(product.savingsAmount)}
                  </div>
                </div>
              </div>

              {/* Ranked stores table */}
              <div>
                <h3 className="text-[15px] font-bold text-[#0A3761] mb-2.5">
                  Vergelijk {sortedOffers.length} directe aanbiedingen (totaalprijs incl. verzending)
                </h3>
                <div className="overflow-hidden rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {sortedOffers.map((offer, idx) => {
                    const total = offer.price + offer.shippingCost;
                    const isBest = idx === 0;
                    return (
                      <div
                        key={offer.storeId}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 ${
                          isBest ? 'bg-[#F0F4F8]/60' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex items-center gap-2.5">
                            <StoreLogo storeId={offer.storeId} size="sm" />
                            {isBest && (
                              <span className="rounded bg-[#047857] px-2 py-0.5 text-[10.5px] font-bold text-white whitespace-nowrap">
                                Laagste prijs
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Truck className="h-3.5 w-3.5 text-slate-400" />
                              {offer.shippingCost === 0
                                ? 'Gratis verzending'
                                : `+ ${formatEuroExact(offer.shippingCost)} verzending`}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{offer.deliveryText}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                          <div className="text-left sm:text-right">
                            <div className="text-[17px] font-extrabold text-[#0A3761] tabular-nums leading-tight">
                              {formatEuroExact(total)}
                            </div>
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              ★ {offer.rating.toFixed(1).replace('.', ',')} winkelscore
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStoreVisit(offer.storeName, product.title)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-bold transition-colors whitespace-nowrap ${
                              isBest
                                ? 'bg-[#FF6600] text-white hover:bg-[#E55B00]'
                                : 'border border-[#0A3761]/25 bg-white text-[#0A3761] hover:bg-[#0A3761] hover:text-white'
                            }`}
                          >
                            <span>Naar winkel</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Price History Chart */}
              <PriceTrendChart history={product.priceHistory} currentLowest={product.lowestPrice} />

              {/* Price Alert Form */}
              <form
                onSubmit={handleAlertSubmit}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFF4EC] text-[#FF6600]">
                    <Bell className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[13.5px] font-bold text-[#0A3761]">Prijsalert instellen</div>
                    <div className="text-[12px] text-slate-500">
                      {alertSaved
                        ? `Actief vanaf ${formatEuro(Number(targetInput))} (opgeslagen in jouw browser)`
                        : 'Ontvang een melding zodra de prijs verder daalt.'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label className="sr-only" htmlFor="alert-price">
                    Gewenste prijs in euro
                  </label>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-2.5 text-[13px] font-semibold text-slate-500">
                      €
                    </span>
                    <input
                      id="alert-price"
                      type="number"
                      min={1}
                      value={targetInput}
                      onChange={(e) => {
                        setTargetInput(e.target.value);
                        setAlertSaved(false);
                      }}
                      className="w-24 rounded-lg border border-slate-300 bg-white py-2 pl-6 pr-2 text-[13.5px] font-semibold text-slate-900 tabular-nums focus:border-[#0A3761] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className={`rounded-lg px-3.5 py-2 text-[12.5px] font-bold transition-colors whitespace-nowrap ${
                      alertSaved
                        ? 'bg-[#047857] text-white'
                        : 'bg-[#0A3761] text-white hover:bg-[#11497D]'
                    }`}
                  >
                    {alertSaved ? 'Alert actief' : 'Bewaar alert'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
