import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Film, Heart, MessageCircle, Newspaper } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchCommunityPosts } from '../api/community';
import { fetchStories } from '../api/stories';
import { fetchDramas } from '../api/dramas';
import { fetchBLNews } from '../api/news';
import { API_ORIGIN } from '../api/client';
import {
  Button,
  EmptyState,
  ErrorState,
  ListRow,
  LoadingState,
  PageHeader,
  Tabs,
  type TabItem,
} from '../components/ui';

type FeedFilter = 'all' | 'posts' | 'dramas' | 'stories' | 'news';

type FeedItem = {
  id: string;
  type: 'drama' | 'story' | 'news' | 'ship' | 'post';
  title: string;
  description: string;
  image?: string;
  created_at: string;
  author?: {
    id: string;
    username: string;
    display_name?: string;
  };
  likes_count?: number;
  comments_count?: number;
  route?: string;
};

const FILTER_TABS: TabItem<FeedFilter>[] = [
  { value: 'all', label: 'All' },
  { value: 'posts', label: 'Posts' },
  { value: 'dramas', label: 'Dramas' },
  { value: 'stories', label: 'Stories' },
  { value: 'news', label: 'News' },
];

const TYPE_LABELS: Record<FeedItem['type'], string> = {
  drama: 'Drama',
  story: 'Story',
  news: 'News',
  ship: 'Ship',
  post: 'Community Post',
};

function resolveFeedImage(url?: string) {
  if (!url) return undefined;
  if (url.startsWith('/api/')) return `${API_ORIGIN}${url}`;
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return `${API_ORIGIN}/api/news/image?url=${encodeURIComponent(url)}`;
  }
  return url;
}

