import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { Coupon } from '../types/catalog';
import { StoreLogo } from './StoreLogo';

interface CouponModalProps {
  coupon: Coupon;
  onClose: () => void;
  onCopySuccess: (code: string, storeName: string) => void;
  onVisitStore: (storeName: string) => void;
  onVote: (couponId: string, worked: boolean) => void;
}

export function CouponModal({
  coupon,
  onClose,
  onCopySuccess,
  onVisitStore,
  onVote,
}: CouponModalProps) {
  const [copied, setCopied] = useState(false);
  const [voted, setVoted] = useState<'up' | 'down' | null>(null);

  const handleCopy = async () => {
    if (!coupon.code) return;
    try {
      await navigator.clipboard.writeText(coupon.code);
    } catch {
      // Fallback copy
      const input = document.createElement('input');
      input.value = coupon.code;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    onCopySuccess(coupon.code, coupon.storeName);
    setTimeout(() => setCopied(false), 2600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#072746]/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coupon-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop relative w-full max-w-[500px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <StoreLogo storeId={coupon.storeId} size="md" />
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Sluit kortingscode venster"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-[12px] font-semibold text-[#047857]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
            <span>{coupon.verificationText}</span>
          </div>

          <h2 id="coupon-modal-title" className="mt-3 text-[21px] font-extrabold text-[#0A3761] leading-snug">
            {coupon.title}
          </h2>
          <p className="mt-1.5 text-[14px] text-slate-600 leading-relaxed">
            {coupon.description}
          </p>

          {coupon.code ? (
            <div className="mt-6">
              <div className="text-[12px] font-semibold text-slate-500 mb-2">
                Kopieer en plak deze code tijdens het afrekenen:
              </div>
              <div className="flex items-stretch gap-2 rounded-xl border-2 border-dashed border-[#FF6600] bg-[#FFF4EC] p-2">
                <div className="flex flex-1 items-center justify-center font-mono text-[20px] font-semibold tracking-[0.14em] text-[#0A3761] select-all px-2">
                  {coupon.code}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-[13px] font-bold text-white transition-colors whitespace-nowrap shrink-0 ${
                    copied ? 'bg-[#047857]' : 'bg-[#FF6600] hover:bg-[#E55B00]'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Gekopieerd!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Kopieer code</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-[#10B981]/30 bg-[#ECFDF5] p-4 text-[13.5px] font-medium text-[#047857]">
              Geen kortingscode vereist. De korting wordt automatisch verrekend op de actiepagina van{' '}
              <strong>{coupon.storeName}</strong>.
            </div>
          )}

          <button
            type="button"
            onClick={() => onVisitStore(coupon.storeName)}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0A3761] px-5 py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#11497D]"
          >
            <span>Ga naar {coupon.storeName}</span>
            <ExternalLink className="h-4 w-4" />
          </button>

          {/* Terms */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="text-[12px] font-bold text-slate-700 mb-2">Voorwaarden</div>
            <ul className="space-y-1 text-[12.5px] text-slate-500">
              {coupon.minSpend && <li>• {coupon.minSpend}</li>}
              {coupon.terms.map((term) => (
                <li key={term}>• {term}</li>
              ))}
              <li>• Geldig t/m {coupon.validUntil}</li>
            </ul>
          </div>

          {/* Feedback vote */}
          <div className="mt-5 flex items-center justify-between rounded-lg bg-[#F8FAFC] px-4 py-2.5 text-[12.5px]">
            <span className="font-medium text-slate-600">
              {voted ? 'Bedankt voor je terugkoppeling!' : 'Werkte deze actie?'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={voted !== null}
                onClick={() => {
                  setVoted('up');
                  onVote(coupon.id, true);
                }}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-semibold transition-colors ${
                  voted === 'up'
                    ? 'border-[#10B981] bg-[#ECFDF5] text-[#047857]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-[#10B981] hover:text-[#047857]'
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>Ja</span>
              </button>
              <button
                type="button"
                disabled={voted !== null}
                onClick={() => {
                  setVoted('down');
                  onVote(coupon.id, false);
                }}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-semibold transition-colors ${
                  voted === 'down'
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-rose-300 hover:text-rose-700'
                }`}
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                <span>Nee</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
