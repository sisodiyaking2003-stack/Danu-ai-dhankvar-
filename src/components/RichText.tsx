import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface RichTextProps {
  text: string;
}

function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[#141724] dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="rounded bg-[#eef0f6] px-1.5 py-0.5 font-mono text-[0.86em] text-[#4338ca] dark:bg-[#1e263d] dark:text-[#c4baff]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
    idx++;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

const CodeBlock: React.FC<{ code: string; lang: string }> = ({ code, lang }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-[#e2e5f0] bg-[#f4f5fa] dark:border-[#252e48] dark:bg-[#0d111d]">
      <div className="flex items-center justify-between border-b border-[#e2e5f0] px-3 py-1.5 text-xs text-[#58607a] dark:border-[#252e48] dark:text-[#9aa3bd]">
        <span className="font-mono">{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 hover:bg-black/5 dark:hover:bg-white/10"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'कॉपी हुआ' : 'कॉपी'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed text-[#1a1f36] dark:text-[#e4e8f7]">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const RichText: React.FC<RichTextProps> = ({ text }) => {
  const segments = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-[15px] leading-[1.68] break-words">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const lang = firstNewline >= 0 ? inner.slice(0, firstNewline).trim() : '';
          const code = firstNewline >= 0 ? inner.slice(firstNewline + 1) : inner;
          return <CodeBlock key={`code-${segIdx}`} code={code.trimEnd()} lang={lang} />;
        }

        const lines = segment.split('\n');
        const nodes: React.ReactNode[] = [];
        let listItems: string[] = [];

        const flushList = (key: string) => {
          if (listItems.length > 0) {
            nodes.push(
              <ul key={key} className="my-1.5 list-disc space-y-1 pl-5">
                {listItems.map((item, i) => (
                  <li key={`${key}-${i}`}>{renderInline(item, `${key}-${i}`)}</li>
                ))}
              </ul>
            );
            listItems = [];
          }
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trimEnd();
          const trimmed = line.trim();
          if (!trimmed) {
            flushList(`ul-${segIdx}-${lineIdx}`);
            return;
          }
          if (/^[-*•]\s+/.test(trimmed)) {
            listItems.push(trimmed.replace(/^[-*•]\s+/, ''));
            return;
          }
          if (/^###?\s+/.test(trimmed)) {
            flushList(`ul-${segIdx}-${lineIdx}`);
            nodes.push(
              <h4
                key={`h-${segIdx}-${lineIdx}`}
                className="pt-1 font-display text-[15px] font-semibold text-[#141724] dark:text-white"
              >
                {renderInline(trimmed.replace(/^###?\s+/, ''), `h-${segIdx}-${lineIdx}`)}
              </h4>
            );
            return;
          }
          flushList(`ul-${segIdx}-${lineIdx}`);
          nodes.push(
            <p key={`p-${segIdx}-${lineIdx}`}>
              {renderInline(trimmed, `p-${segIdx}-${lineIdx}`)}
            </p>
          );
        });

        flushList(`ul-${segIdx}-end`);
        return <React.Fragment key={`seg-${segIdx}`}>{nodes}</React.Fragment>;
      })}
    </div>
  );
};
