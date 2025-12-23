import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, MessageCircle } from 'lucide-react';
import Layout from '../components/Layout';
import { searchUsers, type UserProfile } from '../api/users';

export default function UserSearchPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        if (!query.trim()) {
          // For empty query, we'll just show empty results for now
          // In a real implementation, you might want to show recent users or popular users
          setResults([]);
        } else {
          const searchResults = await searchUsers(query.trim());
          setResults(searchResults);
        }
      } catch (error) {
        console.error('Error searching users', error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [query]);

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
          <p className="text-sm text-gray-600 mt-1">Search for users to view their profiles or start a new chat.</p>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl border border-purple-50 p-4 md:p-5 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by username, display name, or country..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent"
            />
          </div>

          {loading ? (
            <div className="py-10 flex items-center justify-center text-sm text-gray-500">
              Searching...
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {results.map((user) => (
                <li key={user._id} className="py-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-semibold">
                    {(user.profile?.fullName || user.username)[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{user.profile?.fullName || user.username}</p>
                    <p className="text-xs text-gray-500 truncate">@{user.username} • {user.profile?.country ?? 'Unknown'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate(`/profile/${user.username}`)}
                      className="text-xs px-3 py-1.5 rounded-full border border-gray-200 text-gray-700 hover:border-purple-400 hover:text-purple-600 transition-colors"
                    >
                      View
                    </button>
                    <button
                      onClick={() => navigate(`/messages/${user._id}`)}
                      className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md hover:shadow-lg transition-all"
                    >
                      <MessageCircle size={14} />
                      Message
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </motion.div>
    </Layout>
  );
}
