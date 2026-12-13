import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MessageCircle, Tag, UserCheck, UserPlus, Users, X } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchFeed,
  createCommunityPost,
  toggleLike,
  votePoll,
  fetchComments,
  createComment,
  uploadPostImage,
  updateCommunityPost,
  deleteCommunityPost,
  updateComment as apiUpdateComment,
  deleteComment as apiDeleteComment,
  fetchReplies,
  createReply,
  subscribeCommunityStream,
  fetchCommentMeta,
  fetchPostById,
  toggleCommentLike,
  type CommunityPost,
  type CreatePostInput,
  type FeedScope,
  type PostCategory,
  type PostComment,
  type FeedCursor,
} from '../api/community';
import { fetchConversations, type Conversation } from '../api/messages';
import { fetchSuggestedUsers, toggleFollowUser, type UserProfile } from '../api/users';
import { resolveMediaUrl } from '../utils/media';
import { POST_CATEGORIES } from '../components/community/constants';
import PostComposer from '../components/community/PostComposer';
import PostCard from '../components/community/PostCard';
import CommentModal from '../components/community/CommentModal';
import SharePostModal from '../components/community/SharePostModal';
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

const SCOPE_TABS: TabItem<FeedScope>[] = [
  { value: 'explore', label: 'Explore' },
  { value: 'following', label: 'Following' },
];

