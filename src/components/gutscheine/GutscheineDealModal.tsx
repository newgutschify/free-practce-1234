import { useState } from 'react';
import { Check, Copy, ExternalLink, ShieldCheck, ThumbsDown, ThumbsUp, X } from 'lucide-react';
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
      setTimeout(() => setCopied(false), 2500);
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
      aria-labelledby="gutschein-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] rounded-2xl bg-white shadow-2xl border border-[#E2E8F0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0A3761] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="rounded bg-[#FF6600] px-2.5 py-0.5 text-[11.5px] font-extrabold shrink-0">
              {deal.discount_badge}
            </span>
            <span className="font-bold truncate">{deal.brand_name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
            aria-label="Schließen"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <h2 id="gutschein-modal-title" className="text-[20px] font-extrabold text-[#0A3761] leading-snug">
            {deal.title}
          </h2>
          <p className="mt-2 text-[14px] text-slate-600">{deal.description}</p>

          {deal.deal_type === 'code' && deal.code ? (
            <div className="mt-5 rounded-xl border-2 border-dashed border-[#0A3761]/30 bg-[#F8FAFC] p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <span className="font-mono text-[20px] font-bold tracking-wider text-[#0A3761] text-center sm:text-left select-all">
                {deal.code}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0A3761] px-4 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#11497D] shrink-0"
              >
                {copied ? <Check className="h-4 w-4 text-[#10B981]" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Kopiert!' : 'Code kopieren'}</span>
              </button>
            </div>
          ) : (
            <div className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-[13.5px] font-semibold text-[#047857]">
              Kein Code erforderlich – der Rabatt wird direkt im Shop aktiviert.
            </div>
          )}

          <a
            href={`/gutscheine/go/${deal.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6600] px-5 py-3 text-[14.5px] font-bold text-white hover:bg-[#E55B00] transition-colors"
          >
            <span>Weiter zu {deal.brand_name}</span>
            <ExternalLink className="h-4 w-4" />
          </a>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-[12.5px] text-slate-500">
            <span className="inline-flex items-center gap-1.5 text-[#047857] font-semibold">
              <ShieldCheck className="h-4 w-4" />
              {deal.verified_at ? 'Geprüft & aktiv' : 'Redaktioneller Tipp'}
            </span>
            <span className="tabular-nums">{deal.click_count.toLocaleString('de-DE')}× genutzt</span>
          </div>

          {deal.terms.length > 0 && (
            <ul className="mt-3 space-y-1 text-[12.5px] text-slate-500 list-disc list-inside">
              {deal.terms.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-slate-600">Hat dieser Gutschein funktioniert?</span>
            {voted === null ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleVote(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-semibold text-[#047857] hover:bg-emerald-50"
                >
                  <ThumbsUp className="h-3.5 w-3.5" /> Ja
                </button>
                <button
                  type="button"
                  onClick={() => handleVote(false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <ThumbsDown className="h-3.5 w-3.5" /> Nein
                </button>
              </div>
            ) : (
              <span className="text-[12.5px] font-semibold text-[#047857]">Danke für dein Feedback!</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