export default function Feed() {
  const navigate = useNavigate();
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchFeed();
  }, [filter]);

  const fetchFeed = async () => {
    setLoading(true);
    setError(null);
    try {
      const items: FeedItem[] = [];
      let succeededCount = 0;

      if (filter === 'all' || filter === 'posts') {
        try {
          const posts = await fetchCommunityPosts(10);
          succeededCount++;
          items.push(
            ...posts.map((p) => ({
              id: `post-${p._id}`,
              type: 'post' as const,
              title: `Post by ${p.user?.profile?.fullName || p.user?.username || 'Reader'}`,
              description: p.hasSpoiler
                ? `Spoiler shielded${p.spoilerLabel ? `: ${p.spoilerLabel}` : ''}`
                : p.content,
              created_at: p.createdAt,
              author: p.user
                ? {
                    id: p.user._id,
                    username: p.user.username,
                    display_name: p.user.profile?.fullName,
                  }
                : undefined,
              likes_count: p.likesCount || 0,
              comments_count: p.commentsCount || 0,
              route: `/community?post=${p._id}`,
            }))
          );
        } catch {}
      }

      if (filter === 'all' || filter === 'dramas') {
        try {
          const dramas = await fetchDramas(5);
          succeededCount++;
          items.push(
            ...dramas.map((d) => ({
              id: `drama-${d._id}`,
              type: 'drama' as const,
              title: d.title,
              description: d.description || 'Explore series details in BLDB.',
              image: d.imageUrl || undefined,
              created_at: new Date().toISOString(),
              route: '/bldb',
            }))
          );
        } catch {}
      }

      if (filter === 'all' || filter === 'stories') {
        try {
          const stories = await fetchStories(5);
          succeededCount++;
          items.push(
            ...stories.map((s) => ({
              id: `story-${s._id}`,
              type: 'story' as const,
              title: s.title,
              description: s.content.substring(0, 160) + (s.content.length > 160 ? '...' : ''),
              created_at: s.createdAt,
              author: s.author ? { id: s.author._id, username: s.author.username } : undefined,
              likes_count: s.likesCount || 0,
              route: '/works',
            }))
          );
        } catch {}
      }

      if (filter === 'all' || filter === 'news') {
        try {
          const data = await fetchBLNews();
          succeededCount++;
          const news = (data.articles || []).slice(0, 5);
          items.push(
            ...news.map((n: any, idx: number) => ({
              id: `news-${n.id || idx}`,
              type: 'news' as const,
              title: n.title,
              description: (n.description || n.content || '').toString().slice(0, 160),
              image: resolveFeedImage(n.image_url),
              created_at: n.pubDate || new Date().toISOString(),
              route: '/news',
            }))
          );
        } catch {}
      }

      if (succeededCount === 0) {
        setError('Could not reach any feed sources right now.');
      }

      items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setFeedItems(items);
    } catch (err) {
      console.error('Error fetching feed:', err);
      setError('Failed to load feed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type: FeedItem['type']) => {
    switch (type) {
      case 'drama':
        return Film;
      case 'story':
        return BookOpen;
      case 'news':
        return Newspaper;
      case 'ship':
        return Heart;
      case 'post':
      default:
        return MessageCircle;
    }
  };

  const handleItemClick = (item: FeedItem) => {
    if (item.route) {
      navigate(item.route);
    } else if (item.author) {
      navigate(`/profile/${item.author.id}`);
    }
  };

  const handleAuthorClick = (e: React.MouseEvent, authorId: string) => {
    e.stopPropagation();
    navigate(`/profile/${authorId}`);
  };

  const featured = feedItems[0];
  const restItems = feedItems.slice(1);

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-8 pb-12">
        <PageHeader
          kicker="All Dispatches"
          title="Your Feed"
          subtitle="Recent posts, dramas, stories, and news combined into one clean stream."
          actions={
            <Button variant="outline" size="sm" onClick={() => void fetchFeed()}>
              Refresh feed
            </Button>
          }
        />

        <Tabs
          items={FILTER_TABS}
          value={filter}
          onChange={setFilter}
          ariaLabel="Filter feed by type"
        />

        {loading ? (
          <LoadingState label="Assembling your feed..." />
        ) : error && feedItems.length === 0 ? (
          <ErrorState message={error} onRetry={() => void fetchFeed()} />
        ) : feedItems.length === 0 ? (
          <EmptyState
            icon={<Newspaper size={20} />}
            title="No content available yet"
            description="Nothing has been posted in this section yet. Check back soon or start a thread in Community."
            actionLabel="Go to Community"
            onAction={() => navigate('/community')}
          />
        ) : (
          <div className="space-y-10">
            {/* Lead Featured Item */}
            {featured && (
              <article className="border border-ink/25 bg-surface rounded-[4px] p-6 sm:p-8">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  {featured.image && (
                    <div className="md:col-span-5 border border-ink/15 rounded-[4px] overflow-hidden bg-paper-alt aspect-[4/3]">
                      <img
                        src={featured.image}
                        alt={featured.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  <div className={featured.image ? 'md:col-span-7 space-y-4' : 'md:col-span-12 space-y-4'}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-wider font-semibold">
                      <span className="inline-flex items-center gap-1.5 text-tomato">
                        Lead Story • {TYPE_LABELS[featured.type]}
                      </span>
                      <span className="text-muted">
                        {new Date(featured.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink leading-tight">
                      {featured.title}
                    </h2>

                    <p className="font-serif text-lg text-ink/85 leading-relaxed line-clamp-3">
                      {featured.description}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-ink/15">
                      <div className="flex items-center gap-4 text-sm text-muted">
                        {featured.author && (
                          <button
                            type="button"
                            onClick={(e) => handleAuthorClick(e, featured.author!.id)}
                            className="min-h-[44px] inline-flex items-center font-semibold text-cobalt hover:underline"
                          >
                            By {featured.author.display_name || featured.author.username}
                          </button>
                        )}
                        {featured.likes_count !== undefined && (
                          <span className="inline-flex items-center gap-1">
                            <Heart size={15} /> {featured.likes_count}
                          </span>
                        )}
                        {featured.comments_count !== undefined && (
                          <span className="inline-flex items-center gap-1">
                            <MessageCircle size={15} /> {featured.comments_count}
                          </span>
                        )}
                      </div>

                      <Button variant="primary" size="sm" onClick={() => handleItemClick(featured)}>
                        Open {TYPE_LABELS[featured.type]}
                        <ArrowRight size={15} />
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* Clean Editorial List */}
            {restItems.length > 0 && (
              <section aria-labelledby="feed-list-heading" className="space-y-2">
                <div className="flex items-baseline justify-between border-b border-ink pb-2">
                  <h2 id="feed-list-heading" className="font-display text-xl font-bold text-ink">
                    More in the Stream
                  </h2>
                  <span className="text-xs uppercase tracking-wider font-semibold text-muted tabular-nums">
                    {restItems.length} {restItems.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div>
                  {restItems.map((item) => {
                    const Icon = getIcon(item.type);
                    return (
                      <ListRow
                        key={item.id}
                        onClick={() => handleItemClick(item)}
                        meta={
                          <span className="inline-flex items-center gap-2">
                            <span className="text-tomato">{TYPE_LABELS[item.type]}</span>
                            <span>•</span>
                            <span>{new Date(item.created_at).toLocaleDateString()}</span>
                            {item.author && (
                              <>
                                <span>•</span>
                                <span>{item.author.display_name || item.author.username}</span>
                              </>
                            )}
                          </span>
                        }
                        title={item.title}
                        subtitle={item.description}
                        leading={
                          item.image ? (
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-16 h-16 object-cover rounded-[4px] border border-ink/15 bg-paper-alt"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <span className="w-10 h-10 rounded-[4px] border border-ink/20 bg-surface text-ink inline-flex items-center justify-center">
                              <Icon size={18} />
                            </span>
                          )
                        }
                        trailing={
                          <div className="flex items-center gap-3 text-sm text-muted">
                            {item.likes_count !== undefined && (
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Heart size={15} /> {item.likes_count}
                              </span>
                            )}
                            {item.comments_count !== undefined && (
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <MessageCircle size={15} /> {item.comments_count}
                              </span>
                            )}
                            <ArrowRight size={16} className="text-ink" />
                          </div>
                        }
                      />
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
