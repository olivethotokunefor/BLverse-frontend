import { API_ORIGIN } from '../api/client';

export function resolveMediaUrl(u?: string) {
  if (!u) return '';
  return /^https?:\/\//i.test(u) ? u : `${API_ORIGIN}${u}`;
}

export function mediaDownloadUrl(u?: string) {
  if (!u) return '';
  const url = resolveMediaUrl(u);
  try {
    const parsed = new URL(url);
    if (/res\.cloudinary\.com/i.test(parsed.hostname)) {
      // Use Cloudinary's attachment param where appropriate
      if (!parsed.searchParams.has('fl_attachment')) parsed.searchParams.set('fl_attachment', '1');
      return parsed.toString();
    }
  } catch {}
  return `${url}?download=1`;
}
