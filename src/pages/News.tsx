import { useEffect, useState } from 'react';
import { ExternalLink, Newspaper } from 'lucide-react';
import Layout from '../components/Layout';
import { API_ORIGIN } from '../api/client';
import { fetchBLNews } from '../api/news';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';

type NewsType = {
  id: string;
  title: string;
  content: string;
  category: string;
  image_url: string | null;
  created_at: string;
  link?: string;
};

export default function News() {
  const [news, setNews] = useState<NewsType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const stripHtml = (html: string) => {
    const withoutTags = html.replace(/<[^>]+>/g, ' ');
    return withoutTags.replace(/\s+/g, ' ').trim();
  };

  const decodeHtml = (html: string) => {
    const div = document.createElement('div');
    div.innerHTML = html;
    return (div.textContent || div.innerText || '').trim();
  };

  const resolveUrl = (maybeUrl: string | null | undefined, pageLink?: string) => {
    if (!maybeUrl) return null;
    try {
      if (/^https?:\/\//i.test(maybeUrl)) return maybeUrl;
      if (pageLink) return new URL(maybeUrl, pageLink).toString();
    } catch {}
    return maybeUrl;
  };

  const loadNews = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchBLNews();
      const mapped: NewsType[] = (data.articles || []).map((item: any, index: number) => {
        const rawText = item.description || item.content || '';
        const cleaned = decodeHtml(stripHtml(rawText))
          .replace(/\s*Continue reading.*$/i, '')
          .replace(/\s*Read more.*$/i, '')
          .replace(/\s*Click here.*$/i, '')
          .trim();
        const preview = cleaned.length > 200 ? `${cleaned.slice(0, 200)}...` : cleaned;
        const resolvedImage = resolveUrl(item.image_url, item.link);

        return {
          id: String(index),
          title: item.title,
          content: preview,
          category: item.source || 'News',
          image_url: resolvedImage || null,
          created_at: item.pubDate || new Date().toISOString(),
          link: item.link || '',
        };
      });
      setNews(mapped);
    } catch (err) {
      console.error('Error fetching news from external API:', err);
      setError('Could not load BL news right now. Please try again.');
      setNews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNews();
  }, []);

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="BL News"
          subtitle="Recent drama announcements, trailers, and casting updates."
        />

        {loading ? (
          <LoadingState label="Loading headlines..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadNews()} />
        ) : news.length === 0 ? (
          <EmptyState
            icon={<Newspaper size={20} />}
            title="No news headlines yet"
            description="Check back soon for updated drama announcements."
          />
        ) : (
          <div className="divide-y divide-gray-200 border-y border-gray-200 bg-white">
            {news.map((item) => {
              const referer = item.link || '';
              const proxied = item.image_url
                ? `${API_ORIGIN}/api/news/image?url=${encodeURIComponent(item.image_url)}${
                    referer ? `&ref=${encodeURIComponent(referer)}` : ''
                  }`
                : null;

              return (
                <a
                  key={item.id}
                  href={item.link || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-4 px-2 flex flex-col sm:flex-row gap-4 hover:bg-gray-50 transition-colors group"
                >
                  <div className="w-full sm:w-40 h-44 sm:h-28 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {proxied ? (
                      <img
                        src={proxied}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const img = e.currentTarget as HTMLImageElement;
                          const tried = img.getAttribute('data-tried-original');
                          if (!tried && item.image_url) {
                            img.setAttribute('data-tried-original', '1');
                            img.src = item.image_url;
                          } else {
                            img.style.display = 'none';
                          }
                        }}
                      />
                    ) : (
                      <Newspaper size={24} className="text-gray-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <span className="font-semibold text-rose">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(item.created_at).toLocaleDateString()}</span>
                    </div>

                    <h2 className="text-lg font-semibold text-gray-900 group-hover:text-rose leading-snug">
                      {item.title}
                    </h2>

                    {item.content && (
                      <p className="text-sm sm:text-base text-gray-600 line-clamp-2 leading-relaxed">
                        {item.content}
                      </p>
                    )}

                    {item.link && (
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-rose pt-0.5">
                        Read on {item.category} <ExternalLink size={13} />
                      </span>
                    )}
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
