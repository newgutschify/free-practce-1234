import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

export interface FaqItem {
  question: string;
  answer: string;
}

interface FaqAccordionProps {
  title?: string;
  subtitle?: string;
  items: FaqItem[];
  schemaId?: string;
}

export function FaqAccordion({
  title = 'Veelgestelde vragen',
  subtitle = 'Duidelijke antwoorden over kortingscodes, voorwaarden en besparen bij Dealyx.',
  items,
  schemaId = 'dealyx-faq-jsonld',
}: FaqAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  useEffect(() => {
    if (!items.length) return;
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: items.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    };
    const existing = document.getElementById(schemaId);
    if (existing) existing.remove();
    const script = document.createElement('script');
    script.id = schemaId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [items, schemaId]);

  if (!items.length) return null;

  return (
    <section aria-labelledby={`${schemaId}-heading`}>
      <div className="mb-5">
        <h2
          id={`${schemaId}-heading`}
          className="text-[22px] sm:text-[26px] font-extrabold text-[#0A3761] tracking-tight"
        >
          {title}
        </h2>
        <p className="mt-1 text-[14.5px] text-slate-600">{subtitle}</p>
      </div>

      <div className="divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.question}>
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                aria-expanded={isOpen}
                className="flex w-full min-h-[56px] items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left hover:bg-[#F8FAFC] transition-colors"
              >
                <span className="text-[15px] sm:text-[15.5px] font-bold text-[#0A3761] leading-snug">
                  {item.question}
                </span>
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isOpen ? 'bg-[#0A3761] text-white' : 'bg-[#F1F5F9] text-[#0A3761]'
                  }`}
                  aria-hidden="true"
                >
                  {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </span>
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-5 pt-0.5 text-[14.5px] leading-relaxed text-slate-600 max-w-[75ch]">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
