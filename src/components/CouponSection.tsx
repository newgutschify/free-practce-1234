import { ArrowRight, CheckCircle2, Scissors, ShieldCheck, Tag } from 'lucide-react';
import { Coupon, StoreId } from '../types/catalog';
import { StoreLogo } from './StoreLogo';

interface CouponSectionProps {
  coupons: Coupon[];
  activeStoreFilter: StoreId | null;
  onClearStoreFilter: () => void;
  onRevealCoupon: (coupon: Coupon) => void;
}

export function CouponSection({
  coupons,
  activeStoreFilter,
  onClearStoreFilter,
  onRevealCoupon,
}: CouponSectionProps) {
  return (
    <section
      id="kortingscodes"
      className="mx-auto max-w-[1360px] px-4 sm:px-6 py-12 scroll-mt-24"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="inline-flex items-center gap-2.5 text-[24px] font-bold tracking-tight text-[#0A3761]">
              <Tag className="h-6 w-6 text-[#FF6600]" strokeWidth={2.2} />
              <span>Populaire Kortingscodes &amp; Acties</span>
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-[#10B981]/25 px-3 py-1 text-[12px] font-semibold text-[#047857] whitespace-nowrap">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Geverifieerd &amp; Werkend</span>
            </span>
          </div>
          <p className="mt-1.5 text-[14px] text-slate-600">
            Dagelijks handmatig getest door onze redactie voor directe korting aan de kassa.
          </p>
        </div>

        {activeStoreFilter && (
          <button
            type="button"
            onClick={onClearStoreFilter}
            className="text-[13px] font-semibold text-[#FF6600] hover:underline self-start sm:self-auto whitespace-nowrap"
          >
            Alle winkels tonen
          </button>
        )}
      </div>

      {coupons.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-[15px] font-semibold text-slate-700">
            Geen actieve kortingscodes gevonden voor deze selectie.
          </p>
          <button
            type="button"
            onClick={onClearStoreFilter}
            className="mt-3 rounded-lg bg-[#0A3761] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#11497D]"
          >
            Toon alle kortingscodes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {coupons.map((coupon) => {
            const isCode = coupon.actionType === 'code';
            return (
              <article
                key={coupon.id}
                className="group relative flex h-full flex-col rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(10,55,97,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0A3761]/25 hover:shadow-[0_12px_28px_-8px_rgba(10,55,97,0.1)]"
              >
                {/* Upper section */}
                <div className="flex flex-1 flex-col p-5 pb-4">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
                    <StoreLogo storeId={coupon.storeId} size="md" />
                    <span className="text-[11px] font-extrabold tracking-wide text-[#C2410C] bg-[#FFF4EC] px-2.5 py-1 rounded-md tabular-nums whitespace-nowrap">
                      {coupon.discountBadge}
                    </span>
                  </div>

                  <h3 className="mt-4 text-[16px] font-bold leading-[1.35] text-[#0F172A]">
                    {coupon.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-[1.5] text-slate-600">
                    {coupon.description}
                  </p>

                  <div className="mt-auto pt-4 flex flex-col gap-1.5">
                    <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#047857]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                      <span>{coupon.verificationText}</span>
                    </div>
                    <div className="text-[12px] text-slate-500 tabular-nums">
                      {coupon.usedCount.toLocaleString('nl-NL')}× gebruikt · {coupon.successRate}% werkend
                    </div>
                  </div>
                </div>

                {/* Dashed voucher cut-out divider */}
                <div className="relative flex items-center">
                  <span
                    className="h-3.5 w-2 rounded-r-full border-y border-r border-[#E2E8F0] bg-[#F8FAFC] -ml-px"
                    aria-hidden="true"
                  />
                  <div className="flex-1 border-t-2 border-dashed border-slate-200 mx-1 relative">
                    <Scissors
                      className="h-3 w-3 text-slate-300 absolute right-1 -top-[7px] bg-white"
                      aria-hidden="true"
                    />
                  </div>
                  <span
                    className="h-3.5 w-2 rounded-l-full border-y border-l border-[#E2E8F0] bg-[#F8FAFC] -mr-px"
                    aria-hidden="true"
                  />
                </div>

                {/* Voucher button area with dashed inner reveal frame */}
                <div className="p-4 pt-3.5">
                  {isCode && coupon.code ? (
                    <button
                      type="button"
                      onClick={() => onRevealCoupon(coupon)}
                      className="group/btn relative flex w-full items-stretch overflow-hidden rounded-lg border-2 border-dashed border-[#FF6600]/60 bg-[#FFF4EC] transition-all hover:border-[#FF6600]"
                    >
                      <span className="flex flex-1 items-center justify-center gap-2 rounded-l-md bg-[#FF6600] px-4 py-2.5 text-[13px] font-bold text-white transition-colors group-hover/btn:bg-[#E55B00] whitespace-nowrap">
                        <span>Pak Kortingscode</span>
                      </span>
                      <span className="flex items-center px-3 py-2.5 font-mono text-[12px] font-semibold tracking-wider text-[#0A3761] select-none">
                        ••{coupon.code.slice(-3)}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRevealCoupon(coupon)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF6600] px-4 py-2.5 text-[13.5px] font-bold text-white shadow-sm transition-colors hover:bg-[#E55B00] whitespace-nowrap"
                    >
                      <span>Bekijk Deal</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
