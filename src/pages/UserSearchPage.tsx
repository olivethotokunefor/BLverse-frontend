import { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Search, UserCheck, UserPlus, Users, X } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchSuggestedUsers, searchUsers, toggleFollowUser, type UserProfile } from '../api/users';
import { useAuth } from '../contexts/AuthContext';
import { resolveMediaUrl } from '../utils/media';
import { Button, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';

export default function UserSearchPage() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserProfile[]>([]);
  const [suggested, setSuggested] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [suggestedLoading, setSuggestedLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchInputId = useId();

  const loadSuggested = () => {
    setSuggestedLoading(true);
    setError(null);
    void fetchSuggestedUsers(12)
      .then((list) => setSuggested(list))
      .catch(() => {
        setSuggested([]);
        setError('Could not load user suggestions.');
      })
      .finally(() => setSuggestedLoading(false));
  };

  useEffect(() => {
    loadSuggested();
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
      setError(null);
      try {
        const searchResults = await searchUsers(trimmed);
        if (!cancelled) setResults(searchResults);
      } catch (err) {
        console.error('Error searching users', err);
        if (!cancelled) {
          setResults([]);
          setError('Search failed. Please try again.');
        }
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
  const isBusy = showingSuggested ? suggestedLoading : loading;

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="Find Friends"
          subtitle="Search for members, follow profiles, or start a chat."
        />

        {/* Search Input */}
        <div className="relative">
          <label htmlFor={searchInputId} className="sr-only">
            Search users
          </label>
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            size={18}
          />
          <input
            id={searchInputId}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by username, name, or country..."
            className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-lg border border-gray-300 bg-white text-base text-gray-900 placeholder:text-gray-400 focus:border-rose"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-0 top-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-gray-500 hover:text-gray-900"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {showingSuggested && !isBusy && !error && displayedList.length > 0 && (
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
            Suggested people
          </h2>
        )}

        {isBusy ? (
          <LoadingState label={showingSuggested ? 'Loading suggestions...' : 'Searching...'} />
        ) : error ? (
          <ErrorState
            message={error}
            onRetry={() => (showingSuggested ? loadSuggested() : setQuery((q) => q))}
          />
        ) : displayedList.length === 0 ? (
          <EmptyState
            icon={<Users size={20} />}
            title={showingSuggested ? 'No suggestions right now' : `No users matching "${query}"`}
            description="Try searching with another username or display name."
          />
        ) : (
          <ul className="border border-gray-200 rounded-xl bg-white divide-y divide-gray-200">
            {displayedList.map((u) => {
              const name = u.profile?.fullName || u.username;
              const isMe = currentUser?._id === u._id;
              return (
                <li
                  key={u._id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/profile/${u.username}`)}
                    className="flex items-center gap-3 min-w-0 text-left group"
                  >
                    {u.profile?.avatar ? (
                      <img
                        src={resolveMediaUrl(u.profile.avatar)}
                        alt={name}
                        className="w-11 h-11 rounded-full object-cover border border-gray-200 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-semibold shrink-0">
                        {name[0]?.toUpperCase() || 'U'}
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="text-base font-semibold text-gray-900 group-hover:text-rose truncate">
                        {name}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        @{u.username}
                        {u.profile?.country ? ` · ${u.profile.country}` : ''}
                        {typeof u.followersCount === 'number'
                          ? ` · ${u.followersCount} followers`
                          : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/profile/${u.username}`)}
                    >
                      View
                    </Button>

                    {!isMe && (
                      <>
                        <Button
                          variant={u.isFollowing ? 'outline' : 'primary'}
                          size="sm"
                          onClick={() => void handleToggleFollow(u)}
                        >
                          {u.isFollowing ? <UserCheck size={14} /> : <UserPlus size={14} />}
                          {u.isFollowing ? 'Following' : 'Follow'}
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/messages/${u._id}`)}
                          aria-label={`Message ${name}`}
                        >
                          <MessageCircle size={15} />
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Layout>
  );
}
