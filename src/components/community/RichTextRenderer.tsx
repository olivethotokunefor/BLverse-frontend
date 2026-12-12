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
        onClick={() => setRevealed(false)}
        title="Click to hide spoiler"
        className="inline px-1.5 py-0.5 rounded bg-purple-100/80 text-gray-800 cursor-pointer transition-colors"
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
      className="inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded-md bg-gray-800 text-gray-800 hover:bg-gray-700 select-none transition-colors align-baseline relative group"
    >
      <span className="blur-[5px] text-white/80 pointer-events-none">{content}</span>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-white/90 gap-1">
        <Eye size={11} /> Spoiler
      </span>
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
          className="text-blue-600 hover:underline font-medium"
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
          className="text-purple-600 hover:underline font-medium"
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

