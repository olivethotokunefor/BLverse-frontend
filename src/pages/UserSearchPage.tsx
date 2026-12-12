import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, MessageCircle, UserPlus, UserCheck, Sparkles } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchSuggestedUsers, searchUsers, toggleFollowUser, type UserProfile } from '../api/users';
import { useAuth } from '../contexts/AuthContext';
import { resolveMediaUrl } from '../utils/media';

export default function UserSearchPage() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserProfile[]>([]);
  const [suggested, setSuggested] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void fetchSuggestedUsers(12)
      .then((list) => setSuggested(list))
      .catch(() => setSuggested([]));
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const searchResults = await searchUsers(trimmed);
        if (!cancelled) setResults(searchResults);
      } catch (error) {
        console.error('Error searching users', error);
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const handleToggleFollow = async (target: UserProfile) => {
    const prev = !!target.isFollowing;
    const apply = (list: UserProfile[]) =>
      list.map((u) =>
        u._id === target._id
          ? {
              ...u,
              isFollowing: !prev,
              followersCount: Math.max(0, (u.followersCount || 0) + (prev ? -1 : 1)),
            }
          : u
      );

    setResults(apply);
    setSuggested(apply);

    try {
      const res = await toggleFollowUser(target._id);
      const sync = (list: UserProfile[]) =>
        list.map((u) =>
          u._id === target._id
            ? { ...u, isFollowing: res.following, followersCount: res.followersCount }
            : u
        );
      setResults(sync);
      setSuggested(sync);
    } catch {
      // revert on failure
      const revert = (list: UserProfile[]) =>
        list.map((u) =>
          u._id === target._id
            ? {
                ...u,
                isFollowing: prev,
                followersCount: Math.max(0, (u.followersCount || 0) + (prev ? 1 : -1)),
              }
            : u
        );
      setResults(revert);
      setSuggested(revert);
    }
  };

  const displayedList = query.trim() ? results : suggested;
  const showingSuggested = !query.trim();

  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-3xl mx-auto"
      >
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-purple-600 via-pink-500 to-amber-500 bg-clip-text text-transparent">
            Find BLVerse Friends
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Discover fans, follow creators, or start a new chat.
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl border border-purple-50 p-4 md:p-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by username, display name, or country..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent"
            />
          </div>

          {showingSuggested && (
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-700 pt-1">
              <Sparkles size={13} /> Suggested Fans to Follow
            </div>
          )}

          {loading ? (
            <div className="py-10 flex items-center justify-center text-sm text-gray-500">
              Searching...
            </div>
          ) : displayedList.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-400">
              {showingSuggested ? 'No suggestions available yet.' : 'No users found matching your search.'}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {displayedList.map((u) => {
                const name = u.profile?.fullName || u.username;
                const isMe = currentUser?._id === u._id;
                return (
                  <li key={u._id} className="py-3.5 flex items-center gap-3">
                    {u.profile?.avatar ? (
                      <img
                        src={resolveMediaUrl(u.profile.avatar)}
                        alt={name}
                        className="w-10 h-10 rounded-2xl object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-semibold shrink-0">
                        {name[0]?.toUpperCase() || 'U'}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{name}</p>
                      <p className="text-xs text-gray-500 truncate">
                        @{u.username}
                        {u.profile?.country ? ` • ${u.profile.country}` : ''}
                        {typeof u.followersCount === 'number' ? ` • ${u.followersCount} followers` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => navigate(`/profile/${u.username}`)}
                        className="text-xs px-3 py-1.5 rounded-full border border-gray-200 text-gray-700 hover:border-purple-400 hover:text-purple-600 transition-colors font-medium"
                      >
                        View
                      </button>

                      {!isMe && (
                        <>
                          <button
                            onClick={() => void handleToggleFollow(u)}
                            className={`inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full font-semibold transition-all ${
                              u.isFollowing
                                ? 'bg-purple-100 text-purple-800 border border-purple-300'
                                : 'bg-purple-600 text-white hover:bg-purple-700 shadow-xs'
                            }`}
                          >
                            {u.isFollowing ? <UserCheck size={13} /> : <UserPlus size={13} />}
                            {u.isFollowing ? 'Following' : 'Follow'}
                          </button>

                          <button
                            onClick={() => navigate(`/messages/${u._id}`)}
                            className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-sm hover:shadow-md transition-all font-medium"
                          >
                            <MessageCircle size={13} />
                            <span className="hidden sm:inline">Message</span>
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </motion.div>
    </Layout>
  );
}
