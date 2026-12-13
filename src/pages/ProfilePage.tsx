import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  BookmarkCheck,
  BookOpen,
  Film,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Pencil,
  ShieldBan,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import Layout from '../components/Layout';
import ReportModal from '../components/ReportModal';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserById, toggleFollowUser, updateCurrentUserProfile } from '../api/users';
import { toggleBlockUser } from '../api/moderation';
import { trackProfileView } from '../api/notifications';
import {
  createComment as createPostComment,
  fetchComments as fetchPostComments,
  fetchCommunityPosts,
  toggleLike as togglePostLike,
  type CommunityPost,
  type PostComment,
} from '../api/community';
import { listWorks, type Work } from '../api/works';
import { getUserWatchlist, type WatchlistEntry } from '../api/watchlist';
import { resolveMediaUrl } from '../utils/media';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  PosterTile,
  Tabs,
  type TabItem,
} from '../components/ui';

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
  isBlockedByMe: boolean;
  preferences?: {
    favoriteCountries?: string[];
    favoriteGenres?: string[];
  };
  created_at: string;
};

type ProfileTab = 'posts' | 'works' | 'watchlist';

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<ViewProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');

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
  const [followLoading, setFollowLoading] = useState(false);
  const [blockLoading, setBlockLoading] = useState(false);
  const [reportUserOpen, setReportUserOpen] = useState(false);

  const fetchProfile = async (targetUserId: string) => {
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
        isBlockedByMe: !!data.isBlockedByMe,
        preferences: data.preferences,
        created_at: data.createdAt || new Date().toISOString(),
      };
      setProfile(vp);
      setLoading(false);

      try {
        const own =
          user && targetUserId ? user._id === targetUserId || user.username === targetUserId : false;
        if (!own) await trackProfileView(data._id);
      } catch {}
    } catch (err) {
      console.error('Unexpected error fetching user profile:', err);
      setError('Could not load this profile. Please try again.');
      setProfile(null);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!userId) {
      setError('No user ID provided.');
      setLoading(false);
      return;
    }

    const uuidV4Regex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (uuidV4Regex.test(userId)) {
      if (user?.username && userId !== user.username) {
        navigate(`/profile/${user.username}`, { replace: true });
      }
      return;
    }

    const ownProfile = user && userId ? user._id === userId || user.username === userId : false;
    setIsOwnProfile(!!ownProfile);

    if (authLoading || !userId) return;
    void fetchProfile(userId);
  }, [userId, user, authLoading]);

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

  useEffect(() => {
    if (!selectedPost) return;
    setCommentsLoading(true);
    setPostComments([]);
    void fetchPostComments(selectedPost._id, 100)
      .then((items) => setPostComments(items || []))
      .catch(() => setPostComments([]))
      .finally(() => setCommentsLoading(false));
  }, [selectedPost?._id]);

  useEffect(() => {
    if (!selectedPost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPost(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPost?._id]);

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

  const onToggleLike = async () => {
    if (!selectedPost || liking) return;
    try {
      setLiking(true);
      const res = await togglePostLike(selectedPost._id);
      setSelectedPost((prev) =>
        prev ? { ...prev, likedByMe: res.liked, likesCount: res.likesCount } : prev
      );
      setUserPosts((prev) =>
        prev.map((p) =>
          p._id === selectedPost._id
            ? { ...p, likedByMe: res.liked, likesCount: res.likesCount }
            : p
        )
      );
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
    } catch {
      setError('Failed to create profile. Please try again.');
      setLoading(false);
    }
  };

  if (loading || (isOwnProfile && authLoading)) {
    return (
      <Layout>
        <LoadingState label={isOwnProfile ? 'Loading your profile...' : 'Loading profile...'} />
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="max-w-xl mx-auto py-8">
          <ErrorState
            message={error}
            onRetry={() => (userId ? void fetchProfile(userId) : navigate('/home'))}
          />
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <div className="max-w-xl mx-auto py-8">
          <EmptyState
            title={isOwnProfile ? "You don't have a profile yet" : 'Profile not found'}
            description={
              isOwnProfile
                ? 'Set up your profile to start customizing your bio and favorites.'
                : 'This member may have changed their username.'
            }
            actionLabel={isOwnProfile ? 'Create my profile' : 'Back home'}
            onAction={isOwnProfile ? handleCreateProfile : () => navigate('/home')}
          />
        </div>
      </Layout>
    );
  }

  const displayName = profile.display_name || profile.username;
  const tabItems: TabItem<ProfileTab>[] = [
    { value: 'posts', label: 'Posts', count: userPosts.length },
    { value: 'works', label: 'Works', count: userWorks.length },
    { value: 'watchlist', label: 'Watchlist', count: userWatchlist.length },
  ];

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6 pb-12">
        {/* Instagram-Style Profile Header */}
        <ReportModal
          open={reportUserOpen}
          onClose={() => setReportUserOpen(false)}
          targetType="user"
          targetId={profile.id}
          targetOwner={profile.id}
          targetLabel={`@${profile.username}`}
        />
        <section className="bg-white border border-gray-200 rounded-xl p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-6">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border border-gray-200 bg-gray-900 text-white flex items-center justify-center text-3xl font-bold overflow-hidden shrink-0">
              {profile.avatar ? (
                <img
                  src={resolveMediaUrl(profile.avatar)}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                displayName[0]?.toUpperCase() || 'U'
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold text-gray-900 truncate">{displayName}</h1>
                  <p className="text-sm text-gray-500">@{profile.username}</p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {isOwnProfile ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/settings/profile')}
                    >
                      <Pencil size={15} /> Edit profile
                    </Button>
                  ) : (
                    <>
                      {!profile.isBlockedByMe && (
                        <>
                          <Button
                            variant={profile.isFollowing ? 'outline' : 'primary'}
                            size="sm"
                            onClick={() => void handleToggleFollow()}
                            disabled={followLoading}
                          >
                            {profile.isFollowing ? <UserCheck size={15} /> : <UserPlus size={15} />}
                            {profile.isFollowing ? 'Following' : 'Follow'}
                          </Button>
                          <Button variant="outline" size="sm" onClick={handleMessage}>
                            <MessageCircle size={15} /> Message
                          </Button>
                        </>
                      )}
                      <Button
                        variant={profile.isBlockedByMe ? 'danger' : 'outline'}
                        size="sm"
                        disabled={blockLoading}
                        onClick={async () => {
                          if (!profile || blockLoading) return;
                          try {
                            setBlockLoading(true);
                            const res = await toggleBlockUser(profile.id);
                            setProfile((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    isBlockedByMe: res.blocked,
                                    isFollowing: res.blocked ? false : prev.isFollowing,
                                    followersCount:
                                      res.blocked && prev.isFollowing
                                        ? Math.max(0, prev.followersCount - 1)
                                        : prev.followersCount,
                                  }
                                : prev
                            );
                          } catch {}
                          finally {
                            setBlockLoading(false);
                          }
                        }}
                      >
                        <ShieldBan size={15} />
                        {profile.isBlockedByMe ? 'Unblock' : 'Block'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setReportUserOpen(true)}
                        aria-label={`Report @${profile.username}`}
                      >
                        <Flag size={15} />
                        Report
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Counts Row */}
              <div className="flex flex-wrap items-center gap-6 text-sm sm:text-base text-gray-900 tabular-nums">
                <div>
                  <strong>{userPosts.length}</strong>{' '}
                  <span className="text-gray-600">{userPosts.length === 1 ? 'post' : 'posts'}</span>
                </div>
                <div>
                  <strong>{profile.followersCount}</strong>{' '}
                  <span className="text-gray-600">
                    {profile.followersCount === 1 ? 'follower' : 'followers'}
                  </span>
                </div>
                <div>
                  <strong>{profile.followingCount}</strong>{' '}
                  <span className="text-gray-600">following</span>
                </div>
              </div>

              {/* Bio & Meta */}
              <div className="space-y-2">
                {profile.bio && (
                  <p className="text-base text-gray-800 whitespace-pre-wrap leading-relaxed">
                    {profile.bio}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-gray-500">
                  {profile.country && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={14} /> {profile.country}
                    </span>
                  )}
                  <span>Joined {new Date(profile.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Favorites Tags */}
          {(profile.favorite_dramas?.length > 0 || profile.favorite_ships?.length > 0) && (
            <div className="pt-5 border-t border-gray-200 grid sm:grid-cols-2 gap-4">
              {profile.favorite_dramas?.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                    <Film size={13} className="text-rose" /> Favorite dramas
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.favorite_dramas.map((d) => (
                      <span
                        key={d}
                        className="px-2.5 py-1 rounded-md bg-gray-100 text-gray-800 text-xs font-medium"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {profile.favorite_ships?.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                    <Heart size={13} className="text-rose" /> Favorite ships
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.favorite_ships.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-md bg-rose-tint text-rose text-xs font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Tabs */}
        <Tabs
          items={tabItems}
          value={activeTab}
          onChange={setActiveTab}
          ariaLabel="Profile sections"
        />

        {/* Tab 1: Instagram 3-column Posts Grid */}
        {activeTab === 'posts' && (
          <section>
            {postsLoading ? (
              <LoadingState label="Loading posts..." />
            ) : userPosts.length === 0 ? (
              <EmptyState
                title="No posts yet"
                description={
                  isOwnProfile
                    ? 'Share photos, thoughts, or polls in Community to populate your grid.'
                    : `@${profile.username} hasn't shared any community posts yet.`
                }
                actionLabel={isOwnProfile ? 'Open Community' : undefined}
                onAction={isOwnProfile ? () => navigate('/community') : undefined}
              />
            ) : (
              <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                {userPosts.map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => setSelectedPost(p)}
                    className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 bg-gray-50 hover:border-rose text-left group transition-colors"
                  >
                    {p.mediaUrl ? (
                      <img
                        src={resolveMediaUrl(p.mediaUrl)}
                        alt={p.content?.slice(0, 60) || 'Community post'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full p-2.5 sm:p-4 flex items-center justify-center text-center">
                        <p className="text-xs sm:text-sm text-gray-800 line-clamp-5">
                          {p.hasSpoiler
                            ? `Spoiler${p.spoilerLabel ? `: ${p.spoilerLabel}` : ''}`
                            : p.content}
                        </p>
                      </div>
                    )}
                    <div className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-white/95 border border-gray-200 text-[11px] font-semibold text-gray-900 inline-flex items-center gap-1">
                      <Heart size={11} className="text-rose" fill="currentColor" />
                      {p.likesCount || 0}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Works Grid */}
        {activeTab === 'works' && (
          <section>
            {worksLoading ? (
              <LoadingState label="Loading works..." />
            ) : userWorks.length === 0 ? (
              <EmptyState
                icon={<BookOpen size={20} />}
                title="No stories published yet"
                description={
                  isOwnProfile
                    ? 'Write and publish a story in Works.'
                    : `@${profile.username} hasn't published any stories yet.`
                }
                actionLabel={isOwnProfile ? 'Write a story' : undefined}
                onAction={isOwnProfile ? () => navigate('/works/new') : undefined}
              />
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {userWorks.map((w) => (
                  <button
                    key={w._id}
                    type="button"
                    onClick={() => navigate(`/works/${w._id}`)}
                    className="text-left p-4 rounded-xl border border-gray-200 bg-white hover:border-rose transition-colors space-y-2"
                  >
                    <h2 className="text-base font-semibold text-gray-900 truncate">{w.title}</h2>
                    {w.summary && (
                      <p className="text-sm text-gray-600 line-clamp-2">{w.summary}</p>
                    )}
                    <div className="text-xs text-gray-500 flex flex-wrap gap-3 tabular-nums">
                      <span>{w.words?.toLocaleString?.() || w.words} words</span>
                      <span>
                        {w.chaptersCount}/{w.chaptersTotal || w.chaptersCount} parts
                      </span>
                      <span>Updated {new Date(w.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 3: Watchlist Grid */}
        {activeTab === 'watchlist' && (
          <section className="space-y-4">
            {isOwnProfile && userWatchlist.length > 0 && (
              <div className="flex justify-end">
                <Button variant="outline" size="sm" onClick={() => navigate('/watchlist')}>
                  Manage watchlist
                </Button>
              </div>
            )}
            {userWatchlist.length === 0 ? (
              <EmptyState
                icon={<BookmarkCheck size={20} />}
                title="Watchlist is empty"
                description={
                  isOwnProfile
                    ? 'Open any drama in BLDB to add it to your watchlist.'
                    : `@${profile.username} hasn't added any dramas yet.`
                }
                actionLabel={isOwnProfile ? 'Browse BLDB' : undefined}
                onAction={isOwnProfile ? () => navigate('/bldb') : undefined}
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {userWatchlist.map((item) => (
                  <PosterTile
                    key={item._id}
                    title={item.title}
                    imageUrl={
                      item.posterPath
                        ? `https://image.tmdb.org/t/p/w342${item.posterPath}`
                        : null
                    }
                    badge={item.rating > 0 ? `${item.rating}/10` : undefined}
                    meta={item.status.replace(/_/g, ' ')}
                    onClick={() => navigate(`/bldb/${item.tmdbId}`)}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Selected Post Lightbox */}
      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Post details"
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="relative w-full sm:max-w-4xl bg-white border border-gray-200 rounded-t-2xl sm:rounded-xl overflow-hidden grid md:grid-cols-2 max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedPost(null)}
              aria-label="Close post"
              className="absolute top-3 right-3 z-10 min-w-[44px] min-h-[44px] rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-100"
            >
              <X size={18} />
            </button>

            <div className="bg-gray-100 flex items-center justify-center max-h-[42vh] md:max-h-[85vh] overflow-hidden">
              {selectedPost.mediaUrl ? (
                <img
                  src={resolveMediaUrl(selectedPost.mediaUrl)}
                  alt="Post attachment"
                  className="max-h-[42vh] md:max-h-[85vh] w-full object-contain"
                />
              ) : (
                <div className="p-6 text-base text-gray-900 whitespace-pre-wrap overflow-auto w-full h-full bg-white">
                  {selectedPost.content}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-6 flex flex-col max-h-[48vh] md:max-h-[85vh] bg-white">
              <div className="flex items-center gap-3 pb-3 border-b border-gray-200 shrink-0">
                <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-semibold">
                  {displayName[0]?.toUpperCase()}
                </div>
                <div>
                  <div className="text-sm font-semibold text-gray-900">{displayName}</div>
                  <div className="text-xs text-gray-500">
                    {new Date(selectedPost.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-3">
                {selectedPost.mediaUrl && selectedPost.content && (
                  <p className="text-sm sm:text-base text-gray-800 whitespace-pre-wrap">
                    {selectedPost.content}
                  </p>
                )}

                <div className="flex items-center gap-3">
                  <Button
                    variant={selectedPost.likedByMe ? 'primary' : 'outline'}
                    size="sm"
                    onClick={onToggleLike}
                    disabled={liking}
                  >
                    <Heart size={15} fill={selectedPost.likedByMe ? 'currentColor' : 'none'} />
                    {selectedPost.likedByMe ? 'Liked' : 'Like'} ({selectedPost.likesCount || 0})
                  </Button>
                </div>

                <div className="border-t border-gray-200 pt-3 space-y-3">
                  {commentsLoading ? (
                    <p className="text-sm text-gray-500">Loading comments...</p>
                  ) : postComments.length === 0 ? (
                    <p className="text-sm text-gray-500">No comments yet.</p>
                  ) : (
                    postComments.map((c) => (
                      <div key={c._id} className="text-sm">
                        <span className="font-semibold text-gray-900 mr-2">
                          {c.user?.username}
                        </span>
                        <span className="text-gray-800 whitespace-pre-wrap">{c.content}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-gray-200 flex items-center gap-2 shrink-0">
                <label htmlFor="profile-post-comment" className="sr-only">
                  Add a comment
                </label>
                <input
                  id="profile-post-comment"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-gray-300 bg-white text-base text-gray-900"
                />
                <Button
                  variant="primary"
                  size="sm"
                  onClick={onPostComment}
                  disabled={!commentText.trim()}
                >
                  Post
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
