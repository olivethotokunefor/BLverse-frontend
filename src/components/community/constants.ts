import {
  HelpCircle,
  MessageSquare,
  Newspaper,
  Palette,
  Smile,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { PostCategory } from '../../api/community';

export const POST_CATEGORIES: Array<{
  value: PostCategory;
  label: string;
  icon: LucideIcon;
  badgeClass: string;
}> = [
  {
    value: 'discussion',
    label: 'Discussion',
    icon: MessageSquare,
    badgeClass: 'bg-gray-100 text-gray-800 border-gray-200',
  },
  {
    value: 'rec',
    label: 'Recs',
    icon: Sparkles,
    badgeClass: 'bg-rose-tint text-rose border-rose/20',
  },
  {
    value: 'fanart',
    label: 'Fanart',
    icon: Palette,
    badgeClass: 'bg-gray-100 text-gray-800 border-gray-200',
  },
  {
    value: 'question',
    label: 'Question',
    icon: HelpCircle,
    badgeClass: 'bg-gray-100 text-gray-800 border-gray-200',
  },
  {
    value: 'meme',
    label: 'Memes',
    icon: Smile,
    badgeClass: 'bg-gray-100 text-gray-800 border-gray-200',
  },
  {
    value: 'news',
    label: 'News',
    icon: Newspaper,
    badgeClass: 'bg-rose-tint text-rose border-rose/20',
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
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString();
}
