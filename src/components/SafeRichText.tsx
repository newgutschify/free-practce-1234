import React from 'react';

interface SafeRichTextProps {
  content: string;
  className?: string;
}

/**
 * Safely renders Markdown-like content (headings, bullet lists, paragraphs)
 * using React elements only — zero dangerouslySetInnerHTML or raw HTML injection.
 */
export function SafeRichText({ content, className = '' }: SafeRichTextProps) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyBase: number) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keyBase}`} className="my-4 space-y-2 pl-5 list-disc text-slate-700 leading-relaxed">
          {listItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>,
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(index);
      return;
    }
    if (line.startsWith('### ')) {
      flushList(index);
      blocks.push(
        <h3 key={`h3-${index}`} className="mt-6 mb-2 text-[19px] font-bold text-[#0A3761]">
          {line.slice(4)}
        </h3>,
      );
      return;
    }
    if (line.startsWith('## ')) {
      flushList(index);
      blocks.push(
        <h2 key={`h2-${index}`} className="mt-7 mb-3 text-[23px] font-extrabold text-[#0A3761] tracking-tight">
          {line.slice(3)}
        </h2>,
      );
      return;
    }
    if (line.startsWith('# ')) {
      flushList(index);
      blocks.push(
        <h1 key={`h1-${index}`} className="mt-2 mb-4 text-[28px] font-extrabold text-[#0A3761] tracking-tight">
          {line.slice(2)}
        </h1>,
      );
      return;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
      return;
    }
    flushList(index);
    blocks.push(
      <p key={`p-${index}`} className="my-3 text-[15.5px] leading-[1.7] text-slate-700">
        {line}
      </p>,
    );
  });

  flushList(lines.length);

  return <div className={className}>{blocks}</div>;
}
