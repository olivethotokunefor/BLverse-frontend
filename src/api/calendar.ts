import { apiRequest } from './client';

export type BlCalendarItem = {
  title: string;
  link?: string;
  extra?: string;
};

export type BlWeeklyResponse = {
  ok: boolean;
  source: string;
  fetchedAt?: string;
  cached?: boolean;
  days: Record<string, BlCalendarItem[]>;
};

function decodeEntities(s: string): string {
  // Decode numeric hex (&#x....;) and decimal (&#....;) entities
  let out = s.replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
    try { return String.fromCodePoint(parseInt(hex, 16)); } catch { return ''; }
  });
  out = out.replace(/&#(\d+);/g, (_m, dec) => {
    try { return String.fromCodePoint(parseInt(dec, 10)); } catch { return ''; }
  });
  return out;
}

function cleanText(s?: string | null): string {
  const raw = (s || '').toString();
  // First decode HTML entities (numeric)
  let t = decodeEntities(raw);
  // Remove clusters of entity codes wrapped in parentheses e.g. (&#x987E;&#x7981;...)
  t = t.replace(/\((?:\s*(?:&#x[0-9A-Fa-f]+;|&#\d+;))+\s*\)/g, '');
  // Collapse whitespace and strip common bullet prefixes
  t = t.replace(/\s+/g, ' ').replace(/^[\-•–—\*·✧\.\s]+/, '').trim();
  // Trim trailing punctuation and stray dashes
  t = t.replace(/[\s:–—-]+$/, '').trim();
  // If any incomplete/leftover entity codes remain, drop them
  t = t.replace(/&#x[0-9A-Fa-f]+;?|&#\d+;?/g, '').trim();
  return t;
}

function isNoiseTitle(title: string): boolean {
  const t = title.toLowerCase();
  if (!t || t.length < 2) return true;
  const noise = [
    'bl recommendations',
    'thai bl',
    'japanese bl',
    'korean bl',
    'taiwanese bl',
    'check weekly bl schedule',
  ];
  return noise.includes(t);
}

function normalizeKey(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function cleanItem(it: BlCalendarItem): BlCalendarItem | null {
  const title = cleanText(it.title);
  const extra = cleanText(it.extra);
  if (isNoiseTitle(title)) return null;
  if (it.link && /\/category\//i.test(it.link)) return null;
  if (!title) return null;
  return { title, link: it.link, extra: extra || undefined };
}

export async function fetchBlWeeklySchedule(): Promise<BlWeeklyResponse> {
  const res = await apiRequest<BlWeeklyResponse>('/news/calendar/bl-weekly');
  const cleanedDays: Record<string, BlCalendarItem[]> = {};
  const days = res.days || {};
  for (const [day, items] of Object.entries(days)) {
    const seen = new Set<string>();
    const cleaned: BlCalendarItem[] = [];
    for (const raw of items || []) {
      const ci = cleanItem(raw);
      if (!ci) continue;
      const key = normalizeKey(ci.title);
      if (seen.has(key)) continue;
      seen.add(key);
      cleaned.push(ci);
    }
    cleanedDays[day] = cleaned;
  }
  return { ...res, days: cleanedDays };
}
