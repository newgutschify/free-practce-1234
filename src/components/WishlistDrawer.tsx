import { ArrowRight, Heart, Trash2, X } from 'lucide-react';
import { formatEuro } from '../data/catalog';
import { Product } from '../types/catalog';

interface WishlistDrawerProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onCompare: (product: Product) => void;
  onClearAll: () => void;
}

export function WishlistDrawer({
  isOpen,
  products,
  onClose,
  onRemove,
  onCompare,
  onClearAll,
}: WishlistDrawerProps) {
  if (!isOpen) return null;

  const totalLowest = products.reduce((sum, p) => sum + p.lowestPrice, 0);
  const totalSavings = products.reduce((sum, p) => sum + p.savingsAmount, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#072746]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Mijn opgeslagen lijst"
      onClick={onClose}
    >
      <div
        className="animate-drawer-slide flex h-full w-full max-w-[420px] flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 bg-[#0A3761] text-white">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 fill-[#FF6600] text-[#FF6600]" />
            <h2 className="text-[17px] font-bold">Mijn lijst ({products.length})</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
            aria-label="Sluit mijn lijst"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {products.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F0F4F8] text-[#0A3761]">
                <Heart className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-[16px] font-bold text-[#0A3761]">
                Je vergelijkingslijst is nog leeg
              </h3>
              <p className="mt-1.5 max-w-[260px] text-[13.5px] text-slate-500 leading-relaxed">
                Klik op het hartje bij een product om prijzen en kortingen eenvoudig te bewaren.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 rounded-lg bg-[#FF6600] px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#E55B00]"
              >
                Ontdek prijsdalingen
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="flex gap-3.5 rounded-xl border border-slate-200 bg-white p-3 transition-colors hover:border-[#0A3761]/25"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onCompare(product);
                    }}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-white p-1.5"
                  >
                    <img
                      src={product.image}
                      alt={product.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  </button>
                  <div className="flex flex-1 flex-col min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onCompare(product);
                        }}
                        className="text-left text-[13.5px] font-bold text-[#0F172A] hover:text-[#0A3761] line-clamp-2 leading-snug"
                      >
                        {product.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(product.id)}
                        className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                        aria-label={`Verwijder ${product.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-auto pt-2 flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[16px] font-extrabold text-[#0A3761] tabular-nums">
                          {formatEuro(product.lowestPrice)}
                        </span>
                        <span className="ml-1.5 text-[11.5px] text-slate-400 line-through tabular-nums">
                          {formatEuro(product.originalPrice)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onCompare(product);
                        }}
                        className="inline-flex items-center gap-1 text-[12px] font-bold text-[#FF6600] hover:underline whitespace-nowrap"
                      >
                        <span>Vergelijk</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {products.length > 0 && (
          <div className="border-t border-slate-200 bg-[#F8FAFC] p-5">
            <div className="flex items-center justify-between text-[13.5px] text-slate-600">
              <span>Laagste totaalprijs</span>
              <span className="font-bold text-[#0A3761] tabular-nums">{formatEuro(totalLowest)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[14px]">
              <span className="font-semibold text-[#047857]">Totale besparing</span>
              <span className="font-extrabold text-[#047857] tabular-nums">
                {formatEuro(totalSavings)}
              </span>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                Lijst legen
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCompare(products[0]);
                }}
                className="flex-1 rounded-lg bg-[#FF6600] px-4 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#E55B00]"
              >
                Vergelijk eerste deal
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
