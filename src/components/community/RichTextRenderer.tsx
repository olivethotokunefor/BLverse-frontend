import React, { useState } from 'react';
import { Eye } from 'lucide-react';

type Props = {
  text: string;
  onMentionClick: (username: string) => void;
  onTagClick: (tag: string) => void;
};

function InlineSpoiler({
  content,
  onMentionClick,
  onTagClick,
}: {
  content: string;
  onMentionClick: (username: string) => void;
  onTagClick: (tag: string) => void;
}) {
  const [revealed, setRevealed] = useState(false);

  if (revealed) {
    return (
      <span
        role="button"
        tabIndex={0}
        onClick={() => setRevealed(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setRevealed(false);
          }
        }}
        title="Click to hide spoiler"
        className="inline px-1.5 py-0.5 rounded bg-gray-100 border border-gray-300 text-gray-900 cursor-pointer transition-colors"
      >
        <Tokens text={content} onMentionClick={onMentionClick} onTagClick={onTagClick} />
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setRevealed(true);
      }}
      title="Spoiler — click to reveal"
      className="inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded bg-gray-900 text-white hover:bg-gray-800 select-none transition-colors align-baseline text-xs font-medium"
    >
      <Eye size={12} />
      <span>Reveal spoiler</span>
    </button>
  );
}

function Tokens({
  text,
  onMentionClick,
  onTagClick,
}: {
  text: string;
  onMentionClick: (username: string) => void;
  onTagClick: (tag: string) => void;
}) {
  const parts: React.ReactNode[] = [];
  const regex = /(^|\s)([@#])([a-zA-Z0-9_]{2,30})\b/g;
  let last = 0;
  let m: RegExpExecArray | null;

  while ((m = regex.exec(text)) !== null) {
    const start = m.index + m[1].length;
    if (start > last) parts.push(text.slice(last, start));
    const symbol = m[2];
    const token = m[3];
    if (symbol === '@') {
      parts.push(
        <button
          key={`${start}-m`}
          type="button"
          className="text-rose hover:underline font-medium"
          onClick={(e) => {
            e.stopPropagation();
            onMentionClick(token);
          }}
        >
          @{token}
        </button>
      );
    } else {
      parts.push(
        <button
          key={`${start}-t`}
          type="button"
          className="text-rose hover:underline font-medium"
          onClick={(e) => {
            e.stopPropagation();
            onTagClick(token);
          }}
          title={`Filter by #${token}`}
        >
          #{token}
        </button>
      );
    }
    last = start + 1 + token.length;
  }

  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/**
 * Renders post/comment text with @mentions, #hashtags, and click-to-reveal
 * inline spoilers (both `||spoiler||` and `[spoiler]...[/spoiler]`).
 */
export default function RichTextRenderer({ text, onMentionClick, onTagClick }: Props) {
  const segments: Array<{ kind: 'text' | 'spoiler'; value: string }> = [];
  const spoilerRegex = /\|\|([\s\S]+?)\|\||\[spoiler\]([\s\S]+?)\[\/spoiler\]/gi;

  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = spoilerRegex.exec(text)) !== null) {
    if (match.index > last) {
      segments.push({ kind: 'text', value: text.slice(last, match.index) });
    }
    const inner = match[1] ?? match[2] ?? '';
    segments.push({ kind: 'spoiler', value: inner });
    last = match.index + match[0].length;
  }

  if (last < text.length) {
    segments.push({ kind: 'text', value: text.slice(last) });
  }

  return (
    <span className="whitespace-pre-wrap break-words">
      {segments.map((seg, idx) =>
        seg.kind === 'spoiler' ? (
          <InlineSpoiler
            key={idx}
            content={seg.value}
            onMentionClick={onMentionClick}
            onTagClick={onTagClick}
          />
        ) : (
          <Tokens
            key={idx}
            text={seg.value}
            onMentionClick={onMentionClick}
            onTagClick={onTagClick}
          />
        )
      )}
    </span>
  );
}
