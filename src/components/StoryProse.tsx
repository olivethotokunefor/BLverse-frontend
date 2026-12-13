import type { ReactNode } from 'react';

function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  // Matches **bold**, *italic*, or ~~strike~~
  const regex = /(\*\*[^*\n]+?\*\*|\*[^*\n]+?\*|~~[^~\n]+?~~)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={`b-${key++}`} className="font-bold">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('~~') && raw.endsWith('~~')) {
      tokens.push(
        <del key={`s-${key++}`} className="line-through opacity-75">
          {raw.slice(2, -2)}
        </del>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(
        <em key={`i-${key++}`} className="italic">
          {raw.slice(1, -1)}
        </em>
      );
    } else {
      tokens.push(raw);
    }
    lastIdx = match.index + raw.length;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
}

export function splitStoryParagraphs(content: string): string[] {
  return String(content || '')
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

type StoryProseProps = {
  content: string;
  isDark?: boolean;
  dropCaps?: boolean;
  renderParagraphFooter?: (paragraphIndex: number) => ReactNode;
};

export default function StoryProse({
  content,
  isDark = false,
  dropCaps = false,
  renderParagraphFooter,
}: StoryProseProps) {
  const blocks = splitStoryParagraphs(content);
  if (blocks.length === 0) return null;

  let firstProseSeen = false;

  return (
    <div className="space-y-5">
      {blocks.map((block, idx) => {
        if (/^(---|[*]{3}|___)$/.test(block)) {
          return (
            <div key={idx} className="py-2 flex items-center justify-center gap-3">
              <span className={`h-px w-12 ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
              <span className={`text-xs tracking-[0.4em] ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                ***
              </span>
              <span className={`h-px w-12 ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`} />
            </div>
          );
        }

        if (block.startsWith('## ')) {
          return (
            <div key={idx} className="group space-y-1">
              <h3 className="text-xl font-bold pt-2">{renderInline(block.slice(3))}</h3>
              {renderParagraphFooter?.(idx)}
            </div>
          );
        }

        if (block.startsWith('> ')) {
          const quoteText = block
            .split('\n')
            .map((line) => line.replace(/^>\s?/, ''))
            .join('\n');
          return (
            <div key={idx} className="group space-y-1">
              <blockquote
                className={`border-l-2 border-rose pl-4 italic whitespace-pre-line ${
                  isDark ? 'text-gray-300' : 'text-gray-700'
                }`}
              >
                {renderInline(quoteText)}
              </blockquote>
              {renderParagraphFooter?.(idx)}
            </div>
          );
        }

        const applyDropCap = dropCaps && !firstProseSeen;
        firstProseSeen = true;

        return (
          <div key={idx} className="group space-y-1.5">
            <p
              className={`whitespace-pre-line ${
                applyDropCap
                  ? 'first-letter:text-5xl first-letter:font-bold first-letter:mr-2 first-letter:float-left first-letter:leading-[0.85]'
                  : ''
              }`}
            >
              {renderInline(block)}
            </p>
            {renderParagraphFooter?.(idx)}
          </div>
        );
      })}
    </div>
  );
}

