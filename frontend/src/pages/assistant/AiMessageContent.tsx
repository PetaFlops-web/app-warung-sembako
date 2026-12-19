import type { ReactNode } from 'react';

interface AiMessageContentProps {
  content: string;
  isUser?: boolean;
}

// Memformat teks inline (**tebal**, *miring*, `kode`) menjadi elemen React yang aman tanpa dangerouslySetInnerHTML.
function renderInlineTokens(text: string, isUser: boolean): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = pattern.exec(text);
  let keyIndex = 0;

  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    keyIndex += 1;

    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong
          key={`b-${keyIndex}`}
          className={`font-semibold ${isUser ? 'text-surface' : 'text-text-primary'}`}
        >
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={`i-${keyIndex}`} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={`c-${keyIndex}`}
          className={`rounded-small px-1.5 py-0.5 text-caption ${
            isUser
              ? 'bg-surface/20 text-surface'
              : 'border border-border bg-surface text-text-primary'
          }`}
        >
          {token.slice(1, -1)}
        </code>,
      );
    }

    lastIndex = pattern.lastIndex;
    match = pattern.exec(text);
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

// Merender balasan teks Markdown sederhana (heading, list, paragraf, bold/italic) menjadi UI rapi.
export function AiMessageContent({ content, isUser = false }: AiMessageContentProps) {
  if (isUser) {
    return <p className="whitespace-pre-wrap text-body leading-relaxed">{content}</p>;
  }

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const rawLine = lines[i] ?? '';
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch && headingMatch[1]) {
      blockKey += 1;
      blocks.push(
        <h3
          key={`h-${blockKey}`}
          className="pt-1 text-label font-semibold text-text-primary first:pt-0"
        >
          {renderInlineTokens(headingMatch[1], false)}
        </h3>,
      );
      i += 1;
      continue;
    }

    // Unordered list (- item atau * item, mendukung sub-poin menjorok)
    if (/^[-*]\s+/.test(trimmed)) {
      const listItems: Array<{ text: string; nested: boolean }> = [];
      while (i < lines.length) {
        const line = lines[i] ?? '';
        const current = line.trim();
        const itemMatch = current.match(/^[-*]\s+(.+)$/);
        if (!itemMatch || !itemMatch[1]) {
          break;
        }
        const indent = line.search(/\S/);
        listItems.push({ text: itemMatch[1], nested: indent >= 2 });
        i += 1;
      }

      blockKey += 1;
      blocks.push(
        <ul
          key={`ul-${blockKey}`}
          className="list-disc space-y-1.5 pl-5 text-body leading-relaxed text-text-primary"
        >
          {listItems.map((entry, idx) => (
            <li
              key={`li-${blockKey}-${idx}`}
              className={entry.nested ? 'ml-4 list-[circle]' : undefined}
            >
              {renderInlineTokens(entry.text, false)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list (1. item)
    if (/^\d+\.\s+/.test(trimmed)) {
      const listItems: string[] = [];
      while (i < lines.length) {
        const current = (lines[i] ?? '').trim();
        const itemMatch = current.match(/^\d+\.\s+(.+)$/);
        if (!itemMatch || !itemMatch[1]) {
          break;
        }
        listItems.push(itemMatch[1]);
        i += 1;
      }

      blockKey += 1;
      blocks.push(
        <ol
          key={`ol-${blockKey}`}
          className="list-decimal space-y-1.5 pl-5 text-body leading-relaxed text-text-primary"
        >
          {listItems.map((itemText, idx) => (
            <li key={`oli-${blockKey}-${idx}`}>{renderInlineTokens(itemText, false)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraf biasa (gabungkan baris berdekatan sampai baris kosong atau blok baru)
    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const current = (lines[i] ?? '').trim();
      if (
        !current ||
        /^#{1,4}\s+/.test(current) ||
        /^[-*]\s+/.test(current) ||
        /^\d+\.\s+/.test(current)
      ) {
        break;
      }
      paragraphLines.push(current);
      i += 1;
    }

    blockKey += 1;
    blocks.push(
      <p key={`p-${blockKey}`} className="text-body leading-relaxed text-text-primary">
        {renderInlineTokens(paragraphLines.join(' '), false)}
      </p>,
    );
  }

  return <div className="space-y-2">{blocks}</div>;
}
