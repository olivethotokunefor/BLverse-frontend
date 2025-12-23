import { useState, useEffect } from 'react';
import { Newspaper, Calendar } from 'lucide-react';
import Layout from '../components/Layout';
import { API_ORIGIN } from '../api/client';
import { fetchBLNews } from "../api/news";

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
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    const fetchNews = async () => {
      try {
        setLoading(true);
        const data = await fetchBLNews();
        const mapped: NewsType[] = (data.articles || []).map((item: any, index: number) => {
          const rawText = item.description || item.content || '';
          const cleaned = decodeHtml(stripHtml(rawText))
            .replace(/\s*Continue reading.*$/i, '')
            .replace(/\s*Read more.*$/i, '')
            .replace(/\s*Click here.*$/i, '')
            .trim();
          const preview = cleaned.length > 220 ? `${cleaned.slice(0, 220)}...` : cleaned;
          const resolvedImage = resolveUrl(item.image_url, item.link);

          return {
            id: String(index),
            title: item.title,
            content: preview,
            category: item.source || 'external',
            image_url: resolvedImage || null,
            created_at: item.pubDate || new Date().toISOString(),
            link: item.link || '',
          };
        });

        setNews(mapped);
      } catch (error) {
        console.error('Error fetching news from external API:', error);
        setNews([]);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, [filter]);

  const categories = ['all', 'external'];

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-10">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-400 p-8 md:p-10 text-white shadow-xl">
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_top,_#fff,_transparent_55%)]" />
          <div className="relative z-10 flex flex-col items-center gap-4 text-center">
            <span className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white/20 backdrop-blur-sm text-sm font-semibold tracking-wide">
              <Newspaper size={18} />
              Live BL Updates
            </span>
            <h1 className="text-4xl md:text-5xl font-bold">BL News</h1>
            <p className="max-w-2xl text-base md:text-lg text-white/90">
              Stay updated with the latest BL announcements, casting news, and global drama highlights.
            </p>

            <div className="mt-2 flex flex-wrap gap-3 justify-center">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilter(cat)}
                  className={`px-6 py-2 rounded-full font-semibold transition-all duration-300 border ${
                    filter === cat
                      ? 'bg-white text-orange-600 border-white shadow-lg'
                      : 'bg-white/10 text-white border-white/30 hover:bg-white/20 hover:border-white/60'
                  }`}
                >
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
          {news.map((item, index) => (
            <a
              key={item.id}
              href={item.link || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="block break-inside-avoid bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 border border-orange-50"
              style={{
                animationDelay: `${index * 100}ms`,
              }}
            >
              <div className="h-48 bg-gradient-to-br from-orange-200 to-yellow-200 overflow-hidden">
                {item.image_url ? (
                  (() => {
                    const referer = item.link || '';
                    const proxied = `${API_ORIGIN}/api/news/image?url=${encodeURIComponent(item.image_url)}${referer ? `&ref=${encodeURIComponent(referer)}` : ''}`;
                    return (
                      <img
                        src={proxied}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        onError={(e) => {
                          const img = e.currentTarget as HTMLImageElement;
                          // If proxy fails, try the original URL once; otherwise hide
                          const tried = img.getAttribute('data-tried-original');
                          if (!tried && item.image_url) {
                            img.setAttribute('data-tried-original', '1');
                            img.src = item.image_url;
                          } else {
                            img.style.display = 'none';
                          }
                        }}
                      />
                    );
                  })()
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-orange-700/70 font-semibold">
                    Image unavailable
                  </div>
                )}
              </div>

              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-orange-100 to-yellow-100 text-orange-700 rounded-full text-xs font-semibold uppercase tracking-wide">
                    <Newspaper size={14} />
                    {item.category}
                  </span>
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <Calendar size={14} />
                    {new Date(item.created_at).toLocaleDateString()}
                  </div>
                </div>

                <h3 className="text-xl font-bold text-gray-800 leading-tight line-clamp-2">
                  {item.title}
                </h3>

                <p className="text-gray-600 leading-relaxed line-clamp-4">
                  {item.content}
                </p>

                {item.link && (
                  <span className="inline-block mt-2 text-sm font-semibold text-orange-600 hover:text-orange-700">
                    {`Read on ${item.category}`}
                  </span>
                )}
              </div>
            </a>
          ))}
        </div>

        {news.length === 0 && (
          <div className="text-center py-12">
            <Newspaper size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 text-lg">No news available yet</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
