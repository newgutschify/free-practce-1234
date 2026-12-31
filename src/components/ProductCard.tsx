import { useState } from 'react';
import { ArrowRight, Check, Heart, Package, Star, TrendingDown } from 'lucide-react';
import { formatEuro } from '../data/catalog';
import { Product } from '../types/catalog';
import { ProductBrandLogo } from './ProductBrandLogo';

interface ProductCardProps {
  product: Product;
  isSaved: boolean;
  onToggleSave: (productId: string) => void;
  onCompare: (product: Product) => void;
}

export function ProductCard({
  product,
  isSaved,
  onToggleSave,
  onCompare,
}: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const filledStars = Math.round(product.rating);

  return (
    <article className="group flex h-full flex-col rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(10,55,97,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0A3761]/25 hover:shadow-[0_12px_28px_-8px_rgba(10,55,97,0.12)]">
      {/* Card Top Area: Discount badge + Wishlist button */}
      <div className="flex items-start justify-between gap-2 px-4 pt-4">
        <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF5] px-2.5 py-1 text-[11.5px] font-bold text-[#047857] tabular-nums whitespace-nowrap">
          <TrendingDown className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
          <span>{product.dropLabel}</span>
        </span>
        <button
          type="button"
          onClick={() => onToggleSave(product.id)}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
            isSaved
              ? 'border-rose-200 bg-rose-50 text-rose-600'
              : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-rose-500'
          }`}
          aria-label={isSaved ? `${product.title} verwijderen uit Mijn lijst` : `${product.title} opslaan in Mijn lijst`}
          aria-pressed={isSaved}
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
      </div>

      {/* Product Image */}
      <button
        type="button"
        onClick={() => onCompare(product)}
        className="relative mx-4 mt-2 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-white p-2 focus-visible:outline-[#FF6600]"
        aria-label={`Bekijk prijsvergelijking voor ${product.title}`}
      >
        {!imgFailed ? (
          <img
            src={product.image}
            alt={product.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center rounded-lg bg-slate-50 text-slate-400">
            <Package className="h-10 w-10" />
            <span className="mt-2 text-xs font-medium">{product.brand}</span>
          </div>
        )}
      </button>

      {/* Product Info */}
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
        <div className="text-[11px] font-bold tracking-[0.08em] text-slate-400 uppercase">
          {product.brand}
        </div>

        <h3 className="mt-1 min-h-[44px] text-[15.5px] font-bold leading-[1.35] text-[#0F172A] group-hover:text-[#0A3761] transition-colors">
          <button
            type="button"
            onClick={() => onCompare(product)}
            className="text-left line-clamp-2 hover:underline underline-offset-2 decoration-[#0A3761]/30"
          >
            {product.title}
          </button>
        </h3>

        {/* Rating */}
        <div className="mt-2 flex items-center gap-1.5">
          <div className="flex items-center gap-0.5" aria-label={`Beoordeling ${product.rating} van 5 sterren`}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-3.5 w-3.5 ${
                  star <= filledStars
                    ? 'fill-[#F59E0B] text-[#F59E0B]'
                    : 'fill-slate-100 text-slate-300'
                }`}
              />
            ))}
          </div>
          <span className="text-[12.5px] font-semibold text-slate-800 tabular-nums">
            {product.rating.toFixed(1).replace('.', ',')}
          </span>
          <span className="text-[12px] text-slate-500 tabular-nums">
            ({product.reviewCount} reviews)
          </span>
        </div>

        {/* Hairline separator */}
        <div className="mt-auto pt-4">
          <div className="border-t border-slate-100 pt-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12px] font-medium text-slate-500">Laagste prijs:</span>
              <span className="text-[12.5px] text-slate-400 line-through tabular-nums">
                {formatEuro(product.originalPrice)}
              </span>
            </div>

            <div className="mt-0.5 flex items-center justify-between gap-2">
              <span className="text-[22px] font-extrabold tracking-tight text-[#FF6600] tabular-nums leading-none">
                {formatEuro(product.lowestPrice)}
              </span>
              <ProductBrandLogo brand={product.brand} size="xs" />
            </div>
            {product.savingsAmount > 0 && (
              <div className="mt-1.5">
                <span className="inline-flex items-center gap-1 rounded bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-bold text-[#047857] tabular-nums whitespace-nowrap">
                  <Check className="h-3 w-3 text-[#10B981]" strokeWidth={2.75} />
                  <span>Nu {formatEuro(product.savingsAmount)} goedkoper</span>
                </span>
              </div>
            )}

            <p className="mt-2.5 min-h-[34px] text-[12px] leading-[1.4] text-slate-500">
              {product.featuredStoresText}
            </p>

            <button
              type="button"
              onClick={() => onCompare(product)}
              className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF6600] px-4 py-2.5 text-[13.5px] font-bold text-white shadow-sm transition-all duration-150 hover:bg-[#E55B00] active:scale-[0.99] whitespace-nowrap"
            >
              <span>Vergelijk prijzen</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
