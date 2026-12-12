import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageCircle, MapPin, Film, Heart, Sparkles, UserPlus, UserCheck, Users, BookmarkCheck, Star } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserById, toggleFollowUser, updateCurrentUserProfile } from '../api/users';
import { trackProfileView } from '../api/notifications';
import { fetchCommunityPosts, toggleLike as togglePostLike, fetchComments as fetchPostComments, createComment as createPostComment, type CommunityPost, type PostComment } from '../api/community';
import { listWorks, type Work } from '../api/works';
import { getUserWatchlist, type WatchlistEntry } from '../api/watchlist';
import { resolveMediaUrl } from '../utils/media';

type ViewProfile = {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar: string | null;
  country: string | null;
  favorite_dramas: string[];
  favorite_ships: string[];
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  preferences?: {
    favoriteCountries?: string[];
    favoriteGenres?: string[];
  };
  created_at: string;
};

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<ViewProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [userPosts, setUserPosts] = useState<CommunityPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [userWorks, setUserWorks] = useState<Work[]>([]);
  const [worksLoading, setWorksLoading] = useState(false);
  const [userWatchlist, setUserWatchlist] = useState<WatchlistEntry[]>([]);
  const [selectedPost, setSelectedPost] = useState<CommunityPost | null>(null);
  const [postComments, setPostComments] = useState<PostComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [liking, setLiking] = useState(false);

  useEffect(() => {
    console.log('ProfilePage useEffect running for userId:', userId);

    if (!userId) {
      console.log('No userId provided in URL');
      setError('No user ID provided');
      setLoading(false);
      return;
    }

    // Handle legacy URLs that used UUIDs by redirecting to username
    const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (uuidV4Regex.test(userId)) {
      if (user?.username && userId !== user.username) {
        navigate(`/profile/${user.username}`, { replace: true });
      }
      // Stop further fetching on this render; navigation will re-run effect
      return;
    }

    const ownProfile = user && userId ? (user._id === userId || user.username === userId) : false;
    setIsOwnProfile(!!ownProfile);

    if (authLoading || !userId) return;
    fetchProfile(userId);
  }, [userId, user, authLoading]);

  const fetchProfile = async (targetUserId: string) => {
    console.log('Fetching user profile for:', targetUserId);
    setLoading(true);
    setError(null);

    try {
      const data = await fetchUserById(targetUserId);

      const vp: ViewProfile = {
        id: data._id,
        username: data.username,
        display_name: data.profile?.fullName ?? null,
        bio: data.profile?.bio ?? null,
        avatar: data.profile?.avatar ?? null,
        country: data.profile?.country ?? null,
        favorite_dramas: data.profile?.favoriteDramas ?? [],
        favorite_ships: data.profile?.favoriteShips ?? [],
        followersCount: data.followersCount ?? 0,
        followingCount: data.followingCount ?? 0,
        isFollowing: !!data.isFollowing,
        preferences: data.preferences,
        created_at: data.createdAt || new Date().toISOString(),
      };

      setProfile(vp);
      setLoading(false);

      // Track named profile view (rate limited server-side)
      try {
        const own = user && targetUserId ? (user._id === targetUserId || user.username === targetUserId) : false;
        if (!own) await trackProfileView(data._id);
      } catch {
        // ignore tracking failures
      }
    } catch (err) {
      console.error('Unexpected error fetching other user profile:', err);
      setError('An unexpected error occurred');
      setProfile(null);
      setLoading(false);
    }
  };

  

  const [followLoading, setFollowLoading] = useState(false);

  const handleMessage = () => {
    if (!userId) return;
    navigate(`/messages/${profile?.id || userId}`);
  };

  const handleToggleFollow = async () => {
    if (!profile || isOwnProfile || followLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    const prevFollowing = profile.isFollowing;
    const prevCount = profile.followersCount;
    setProfile({
      ...profile,
      isFollowing: !prevFollowing,
      followersCount: Math.max(0, prevCount + (prevFollowing ? -1 : 1)),
    });
    try {
      setFollowLoading(true);
      const res = await toggleFollowUser(profile.id);
      setProfile((p) =>
        p
          ? {
              ...p,
              isFollowing: res.following,
              followersCount: res.followersCount,
            }
          : p
      );
    } catch {
      setProfile((p) =>
        p ? { ...p, isFollowing: prevFollowing, followersCount: prevCount } : p
      );
    } finally {
      setFollowLoading(false);
    }
  };

  useEffect(() => {
    if (!profile) return;
    const username = profile.username;
    const id = profile.id;

    void getUserWatchlist(id)
      .then((list) => setUserWatchlist(list))
      .catch(() => setUserWatchlist([]));

    setPostsLoading(true);
    void fetchCommunityPosts(100)
      .then((items) => items.filter((p) => p.user?._id === id || p.user?.username === username))
      .then((items) => setUserPosts(items))
      .catch(() => setUserPosts([]))
      .finally(() => setPostsLoading(false));

    setWorksLoading(true);
    void listWorks({ limit: 100, sort: 'updated' } as any)
      .then((res) => {
        const items = (res as any).items ?? [];
        return items.filter((w: Work) => w.author?._id === id || w.author?.username === username);
      })
      .then((items) => setUserWorks(items))
      .catch(() => setUserWorks([]))
      .finally(() => setWorksLoading(false));
  }, [profile?.id, profile?.username]);

  // Load comments when opening a post modal
  useEffect(() => {
    if (!selectedPost) return;
    setCommentsLoading(true);
    setPostComments([]);
    void fetchPostComments(selectedPost._id, 100)
      .then((items) => setPostComments(items || []))
      .catch(() => setPostComments([]))
      .finally(() => setCommentsLoading(false));
  }, [selectedPost?._id]);

  // Close post modal with Escape key
  useEffect(() => {
    if (!selectedPost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPost(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPost?._id]);

  const onToggleLike = async () => {
    if (!selectedPost || liking) return;
    try {
      setLiking(true);
      const res = await togglePostLike(selectedPost._id);
      setSelectedPost((prev) => (prev ? { ...prev, likedByMe: res.liked, likesCount: res.likesCount } : prev));
      setUserPosts((prev) => prev.map((p) => (p._id === selectedPost._id ? { ...p, likedByMe: res.liked, likesCount: res.likesCount } : p)));
    } finally {
      setLiking(false);
    }
  };

  const onPostComment = async () => {
    if (!selectedPost) return;
    const text = commentText.trim();
    if (!text) return;
    try {
      const c = await createPostComment(selectedPost._id, text);
      setPostComments((prev) => [...prev, c]);
      setCommentText('');
    } catch {}
  };

  const handleCreateProfile = async () => {
    if (!user || !userId) return;

    try {
      setLoading(true);
      setError(null);

      await updateCurrentUserProfile({});
      await fetchProfile(userId);
      setLoading(false);
    } catch (error) {
      console.error('Error creating profile:', error);
      setError('Failed to create profile. Please try again.');
      setLoading(false);
    }
  };

  if (loading || (isOwnProfile && authLoading)) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-96 space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500" />
          <p className="text-gray-600">
            {isOwnProfile ? 'Loading your profile...' : 'Loading profile...'}
          </p>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-96 space-y-4">
          <p className="text-red-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white transition-colors"
          >
            Try Again
          </button>
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-96 space-y-4">
          <p className="text-gray-600">
            {isOwnProfile ? 'You haven\'t created a profile yet.' : 'No profile found for this user.'}
          </p>
          {isOwnProfile && (
            <button
              onClick={handleCreateProfile}
              disabled={loading}
              className={`px-4 py-2 rounded-lg transition-colors ${
                loading 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-purple-600 hover:bg-purple-700 text-white'
              }`}
            >
              {loading ? 'Creating Profile...' : 'Create My Profile'}
            </button>
          )}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="max-w-5xl mx-auto"
      >
        <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-gradient-to-br from-pink-50 via-purple-50 to-amber-50 backdrop-blur">
          <div className="h-40 md:h-56 bg-gradient-to-r from-pink-400 via-purple-500 to-amber-400" />
          <div className="absolute inset-0 bl-sparkle-layer pointer-events-none" />
          <div className="pointer-events-none absolute -top-12 -left-12 w-40 h-40 bg-pink-400/25 blur-3xl rounded-full" />
          <div className="pointer-events-none absolute -bottom-16 -right-16 w-48 h-48 bg-purple-400/25 blur-3xl rounded-full" />

          <div className="px-6 md:px-10 pb-8 -mt-12 relative z-10">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div className="flex items-end gap-4">
                <div className="relative w-28 h-28 rounded-3xl border-4 border-white bg-gradient-to-br from-pink-500 via-purple-500 to-amber-400 flex items-center justify-center text-white text-4xl font-black shadow-2xl overflow-hidden group transition-transform duration-300 hover:scale-105">
                  {profile.avatar ? (
                    <img
                      src={resolveMediaUrl(profile.avatar)}
                      alt={profile.display_name || profile.username}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (profile.display_name || profile.username)[0]?.toUpperCase()
                  )}
                </div>
                <div className="space-y-1">
                  <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight">
                    {profile.display_name || profile.username}
                  </h1>
                  <p className="text-sm text-gray-600">@{profile.username}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-gray-700 pt-1">
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-purple-100 text-purple-800 font-semibold">
                      <Users size={13} />
                      {profile.followersCount} {profile.followersCount === 1 ? 'follower' : 'followers'}
                    </span>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
                      {profile.followingCount} following
                    </span>
                    {profile.country && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-pink-50 text-pink-600">
                        <MapPin size={14} />
                        {profile.country}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-700">Joined {new Date(profile.created_at).toLocaleDateString()}</span>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-purple-50 text-purple-700">{profile.favorite_dramas?.length ?? 0} favorite dramas</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {isOwnProfile ? (
                  <button
                    onClick={() => navigate('/settings/profile')}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-purple-600 text-white text-sm font-semibold shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 hover:scale-[1.02]"
                  >
                    <Sparkles size={18} /> Edit Profile
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => void handleToggleFollow()}
                      disabled={followLoading}
                      className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 hover:scale-[1.02] ${
                        profile.isFollowing
                          ? 'bg-white border-2 border-purple-400 text-purple-700 hover:bg-purple-50'
                          : 'bg-gradient-to-r from-purple-600 to-pink-500 text-white'
                      }`}
                    >
                      {profile.isFollowing ? <UserCheck size={17} /> : <UserPlus size={17} />}
                      {profile.isFollowing ? 'Following' : 'Follow'}
                    </button>
                    <button
                      onClick={handleMessage}
                      className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-white text-sm font-semibold shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 hover:scale-[1.02]"
                    >
                      <MessageCircle size={18} /> Message
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="mt-8 grid md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-6">
                <section className="bg-gradient-to-br from-pink-50 via-purple-50 to-amber-50 rounded-3xl p-5 border border-white/60 shadow-lg">
                  <h2 className="text-base font-semibold text-gray-800 mb-2">Bio ♡</h2>
                  <p className="text-base italic text-gray-700 leading-relaxed">{profile.bio || 'No bio yet.'}</p>
                </section>

                <section className="bg-white/70 rounded-3xl p-5 border border-purple-50 shadow-lg">
                  <div className="flex items-center gap-2 mb-3">
                    <Film size={18} className="text-purple-500" />
                    <h2 className="text-sm font-semibold text-gray-800">Favorite BL Dramas ♡</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {profile.favorite_dramas?.map((title) => (
                      <span
                        key={title}
                        className="inline-flex items-center px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-medium"
                      >
                        {title}
                      </span>
                    ))}
                  </div>
                </section>

                <section className="bg-white/70 rounded-3xl p-5 border border-pink-50 shadow-lg">
                  <div className="flex items-center gap-2 mb-3">
                    <Heart size={18} className="text-pink-500" />
                    <h2 className="text-sm font-semibold text-gray-800">Favorite Couples / Ships ♡</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {profile.favorite_ships?.map((ship) => (
                      <span
                        key={ship}
                        className="inline-flex items-center px-3 py-1 rounded-full bg-pink-50 text-pink-700 text-xs font-medium"
                      >
                        {ship}
                      </span>
                    ))}
                  </div>
                </section>

                {/* User Drama Watchlist */}
                {userWatchlist.length > 0 && (
                  <section className="bg-white/70 rounded-3xl p-5 border border-purple-50 shadow-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <BookmarkCheck size={18} className="text-purple-600" />
                        <h2 className="text-sm font-semibold text-gray-800">
                          Drama Watchlist ({userWatchlist.length})
                        </h2>
                      </div>
                      {isOwnProfile && (
                        <button
                          type="button"
                          onClick={() => navigate('/watchlist')}
                          className="text-xs font-semibold text-purple-600 hover:underline"
                        >
                          Manage Watchlist
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {userWatchlist.slice(0, 6).map((item) => (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => navigate(`/bldb/${item.tmdbId}`)}
                          className="flex items-center gap-2.5 p-2 rounded-xl border bg-white hover:border-purple-300 text-left transition"
                        >
                          {item.posterPath ? (
                            <img
                              src={`https://image.tmdb.org/t/p/w92${item.posterPath}`}
                              alt={item.title}
                              className="w-10 h-14 rounded-lg object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-14 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
                              <Film size={16} className="text-purple-400" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-gray-900 line-clamp-2">{item.title}</div>
                            <div className="text-[10px] text-purple-700 capitalize mt-0.5">
                              {item.status.replace(/_/g, ' ')}
                            </div>
                            {item.rating > 0 && (
                              <div className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-600">
                                <Star size={10} fill="currentColor" /> {item.rating}/10
                              </div>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* User fanfictions (works) */}
                <section className="bg-white/70 rounded-3xl p-5 border border-purple-50 shadow-lg">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold text-gray-800">Fanfictions by {profile.username} ♡</h2>
                    {worksLoading && <span className="text-xs text-gray-500">Loading…</span>}
                  </div>
                  {(!worksLoading && userWorks.length === 0) ? (
                    <div className="text-sm text-gray-600">No works yet.</div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-4 md:gap-5">
                      {userWorks.slice(0, 8).map((w) => (
                        <button
                          key={w._id}
                          onClick={() => navigate(`/works/${w._id}/chapters/1`)}
                          className="text-left p-3 rounded-xl border bg-white hover:bg-purple-50 transition-colors"
                        >
                          <div className="text-sm font-semibold text-gray-800 truncate">{w.title}</div>
                          <div className="mt-1 text-xs text-gray-600 flex flex-wrap gap-2">
                            <span>{w.words?.toLocaleString?.() || w.words} words</span>
                            <span>•</span>
                            <span>{w.chaptersCount}/{w.chaptersTotal || w.chaptersCount} chapters</span>
                          </div>
                          <div className="mt-1 text-[11px] text-gray-500">Updated {new Date(w.updatedAt).toLocaleDateString()}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <div className="space-y-4">
                <section className="bg-white/80 backdrop-blur rounded-3xl p-5 border border-gray-100 shadow-lg">
                  <h2 className="text-sm font-semibold text-gray-800 mb-3">About</h2>
                  <div className="space-y-2 text-sm text-gray-700">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Country</span>
                      <span>{profile.country}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Joined</span>
                      <span>{new Date(profile.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </section>

                <section className="bg-gradient-to-br from-slate-900 via-purple-900 to-pink-900 rounded-3xl p-5 text-white shadow-xl">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold">Posts</h2>
                    {postsLoading && <span className="text-[11px] text-white/70">Loading…</span>}
                  </div>
                  {!postsLoading && userPosts.length === 0 ? (
                    <p className="text-xs text-white/70">No posts yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3">
                      {userPosts.map((p) => (
                        <button
                          key={p._id}
                          onClick={() => setSelectedPost(p)}
                          className="relative aspect-square overflow-hidden rounded-3xl bg-white/10 border border-white/10 group shadow"
                        >
                          {p.mediaUrl ? (
                            <img
                              src={resolveMediaUrl(p.mediaUrl)}
                              alt="post"
                              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform"
                            />
                          ) : (
                            <div className="w-full h-full p-3 text-left text-[13px] md:text-sm leading-snug text-white/90">
                              {p.content?.length > 120 ? p.content.slice(0, 120) + '…' : p.content}
                            </div>
                          )}
                          <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-end">
                            <div className="inline-flex items-center gap-1 text-[11px] bg-white/15 border border-white/10 rounded-full px-2 py-0.5">
                              <Heart size={12} className="text-pink-400" /> {p.likesCount || 0}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {selectedPost && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                      <button className="absolute inset-0 bg-black/60" onClick={() => setSelectedPost(null)} />
                      <div className="relative w-full max-w-3xl md:max-w-5xl mx-auto bg-white rounded-3xl shadow-2xl overflow-hidden grid md:grid-cols-2 max-h-[90vh]">
                        {/* Close button */}
                        <button
                          onClick={() => setSelectedPost(null)}
                          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center text-gray-600"
                          aria-label="Close"
                        >
                          ×
                        </button>

                        {/* Media / Content */}
                        <div className={`${selectedPost.mediaUrl ? 'bg-neutral-900' : 'bg-white'} flex items-center justify-center max-h-[40vh] md:max-h-[90vh]`}>
                          {selectedPost.mediaUrl ? (
                            <img src={resolveMediaUrl(selectedPost.mediaUrl)} alt="media" className="max-h-[60vh] md:max-h-[90vh] w-full object-contain" />
                          ) : (
                            <div className="p-6 text-sm text-gray-800 whitespace-pre-wrap max-h-[60vh] md:max-h-[90vh] overflow-auto w-full">{selectedPost.content}</div>
                          )}
                        </div>

                        {/* Details */}
                        <div className="p-4 md:p-6 overflow-y-auto flex flex-col bg-white/95 backdrop-blur">
                          <div className="flex items-center gap-2">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white flex items-center justify-center text-xs font-bold">
                              {(profile.display_name || profile.username)[0]?.toUpperCase()}
                            </div>
                            <div>
                              <div className="text-sm font-semibold text-gray-900">{profile.display_name || profile.username}</div>
                              <div className="text-xs text-gray-500">{new Date(selectedPost.createdAt).toLocaleString()}</div>
                            </div>
                          </div>

                          {selectedPost.content && (
                            <div className="mt-3 text-sm text-gray-800 whitespace-pre-wrap">{selectedPost.content}</div>
                          )}
                          {selectedPost.tags?.length ? (
                            <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-600">
                              {selectedPost.tags.slice(0, 8).map((t) => (
                                <span key={t} className="px-2 py-0.5 rounded-full bg-gray-100 border">#{t}</span>
                              ))}
                            </div>
                          ) : null}

                          <div className="mt-3 flex items-center gap-3">
                            <button onClick={onToggleLike} disabled={liking} className={`px-4 py-1.5 rounded-full text-sm inline-flex items-center gap-2 shadow ${selectedPost.likedByMe ? 'bg-gradient-to-r from-pink-600 to-rose-500 text-white' : 'bg-gradient-to-r from-gray-100 to-gray-200'} `}>
                              <Heart size={14} className={selectedPost.likedByMe ? 'text-white' : 'text-pink-600'} />
                              {selectedPost.likedByMe ? 'Liked' : 'Like'}
                            </button>
                            <div className="text-sm text-gray-600">{selectedPost.likesCount || 0} likes</div>
                          </div>

                          <div className="mt-4 flex-1 overflow-auto border-t">
                            {commentsLoading ? (
                              <div className="p-3 text-sm text-gray-500">Loading comments…</div>
                            ) : postComments.length === 0 ? (
                              <div className="p-3 text-sm text-gray-500">No comments yet.</div>
                            ) : (
                              <div className="divide-y">
                                {postComments.map((c) => (
                                  <div key={c._id} className="p-3 flex items-start gap-2">
                                    <div className="w-7 h-7 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white flex items-center justify-center text-[11px] font-bold">
                                      {c.user?.username?.[0]?.toUpperCase() || 'U'}
                                    </div>
                                    <div className="flex-1">
                                      <div className="text-[11px] text-gray-500 mb-1">{c.user?.username} • {new Date(c.createdAt).toLocaleString()}</div>
                                      <div className="text-sm text-gray-800 whitespace-pre-wrap">{c.content}</div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="mt-3 flex items-center gap-2">
                            <input
                              value={commentText}
                              onChange={(e) => setCommentText(e.target.value)}
                              placeholder="Add a comment…"
                              className="flex-1 px-4 py-2 rounded-full border bg-white"
                            />
                            <button onClick={onPostComment} disabled={!commentText.trim()} className="px-4 py-2 rounded-full bg-gradient-to-r from-purple-600 via-pink-500 to-amber-500 text-white shadow hover:shadow-lg transition-transform hover:-translate-y-0.5">Post</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </Layout>
  );
}
