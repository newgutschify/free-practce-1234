import { Calendar, Check, ExternalLink, Sparkles } from 'lucide-react';
import { formatDutchExpiry } from './brandStyles';
import { ShopLogoMark } from './ShopLogoMark';
import type { GutscheinDeal } from './types';

interface DealTicketRowProps {
  deal: GutscheinDeal;
  onSelect: (deal: GutscheinDeal) => void;
  onBrandClick: (slug: string) => void;
}

export function DealTicketRow({ deal, onSelect, onBrandClick }: DealTicketRowProps) {
  const isCode = deal.deal_type === 'code' && Boolean(deal.code);
  const codeTail = deal.code ? deal.code.slice(-3) : 'NL';

  return (
    <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#FF6600]/60 hover:shadow-xl">
      {/* Top accent strip */}
      <div
        className={`h-1.5 w-full shrink-0 ${
          isCode
            ? 'bg-gradient-to-r from-[#FF6600] via-[#FF8533] to-amber-400'
            : 'bg-gradient-to-r from-[#0A3761] via-[#11497D] to-[#10B981]'
        }`}
        aria-hidden="true"
      />

      {/* Ticket Header: Shop logo + standout discount badge */}
      <div className="flex items-center justify-between gap-2.5 px-5 pt-4 pb-4">
        <button
          type="button"
          onClick={() => onBrandClick(deal.brand_slug)}
          className="shrink-0 rounded-lg focus-visible:outline-[#FF6600] transition-transform duration-150 hover:scale-[1.03]"
          aria-label={`Alle ${deal.brand_name} kortingscodes bekijken`}
        >
          <ShopLogoMark
            name={deal.brand_name}
            slug={deal.brand_slug}
            logoUrl={deal.brand_logo_url}
            size="sm"
          />
        </button>

        <div
          className={`flex flex-col items-end justify-center rounded-xl border px-3 py-1.5 shrink-0 ${
            isCode
              ? 'bg-[#FFF4EC] border-[#FF6600]/25'
              : 'bg-[#F0F4F8] border-[#0A3761]/15'
          }`}
        >
          <span
            className={`text-[18px] font-extrabold leading-none tabular-nums ${
              isCode ? 'text-[#C2410C]' : 'text-[#0A3761]'
            }`}
          >
            {deal.discount_badge}
          </span>
          <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            {isCode ? 'Korting' : 'Actie'}
          </span>
        </div>
      </div>

      {/* Classic coupon perforation line with cutout notches */}
      <div className="relative flex items-center px-5" aria-hidden="true">
        <span className="absolute -left-2.5 h-5 w-5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC]" />
        <div className="w-full border-t border-dashed border-[#CBD5E1]" />
        <span className="absolute -right-2.5 h-5 w-5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC]" />
      </div>

      {/* Card Body */}
      <div className="flex-1 px-5 pt-4 pb-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-slate-500">
          <span className="font-bold text-[#0A3761]">{isCode ? 'Code' : 'Deal'}</span>
          {deal.verified_at && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-bold text-[#047857]">
                <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
                Geverifieerd
              </span>
            </>
          )}
          {deal.is_exclusive && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-bold text-[#C2410C]">
                <Sparkles className="h-3 w-3" />
                Exclusief
              </span>
            </>
          )}
        </div>

        <h3 className="mt-2.5 text-[15.5px] font-extrabold text-[#0A3761] leading-snug line-clamp-2 min-h-[43px] group-hover:text-[#FF6600] transition-colors">
          {deal.title}
        </h3>
        <p className="mt-1.5 text-[13px] text-slate-600 line-clamp-2 leading-relaxed">
          {deal.description}
        </p>
      </div>

      {/* Card Footer: Tactile CTA + clean metadata */}
      <div className="px-5 pt-3 pb-4 space-y-2.5">
        {isCode ? (
          <button
            type="button"
            onClick={() => onSelect(deal)}
            className="flex h-[44px] w-full items-stretch overflow-hidden rounded-xl border border-dashed border-[#0A3761]/35 bg-white transition-all hover:border-[#FF6600] focus-visible:outline-[#FF6600]"
          >
            <span className="flex flex-1 items-center justify-center bg-[#FF6600] px-3 text-[13px] font-extrabold text-white group-hover:bg-[#E55B00] transition-colors whitespace-nowrap rounded-l-[11px]">
              Toon code
            </span>
            <span className="flex w-[54px] shrink-0 items-center justify-center bg-[#F8FAFC] px-1.5 font-mono text-[12px] font-bold text-[#0A3761] tracking-wider">
              {codeTail}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelect(deal)}
            className="flex h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A3761] px-4 text-[13px] font-extrabold text-white hover:bg-[#11497D] transition-colors whitespace-nowrap focus-visible:outline-[#FF6600]"
          >
            <span>Bekijk deal</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        )}

        <div className="flex items-center justify-between gap-2 text-[11.5px] text-slate-500 pt-0.5">
          <span className="inline-flex items-center gap-1 truncate">
            <Calendar className="h-3 w-3 shrink-0 text-slate-400" />
            <span className="truncate">{formatDutchExpiry(deal.expires_at)}</span>
          </span>
          {deal.min_spend_eur !== null ? (
            <span className="font-semibold text-slate-600 tabular-nums shrink-0">
              Vanaf €{deal.min_spend_eur},-
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onBrandClick(deal.brand_slug)}
              className="font-semibold text-[#0A3761] hover:text-[#FF6600] truncate shrink-0 max-w-[110px]"
            >
              {deal.brand_name}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
