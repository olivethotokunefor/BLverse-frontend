import { apiRequest } from './client';

export type RawArticle = {
  id: string;
  title: string;
  description: string;
  content: string;
  pubDate: string;
  link: string;
  image_url: string | null;
  source?: string;
};

/**
 * Safely extract images from messy RSS feeds
 */
function extractImageFromItem(item: Element): string | null {
  // 1️⃣ media:content / media:thumbnail (namespace-safe)
  const mediaContent =
    item.getElementsByTagName('media:content')[0] ||
    item.getElementsByTagName('media:thumbnail')[0];

  if (mediaContent?.getAttribute('url')) {
    return mediaContent.getAttribute('url');
  }

  // 2️⃣ enclosure (often used for images)
  const enclosure = item.getElementsByTagName('enclosure')[0];
  if (enclosure?.getAttribute('url')) {
    return enclosure.getAttribute('url');
  }

  // 3️⃣ content:encoded OR description HTML
  const encoded =
    item.getElementsByTagName('content:encoded')[0]?.textContent ||
    item.getElementsByTagName('description')[0]?.textContent;

  if (encoded) {
    const div = document.createElement('div');
    div.innerHTML = encoded;

    const img =
      div.querySelector('img[src]') ||
      div.querySelector('img[data-src]') ||
      div.querySelector('img[data-original]');

    if (img) {
      return (
        img.getAttribute('src') ||
        img.getAttribute('data-src') ||
        img.getAttribute('data-original')
      );
    }
  }

  return null;
}

async function fetchRssViaProxy(
  proxyBase: string,
  label: string
): Promise<RawArticle[]> {
  const url = `${proxyBase.replace(/\/$/, '')}/feed/`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`${label} RSS request failed`);

    const xmlText = await res.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');

    const items = Array.from(doc.querySelectorAll('item'));

    return items.map((item, index) => {
      const title =
        item.getElementsByTagName('title')[0]?.textContent || 'Untitled';

      const description =
        item.getElementsByTagName('description')[0]?.textContent || '';

      const pubDate =
        item.getElementsByTagName('pubDate')[0]?.textContent ||
        new Date().toISOString();

      const link =
        item.getElementsByTagName('link')[0]?.textContent || '';

      const imageUrl = extractImageFromItem(item);

      return {
        id: `${label}-${index}`,
        title,
        description,
        content: description,
        pubDate,
        link,
        image_url: imageUrl,
        source: label,
      };
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function fetchBLNews() {
  // 🔥 Prefer backend scraper (production-safe)
  try {
    const data = await apiRequest<{ articles: RawArticle[] }>(
      '/news?force=1',
      { method: 'GET' }
    );
    return data;
  } catch {
    // 🧪 Fallback: client-side RSS via Vite proxy (dev only)
    const [xpress, insider] = await Promise.allSettled([
      fetchRssViaProxy('/bl-rss', 'The BL Xpress'),
      fetchRssViaProxy('/bli-rss', 'BoysLoveInsider'),
    ]);

    const collected: RawArticle[] = [];

    if (xpress.status === 'fulfilled') collected.push(...xpress.value);
    if (insider.status === 'fulfilled') collected.push(...insider.value);

    collected.sort(
      (a, b) =>
        new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()
    );

    return { articles: collected };
  }
}