export default function Community() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [cursor, setCursor] = useState<FeedCursor>(undefined);

  const [activeTag, setActiveTag] = useState<string | null>(() => {
    const q = new URLSearchParams(window.location.search).get('tag');
    return q ? q.trim() : null;
  });
  const [activeCategory, setActiveCategory] = useState<PostCategory | null>(() => {
    const c = new URLSearchParams(window.location.search).get('category') as PostCategory | null;
    return c && POST_CATEGORIES.some((x) => x.value === c) ? c : null;
  });
  const [feedScope, setFeedScope] = useState<FeedScope>('explore');
  const [suggestedUsers, setSuggestedUsers] = useState<UserProfile[]>([]);
  const [followedMap, setFollowedMap] = useState<Record<string, boolean>>({});

  const [activeCommentsPostId, setActiveCommentsPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, PostComment[]>>({});
  const [commentsLoading, setCommentsLoading] = useState<Record<string, boolean>>({});
  const [openReplies, setOpenReplies] = useState<Record<string, boolean>>({});
  const [replies, setReplies] = useState<Record<string, PostComment[]>>({});
  const [repliesLoading, setRepliesLoading] = useState<Record<string, boolean>>({});

  const [sharingPost, setSharingPost] = useState<CommunityPost | null>(null);
  const [forwardList, setForwardList] = useState<Conversation[]>([]);
  const [forwardLoading, setForwardLoading] = useState(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlTag = params.get('tag');
    if (urlTag !== null) {
      setActiveTag(urlTag.trim() || null);
    }
  }, [location.search]);

  const loadFirstPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    setCursor(undefined);
    try {
      const params = new URLSearchParams(location.search);
      const specificPostId = params.get('post');
      if (specificPostId) {
        try {
          const post = await fetchPostById(specificPostId);
          setPosts(post ? [post] : []);
          setCursor(undefined);
        } catch {
          setPosts([]);
          setCursor(undefined);
          setError('Post not found or no longer available.');
        }
      } else {
        const { items, nextCursor } = await fetchFeed({
          limit: 20,
          tag: activeTag || undefined,
          category: activeCategory || undefined,
          scope: feedScope,
        });
        setPosts(items);
        setCursor(nextCursor);
      }
    } catch (err: any) {
      console.error('Error fetching feed:', err);
      setError('Failed to load posts: ' + (err?.message || 'Unknown error'));
      setPosts([]);
      setCursor(undefined);
    } finally {
      setLoading(false);
    }
  }, [activeTag, activeCategory, feedScope, location.search]);

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const { items, nextCursor } = await fetchFeed({
        limit: 20,
        cursor,
        tag: activeTag || undefined,
        category: activeCategory || undefined,
        scope: feedScope,
      });
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p._id));
        const unique = items.filter((p) => !seen.has(p._id));
        return [...prev, ...unique];
      });
      setCursor(nextCursor);
    } catch {
      // allow retry on next scroll
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, loadingMore, activeTag, activeCategory, feedScope]);

  useEffect(() => {
    if (!authLoading) {
      const timer = setTimeout(() => {
        void loadFirstPage();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [authLoading, loadFirstPage]);

  useEffect(() => {
    const hash = (location.hash || '').replace('#', '');
    if (!hash) return;
    const isComment = hash.startsWith('comment-');
    const isReply = hash.startsWith('reply-');

    if (isComment || isReply) {
      const id = hash.replace(/^comment-/, '').replace(/^reply-/, '');
      (async () => {
        try {
          const meta = await fetchCommentMeta(id);
          if (meta?.post) {
            setActiveCommentsPostId(meta.post);
            if (!comments[meta.post]) {
              setCommentsLoading((prev) => ({ ...prev, [meta.post]: true }));
              try {
                const list = await fetchComments(meta.post, 100);
                setComments((prev) => ({ ...prev, [meta.post]: list }));
              } finally {
                setCommentsLoading((prev) => ({ ...prev, [meta.post]: false }));
              }
            }
            if (isReply && meta.parent) {
              setOpenReplies((prev) => ({ ...prev, [meta.parent!]: true }));
              if (!replies[meta.parent]) {
                setRepliesLoading((prev) => ({ ...prev, [meta.parent!]: true }));
                try {
                  const r = await fetchReplies(meta.parent, 100);
                  setReplies((prev) => ({ ...prev, [meta.parent!]: r }));
                } finally {
                  setRepliesLoading((prev) => ({ ...prev, [meta.parent!]: false }));
                }
              }
            }
          }
        } catch {}
        window.setTimeout(() => {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
      })();
      return;
    }

    const t = window.setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 250);
    return () => window.clearTimeout(t);
  }, [location.hash, posts.length]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: '200px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  useEffect(() => {
    const unsub = subscribeCommunityStream({
      post_created: (post) => {
        if (feedScope === 'following') return;
        if (activeTag && !(post.tags || []).some((t) => t.toLowerCase() === activeTag.toLowerCase())) return;
        if (activeCategory && post.category !== activeCategory) return;
        setPosts((prev) => (prev.some((p) => p._id === post._id) ? prev : [post, ...prev]));
      },
      post_updated: (post) => {
        setPosts((prev) =>
          prev.map((p) =>
            p._id === post._id
              ? {
                  ...post,
                  likedByMe: p.likedByMe,
                  poll: post.poll
                    ? { ...post.poll, userVotedOptionIndex: p.poll?.userVotedOptionIndex }
                    : undefined,
                }
              : p
          )
        );
      },
      post_deleted: ({ postId }) => {
        setPosts((prev) => prev.filter((p) => p._id !== postId));
      },
      like_toggled: ({ postId, likesCount }) => {
        setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, likesCount } : p)));
      },
      poll_updated: ({ postId, poll }) => {
        setPosts((prev) =>
          prev.map((p) =>
            p._id === postId
              ? {
                  ...p,
                  poll: {
                    ...poll,
                    userVotedOptionIndex: p.poll?.userVotedOptionIndex ?? null,
                  },
                }
              : p
          )
        );
      },
      comment_created: ({ postId, comment }) => {
        let added = false;
        setComments((prev) => {
          const list = prev[postId] || [];
          if (list.some((c) => c._id === comment._id)) return prev;
          added = true;
          return { ...prev, [postId]: [...list, comment] };
        });
        if (added) {
          setPosts((prev) =>
            prev.map((p) => (p._id === postId ? { ...p, commentsCount: (p.commentsCount || 0) + 1 } : p))
          );
        }
      },
      comment_updated: ({ comment }) => {
        setComments((prev) => {
          const map = { ...prev };
          for (const k of Object.keys(map)) {
            map[k] = map[k].map((c) => (c._id === comment._id ? comment : c));
          }
          return map;
        });
      },
      comment_deleted: ({ commentId }) => {
        setComments((prev) => {
          const map = { ...prev };
          let changedPostId: string | null = null;
          for (const k of Object.keys(map)) {
            const before = map[k] || [];
            const after = before.filter((c) => c._id !== commentId);
            if (after.length !== before.length) {
              map[k] = after;
              changedPostId = k;
            }
          }
          if (changedPostId) {
            setPosts((prevP) =>
              prevP.map((p) =>
                p._id === changedPostId
                  ? { ...p, commentsCount: Math.max(0, (p.commentsCount || 0) - 1) }
                  : p
              )
            );
          }
          return map;
        });
      },
      reply_created: ({ commentId, reply }) => {
        setReplies((prev) => {
          const list = prev[commentId] || [];
          if (list.some((r) => r._id === reply._id)) return prev;
          return { ...prev, [commentId]: [...list, reply] };
        });
      },
      comment_like_toggled: ({ commentId, likesCount }) => {
        setComments((prev) => {
          const map = { ...prev };
          for (const k of Object.keys(map)) {
            map[k] = map[k].map((c) => (c._id === commentId ? { ...c, likesCount } : c));
          }
          return map;
        });
        setReplies((prev) => {
          const map = { ...prev };
          for (const k of Object.keys(map)) {
            map[k] = (map[k] || []).map((r) => (r._id === commentId ? { ...r, likesCount } : r));
          }
          return map;
        });
      },
    });
    return () => unsub();
  }, [activeTag, activeCategory, feedScope]);

  useEffect(() => {
    if (!user || feedScope !== 'following' || loading || posts.length > 0) return;
    void fetchSuggestedUsers(6)
      .then((list) => setSuggestedUsers(list))
      .catch(() => setSuggestedUsers([]));
  }, [user, feedScope, loading, posts.length]);

  const handleFollowSuggested = async (targetId: string) => {
    const prev = !!followedMap[targetId];
    setFollowedMap((m) => ({ ...m, [targetId]: !prev }));
    try {
      const res = await toggleFollowUser(targetId);
      setFollowedMap((m) => ({ ...m, [targetId]: res.following }));
      void loadFirstPage();
    } catch {
      setFollowedMap((m) => ({ ...m, [targetId]: prev }));
    }
  };

  const handleCreatePost = async (payload: CreatePostInput, imageFile: File | null): Promise<boolean> => {
    if (!user) {
      setError('Please sign in to create a post.');
      return false;
    }
    setPosting(true);
    setError(null);
    setSuccess(false);
    try {
      let created = await createCommunityPost(payload);
      if (imageFile) {
        try {
          created = await uploadPostImage(created._id, imageFile);
        } catch {
          setError('Post created, but image upload failed.');
        }
      }
      setPosts((prev) => (prev.some((p) => p._id === created._id) ? prev : [created, ...prev]));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      return true;
    } catch (err: any) {
      setError(err?.message || 'Failed to create post. Please try again.');
      return false;
    } finally {
      setPosting(false);
    }
  };

  const handleSaveEditPost = async (
    postId: string,
    payload: { content: string; tags: string[]; category: PostCategory; hasSpoiler: boolean; spoilerLabel: string }
  ) => {
    try {
      const updated = await updateCommunityPost(postId, payload);
      setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, ...updated } : p)));
    } catch {
      setError('Failed to update post.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await deleteCommunityPost(postId);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
    } catch {
      setError('Failed to delete post.');
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!user) {
      setError('Please sign in to like posts.');
      return;
    }
    let nextLiked = false;
    setPosts((prev) =>
      prev.map((post) => {
        if (post._id !== postId) return post;
        nextLiked = !post.likedByMe;
        return {
          ...post,
          likedByMe: nextLiked,
          likesCount: Math.max(0, (post.likesCount || 0) + (nextLiked ? 1 : -1)),
        };
      })
    );
    try {
      const result = await toggleLike(postId);
      setPosts((prev) =>
        prev.map((post) => (post._id === postId ? { ...post, likesCount: result.likesCount } : post))
      );
    } catch {
      setPosts((prev) =>
        prev.map((post) =>
          post._id === postId
            ? {
                ...post,
                likedByMe: !nextLiked,
                likesCount: Math.max(0, (post.likesCount || 0) + (!nextLiked ? 1 : -1)),
              }
            : post
        )
      );
      setError('Failed to toggle like.');
    }
  };

  const handleVotePoll = async (postId: string, optionIndex: number) => {
    if (!user) {
      setError('Please sign in to vote on polls.');
      return;
    }
    try {
      const res = await votePoll(postId, optionIndex);
      setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, poll: res.poll } : p)));
    } catch (err: any) {
      setError(err?.message || 'Failed to record vote.');
    }
  };

  const openCommentsFor = async (postId: string) => {
    setActiveCommentsPostId(postId);
    if (!comments[postId]) {
      setCommentsLoading((prev) => ({ ...prev, [postId]: true }));
      try {
        const data = await fetchComments(postId, 100);
        setComments((prev) => ({ ...prev, [postId]: data }));
      } catch {
        setError('Failed to load comments.');
      } finally {
        setCommentsLoading((prev) => ({ ...prev, [postId]: false }));
      }
    }
  };

  const handleCreateComment = async (postId: string, text: string): Promise<boolean> => {
    if (!user) {
      setError('Please sign in to comment.');
      return false;
    }
    try {
      const created = await createComment(postId, text);
      setComments((prev) => {
        const list = prev[postId] || [];
        return list.some((c) => c._id === created._id) ? prev : { ...prev, [postId]: [...list, created] };
      });
      setPosts((prev) =>
        prev.map((p) => (p._id === postId ? { ...p, commentsCount: (p.commentsCount || 0) + 1 } : p))
      );
      return true;
    } catch (err: any) {
      setError(err?.message || 'Failed to add comment.');
      return false;
    }
  };

  const handleUpdateComment = async (commentId: string, postId: string, text: string): Promise<boolean> => {
    try {
      const updated = await apiUpdateComment(commentId, text);
      setComments((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).map((c) => (c._id === commentId ? updated : c)),
      }));
      return true;
    } catch {
      setError('Failed to update comment.');
      return false;
    }
  };

  const handleDeleteComment = async (commentId: string, postId: string) => {
    try {
      await apiDeleteComment(commentId);
      setComments((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).filter((c) => c._id !== commentId),
      }));
      setPosts((prev) =>
        prev.map((p) =>
          p._id === postId ? { ...p, commentsCount: Math.max(0, (p.commentsCount || 0) - 1) } : p
        )
      );
    } catch {
      setError('Failed to delete comment.');
    }
  };

  const handleToggleReplies = async (commentId: string) => {
    const opening = !openReplies[commentId];
    setOpenReplies((prev) => ({ ...prev, [commentId]: opening }));
    if (opening && !replies[commentId]) {
      setRepliesLoading((prev) => ({ ...prev, [commentId]: true }));
      try {
        const data = await fetchReplies(commentId, 100);
        setReplies((prev) => ({ ...prev, [commentId]: data }));
      } catch {
        setError('Failed to load replies.');
      } finally {
        setRepliesLoading((prev) => ({ ...prev, [commentId]: false }));
      }
    }
  };

  const handleCreateReply = async (commentId: string, text: string): Promise<boolean> => {
    if (!user) {
      setError('Please sign in to reply.');
      return false;
    }
    try {
      const created = await createReply(commentId, text);
      setReplies((prev) => {
        const list = prev[commentId] || [];
        return list.some((r) => r._id === created._id) ? prev : { ...prev, [commentId]: [...list, created] };
      });
      return true;
    } catch {
      setError('Failed to add reply.');
      return false;
    }
  };

  const handleLikeComment = async (commentId: string) => {
    try {
      const { likesCount, liked } = await toggleCommentLike(commentId);
      setComments((prev) => {
        const map = { ...prev };
        for (const k of Object.keys(map)) {
          map[k] = map[k].map((c) => (c._id === commentId ? { ...c, likesCount, likedByMe: liked } : c));
        }
        return map;
      });
      setReplies((prev) => {
        const map = { ...prev };
        for (const k of Object.keys(map)) {
          map[k] = map[k].map((r) => (r._id === commentId ? { ...r, likesCount, likedByMe: liked } : r));
        }
        return map;
      });
    } catch {}
  };

  const handleShare = async (post: CommunityPost) => {
    setSharingPost(post);
    setForwardLoading(true);
    try {
      const list = await fetchConversations();
      setForwardList(list);
    } catch {
      setForwardList([]);
    } finally {
      setForwardLoading(false);
    }
  };

  const selectTag = (tag: string | null) => {
    setActiveTag(tag);
    if (location.search) navigate('/community', { replace: true });
  };

  const activeCommentsPost = activeCommentsPostId
    ? posts.find((p) => p._id === activeCommentsPostId) || null
    : null;

  if (authLoading) {
    return (
      <Layout>
        <LoadingState label="Loading community..." />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-[600px] mx-auto space-y-5 pb-12">
        <PageHeader
          title="Community"
          subtitle="Share drama thoughts, photos, polls, and recommendations."
        />

        {user ? (
          <PostComposer
            posting={posting}
            error={error}
            success={success}
            onClearError={() => setError(null)}
            onSubmit={handleCreatePost}
          />
        ) : (
          <div className="border border-gray-200 bg-gray-50 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-base text-gray-800">
              Sign in to create posts, vote in polls, or comment.
            </p>
            <Button variant="primary" size="sm" onClick={() => navigate('/login')}>
              Sign in
            </Button>
          </div>
        )}

        {user && (
          <Tabs
            items={SCOPE_TABS}
            value={feedScope}
            onChange={setFeedScope}
            ariaLabel="Feed scope"
          />
        )}

        {/* Category Filters */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            onClick={() => setActiveCategory(null)}
            aria-pressed={activeCategory === null}
            className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-sm font-medium shrink-0 border transition-colors ${
              activeCategory === null
                ? 'bg-gray-900 text-white border-gray-900'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            All
          </button>
          {POST_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.value;
            const Icon = cat.icon;
            return (
              <button
                key={cat.value}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveCategory(active ? null : cat.value)}
                className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium shrink-0 border transition-colors ${
                  active
                    ? 'bg-rose text-white border-rose'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                <Icon size={15} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tag Banner */}
        {activeTag && (
          <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-rose-tint border border-rose/20 text-sm">
            <div className="flex items-center gap-2 text-gray-900 font-medium">
              <Tag size={15} className="text-rose" />
              <span>
                Showing <span className="font-semibold">#{activeTag}</span>
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={() => selectTag(null)}>
              <X size={14} /> Clear
            </Button>
          </div>
        )}

        {/* Centred Instagram-Style Feed */}
        {loading ? (
          <LoadingState label="Loading posts..." />
        ) : error && posts.length === 0 ? (
          <ErrorState message={error} onRetry={() => void loadFirstPage()} />
        ) : posts.length === 0 ? (
          <div className="space-y-6">
            <EmptyState
              icon={feedScope === 'following' ? <Users size={20} /> : <MessageCircle size={20} />}
              title={
                feedScope === 'following'
                  ? 'Your Following feed is empty'
                  : 'No posts yet'
              }
              description={
                feedScope === 'following'
                  ? 'Follow people below to see their posts here.'
                  : activeTag || activeCategory
                  ? 'Try clearing your filter or create the first post here.'
                  : 'Be the first to share something.'
              }
              action={
                feedScope === 'following' ? (
                  <Button variant="outline" onClick={() => setFeedScope('explore')}>
                    Switch to Explore
                  </Button>
                ) : activeTag || activeCategory ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setActiveCategory(null);
                      selectTag(null);
                    }}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />

            {feedScope === 'following' && suggestedUsers.length > 0 && (
              <section aria-labelledby="suggested-fans-heading" className="space-y-2">
                <h2 id="suggested-fans-heading" className="text-base font-semibold text-gray-900 pb-1 border-b border-gray-200">
                  Suggested fans to follow
                </h2>
                <div>
                  {suggestedUsers.map((u) => {
                    const name = u.profile?.fullName || u.username;
                    const isFollowed = !!followedMap[u._id];
                    return (
                      <ListRow
                        key={u._id}
                        meta={`@${u.username}`}
                        title={
                          <button
                            type="button"
                            onClick={() => navigate(`/profile/${u.username}`)}
                            className="hover:text-rose transition-colors text-left"
                          >
                            {name}
                          </button>
                        }
                        leading={
                          u.profile?.avatar ? (
                            <img
                              src={resolveMediaUrl(u.profile.avatar)}
                              alt={`${name} avatar`}
                              className="w-10 h-10 rounded-full object-cover border border-gray-200"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center font-semibold text-sm">
                              {name[0]?.toUpperCase() || 'U'}
                            </div>
                          )
                        }
                        trailing={
                          <Button
                            type="button"
                            variant={isFollowed ? 'outline' : 'primary'}
                            size="sm"
                            onClick={() => void handleFollowSuggested(u._id)}
                          >
                            {isFollowed ? <UserCheck size={14} /> : <UserPlus size={14} />}
                            {isFollowed ? 'Following' : 'Follow'}
                          </Button>
                        }
                      />
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                currentUserId={user?._id}
                onNavigateProfile={(idOrUser) => navigate(`/profile/${idOrUser}`)}
                onTagClick={(tag) => selectTag(tag)}
                onToggleLike={handleToggleLike}
                onOpenComments={(id) => void openCommentsFor(id)}
                onShare={(p) => void handleShare(p)}
                onSaveEdit={handleSaveEditPost}
                onDelete={handleDeletePost}
                onVotePoll={handleVotePoll}
              />
            ))}
          </div>
        )}

        <div ref={sentinelRef} className="h-8" />
        {loadingMore && (
          <div className="flex justify-center py-4 text-sm text-gray-500">Loading more posts...</div>
        )}
      </div>

      {activeCommentsPost && (
        <CommentModal
          post={activeCommentsPost}
          currentUserId={user?._id}
          comments={comments[activeCommentsPost._id] || []}
          commentsLoading={!!commentsLoading[activeCommentsPost._id]}
          replies={replies}
          repliesLoading={repliesLoading}
          openReplies={openReplies}
          onClose={() => setActiveCommentsPostId(null)}
          onNavigateProfile={(idOrUser) => {
            setActiveCommentsPostId(null);
            navigate(`/profile/${idOrUser}`);
          }}
          onTagClick={(tag) => {
            setActiveCommentsPostId(null);
            selectTag(tag);
          }}
          onCreateComment={handleCreateComment}
          onUpdateComment={handleUpdateComment}
          onDeleteComment={handleDeleteComment}
          onToggleReplies={handleToggleReplies}
          onCreateReply={handleCreateReply}
          onLikeComment={handleLikeComment}
        />
      )}

      {sharingPost && (
        <SharePostModal
          post={sharingPost}
          conversations={forwardList}
          loading={forwardLoading}
          onClose={() => setSharingPost(null)}
        />
      )}
    </Layout>
  );
}
