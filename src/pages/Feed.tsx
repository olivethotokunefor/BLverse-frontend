import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, BookOpen, Newspaper, Heart, MessageCircle } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchCommunityPosts } from '../api/community';
import { fetchStories } from '../api/stories';
import { fetchDramas } from '../api/dramas';
import { fetchBLNews } from '../api/news';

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

export default function Feed() {
  const navigate = useNavigate();
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFeed();
  }, [filter]);

  const fetchFeed = async () => {
    setLoading(true);
    setError(null);
    try {
      const items: FeedItem[] = [];

      // Community posts from backend
      if (filter === 'all' || filter === 'posts') {
        try {
          const posts = await fetchCommunityPosts(10);
          items.push(
            ...posts.map((p) => ({
              id: p._id,
              type: 'post' as const,
              title: `Post by ${p.user?.profile?.fullName || p.user?.username || 'User'}`,
              description: p.content,
              created_at: p.createdAt,
              author: p.user
                ? { id: p.user._id, username: p.user.username, display_name: p.user.profile?.fullName }
                : undefined,
              likes_count: p.likesCount || 0,
              comments_count: p.commentsCount || 0,
              route: '/community',
            }))
          );
        } catch {}
      }

      // Dramas from backend (no deep details page, route to /bldb)
      if (filter === 'all' || filter === 'dramas') {
        try {
          const dramas = await fetchDramas(5);
          items.push(
            ...dramas.map((d) => ({
              id: d._id,
              type: 'drama' as const,
              title: d.title,
              description: d.description || '',
              image: d.imageUrl || undefined,
              created_at: new Date().toISOString(),
              route: '/bldb',
            }))
          );
        } catch {}
      }

      // Stories from backend
      if (filter === 'all' || filter === 'stories') {
        try {
          const stories = await fetchStories(5);
          items.push(
            ...stories.map((s) => ({
              id: s._id,
              type: 'story' as const,
              title: s.title,
              description: s.content.substring(0, 150) + '...',
              created_at: s.createdAt,
              author: s.author ? { id: s.author._id, username: s.author.username } : undefined,
              likes_count: s.likesCount || 0,
              route: '/fanfiction',
            }))
          );
        } catch {}
      }

      // News (external API)
      if (filter === 'all' || filter === 'news') {
        try {
          const data = await fetchBLNews();
          const news = (data.articles || []).slice(0, 5);
          items.push(
            ...news.map((n: any, idx: number) => ({
              id: String(idx),
              type: 'news' as const,
              title: n.title,
              description: (n.description || n.content || '').toString().slice(0, 150) + '...',
              image: n.image_url || undefined,
              created_at: n.pubDate || new Date().toISOString(),
              route: '/news',
            }))
          );
        } catch {}
      }

      // Sort by creation date (newest first)
      items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setFeedItems(items);
    } catch (error) {
      console.error('Error fetching feed:', error);
      setError('Failed to load feed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'drama': return Film;
      case 'story': return BookOpen;
      case 'news': return Newspaper;
      case 'ship': return Heart;
      case 'post': return MessageCircle;
      default: return Film;
    }
  };

  const getColor = (type: string) => {
    switch (type) {
      case 'drama': return 'from-purple-500 to-pink-500';
      case 'story': return 'from-teal-500 to-green-500';
      case 'news': return 'from-orange-500 to-yellow-500';
      case 'ship': return 'from-pink-500 to-red-500';
      case 'post': return 'from-blue-500 to-indigo-500';
      default: return 'from-blue-500 to-purple-500';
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

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-500 bg-clip-text text-transparent">
            Your Feed
          </h1>
          <p className="text-gray-600">Aggregated content from across BLVerse</p>
        </div>

        <div className="flex flex-wrap gap-3 justify-center">
          {['all', 'posts', 'dramas', 'stories', 'news'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-6 py-2 rounded-full font-semibold transition-all duration-300 ${
                filter === f
                  ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg'
                  : 'bg-white text-gray-700 hover:shadow-md border border-gray-200'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
            <p className="text-red-600">{error}</p>
            <button
              onClick={fetchFeed}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="flex flex-col items-center space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
              <p className="text-gray-600">Loading your feed...</p>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {feedItems.map((item, index) => {
              const Icon = getIcon(item.type);
              return (
                <div
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 cursor-pointer"
                  style={{
                    animationDelay: `${index * 100}ms`,
                  }}
                >
                  {item.image && (
                    <div className="h-48 bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                  <div className="p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r ${getColor(item.type)} text-white text-sm font-semibold`}>
                        <Icon size={16} />
                        <span>{item.type}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        {item.likes_count !== undefined && (
                          <div className="flex items-center gap-1 text-gray-500 text-sm">
                            <Heart size={14} />
                            <span>{item.likes_count}</span>
                          </div>
                        )}
                        {item.comments_count !== undefined && (
                          <div className="flex items-center gap-1 text-gray-500 text-sm">
                            <MessageCircle size={14} />
                            <span>{item.comments_count}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800 line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-gray-600 line-clamp-3 text-sm">
                      {item.description}
                    </p>
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                      {item.author && (
                        <button
                          onClick={(e) => handleAuthorClick(e, item.author!.id)}
                          className="flex items-center gap-2 text-sm text-gray-600 hover:text-purple-600 transition-colors"
                        >
                          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-bold">
                            {(item.author.display_name || item.author.username)[0]?.toUpperCase()}
                          </div>
                          <span className="font-medium">
                            {item.author.display_name || item.author.username}
                          </span>
                        </button>
                      )}
                      <p className="text-xs text-gray-500">
                        {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && !error && feedItems.length === 0 && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
              <Newspaper className="text-gray-400" size={32} />
            </div>
            <p className="text-gray-500 text-lg font-medium mb-2">No content available yet</p>
            <p className="text-gray-400 text-sm">Check back later or create some content!</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
