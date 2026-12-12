import type { PostCategory } from '../../api/community';

export const POST_CATEGORIES: Array<{
  value: PostCategory;
  label: string;
  emoji: string;
  badgeClass: string;
}> = [
  {
    value: 'discussion',
    label: 'Discussion',
    emoji: '💬',
    badgeClass: 'bg-purple-100 text-purple-700 border-purple-200',
  },
  {
    value: 'rec',
    label: 'Recs',
    emoji: '✨',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  {
    value: 'fanart',
    label: 'Fanart',
    emoji: '🎨',
    badgeClass: 'bg-pink-100 text-pink-700 border-pink-200',
  },
  {
    value: 'question',
    label: 'Question',
    emoji: '❓',
    badgeClass: 'bg-blue-100 text-blue-700 border-blue-200',
  },
  {
    value: 'meme',
    label: 'Memes',
    emoji: '😂',
    badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  },
  {
    value: 'news',
    label: 'News',
    emoji: '📰',
    badgeClass: 'bg-rose-100 text-rose-700 border-rose-200',
  },
];

export function getCategoryMeta(cat?: PostCategory) {
  return POST_CATEGORIES.find((c) => c.value === cat) || POST_CATEGORIES[0];
}

export function extractHashtags(text: string): string[] {
  const re = /(^|\s)#([a-zA-Z0-9_]{2,30})\b/g;
  const out = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) out.add(m[2]);
  return Array.from(out);
}

export function timeAgo(iso: string): string {
  const d = new Date(iso);
  const diff = Math.max(0, Date.now() - d.getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return d.toLocaleDateString();
}

