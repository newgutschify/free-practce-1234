import { useState } from 'react';
import { Check, Copy, ExternalLink, ShieldCheck, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { formatDutchExpiry } from './brandStyles';
import type { GutscheinDeal } from './types';

interface GutscheineDealModalProps {
  deal: GutscheinDeal;
  onClose: () => void;
  onVote: (dealId: string, worked: boolean) => void;
}

export function GutscheineDealModal({ deal, onClose, onVote }: GutscheineDealModalProps) {
  const [copied, setCopied] = useState(false);
  const [voted, setVoted] = useState<boolean | null>(null);

  const handleCopy = async () => {
    if (!deal.code) return;
    try {
      await navigator.clipboard.writeText(deal.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleVote = (worked: boolean) => {
    setVoted(worked);
    onVote(deal.id, worked);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dealyx-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] rounded-2xl bg-white shadow-2xl border border-[#E2E8F0] overflow-hidden animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0A3761] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="rounded-md bg-[#FF6600] px-2.5 py-0.5 text-[12px] font-extrabold tabular-nums shrink-0">
              {deal.discount_badge}
            </span>
            <span className="font-bold truncate">{deal.brand_name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
            aria-label="Sluiten"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-slate-500">
            <span className="font-bold text-[#0A3761]">
              {deal.deal_type === 'code' ? 'Kortingscode' : 'Directe deal'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatDutchExpiry(deal.expires_at)}</span>
          </div>

          <h2 id="dealyx-modal-title" className="mt-1.5 text-[20px] font-extrabold text-[#0A3761] leading-snug">
            {deal.title}
          </h2>
          <p className="mt-2 text-[14px] text-slate-600 leading-relaxed">{deal.description}</p>

          {deal.deal_type === 'code' && deal.code ? (
            <div className="mt-5 rounded-xl border-2 border-dashed border-[#0A3761]/30 bg-[#F8FAFC] p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <span className="font-mono text-[20px] font-bold tracking-wider text-[#0A3761] text-center sm:text-left select-all">
                {deal.code}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A3761] px-4 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#11497D] shrink-0 transition-colors"
              >
                {copied ? <Check className="h-4 w-4 text-[#10B981]" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Gekopieerd!' : 'Kopieer code'}</span>
              </button>
            </div>
          ) : (
            <div className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-[13.5px] font-semibold text-[#047857]">
              Geen code nodig — de korting wordt direct verrekend in de webshop.
            </div>
          )}

          <a
            href={`/kortingscode/go/${deal.id}`}
            target="_blank"
            rel="noopener sponsored nofollow"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6600] px-5 py-3 text-[14.5px] font-bold text-white hover:bg-[#E55B00] transition-colors"
          >
            <span>Ga naar {deal.brand_name}</span>
            <ExternalLink className="h-4 w-4" />
          </a>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-[12.5px] text-slate-500">
            <span className="inline-flex items-center gap-1.5 text-[#047857] font-semibold">
              <ShieldCheck className="h-4 w-4" />
              {deal.verified_at ? 'Geverifieerd & actief' : 'Redactietip'}
            </span>
            <span className="tabular-nums">
              {deal.click_count.toLocaleString('nl-NL')}× gebruikt
            </span>
          </div>

          {deal.terms.length > 0 && (
            <ul className="mt-3 space-y-1 text-[12.5px] text-slate-500 list-disc list-inside">
              {deal.terms.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-slate-600">
              Werkte deze kortingscode?
            </span>
            {voted === null ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleVote(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[12px] font-semibold text-[#047857] hover:bg-emerald-50"
                >
                  <ThumbsUp className="h-3.5 w-3.5" /> Ja
                </button>
                <button
                  type="button"
                  onClick={() => handleVote(false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-[12px] font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <ThumbsDown className="h-3.5 w-3.5" /> Nee
                </button>
              </div>
            ) : (
              <span className="text-[12.5px] font-semibold text-[#047857]">
                Bedankt voor je stem!
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
