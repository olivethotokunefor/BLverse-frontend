import React, { useState, useEffect } from 'react';
import { Heart, MessageCircle, BookOpen, Plus, Share2, Star } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchStoriesFeed,
  createStory,
  type Story,
  toggleStoryLike,
  fetchStoryComments,
  createStoryComment,
  fetchStoryReplies,
  createStoryReply,
  type StoryComment,
  type StoryFeedCursor,
  toggleStoryFavorite,
} from '../api/stories';
import { fetchConversations, sendText, type Conversation } from '../api/messages';
import { connectSocket, onSocket } from '../realtime/socket';

type StoryWithAuthor = Story;

export default function FanfictionNew() {
  const [stories, setStories] = useState<StoryWithAuthor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newStory, setNewStory] = useState({
    title: '',
    content: '',
    category: '',
    tags: '',
  });
  const { user } = useAuth();

  // Share modal
  const [shareOpen, setShareOpen] = useState(false);
  const [sharingStory, setSharingStory] = useState<StoryWithAuthor | null>(null);
  const [forwardList, setForwardList] = useState<Conversation[]>([]);
  const [forwardLoading, setForwardLoading] = useState(false);

  // Comments & replies state
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [comments, setComments] = useState<Record<string, StoryComment[]>>({});
  const [commentsLoading, setCommentsLoading] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [openReplies, setOpenReplies] = useState<Record<string, boolean>>({});
  const [replies, setReplies] = useState<Record<string, StoryComment[]>>({});
  const [repliesLoading, setRepliesLoading] = useState<Record<string, boolean>>({});
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});

  // Feed state
  const [cursor, setCursor] = useState<StoryFeedCursor>(undefined);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeTag] = useState<string | null>(null);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetchStoriesList();
  }, [activeTag]);

  const fetchStoriesList = async () => {
    try {
      const { items, nextCursor } = await fetchStoriesFeed({ limit: 20, tag: activeTag || undefined });
      setStories(items as StoryWithAuthor[]);
      setCursor(nextCursor);
    } catch (error) {
      console.error('Error fetching stories:', error);
      setStories([]);
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const { items, nextCursor } = await fetchStoriesFeed({ limit: 20, cursor, tag: activeTag || undefined });
      setStories((prev) => [...prev, ...(items as StoryWithAuthor[])]);
      setCursor(nextCursor);
    } catch {}
    finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) void loadMore();
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, loadingMore, sentinelRef.current]);

  // Realtime story updates
  useEffect(() => {
    connectSocket();
    const offCreated = onSocket('story_created', (post: any) => {
      if (activeTag && !(post.tags || []).includes(activeTag)) return;
      setStories((prev) => [post as StoryWithAuthor, ...prev]);
    });
    const offUpdated = onSocket('story_updated', (post: any) => {
      setStories((prev) => prev.map((p) => (p._id === post._id ? (post as StoryWithAuthor) : p)));
    });
    const offDeleted = onSocket('story_deleted', ({ storyId }: any) => {
      setStories((prev) => prev.filter((p) => p._id !== storyId));
    });
    const offLike = onSocket('story_like_toggled', ({ storyId, likesCount }: any) => {
      setStories((prev) => prev.map((p) => (p._id === storyId ? { ...p, likesCount } as StoryWithAuthor : p)));
    });
    return () => { offCreated(); offUpdated(); offDeleted(); offLike(); };
  }, [activeTag]);

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const tags = newStory.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      await createStory({
        title: newStory.title.trim(),
        content: newStory.content.trim(),
        category: newStory.category.trim(),
        tags,
      });

      setShowCreateModal(false);
      setNewStory({ title: '', content: '', category: '', tags: '' });
      await fetchStoriesList();
    } catch (error) {
      console.error('Error creating story:', error);
    }
  };

  const handleLike = async (storyId: string) => {
    try {
      const res = await toggleStoryLike(storyId);
      setStories((prev) => prev.map((s) => (s._id === storyId ? { ...s, likesCount: res.likesCount } : s)));
    } catch {}
  };

  const handleFavorite = async (storyId: string) => {
    try { await toggleStoryFavorite(storyId); } catch {}
  };

  const toggleComments = async (storyId: string) => {
    setOpenComments((prev) => ({ ...prev, [storyId]: !prev[storyId] }));
    if (!openComments[storyId] && !comments[storyId]) {
      setCommentsLoading((prev) => ({ ...prev, [storyId]: true }));
      try {
        const data = await fetchStoryComments(storyId, 100);
        setComments((prev) => ({ ...prev, [storyId]: data }));
      } finally {
        setCommentsLoading((prev) => ({ ...prev, [storyId]: false }));
      }
    }
  };

  const submitComment = async (storyId: string) => {
    const text = (commentInputs[storyId] || '').trim();
    if (!text) return;
    try {
      const c = await createStoryComment(storyId, text);
      setComments((prev) => ({ ...prev, [storyId]: [...(prev[storyId] || []), c] }));
      setCommentInputs((prev) => ({ ...prev, [storyId]: '' }));
    } catch {}
  };

  const toggleRepliesOpen = async (commentId: string) => {
    setOpenReplies((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
    if (!openReplies[commentId] && !replies[commentId]) {
      setRepliesLoading((prev) => ({ ...prev, [commentId]: true }));
      try {
        const data = await fetchStoryReplies(commentId, 50);
        setReplies((prev) => ({ ...prev, [commentId]: data }));
      } finally {
        setRepliesLoading((prev) => ({ ...prev, [commentId]: false }));
      }
    }
  };

  const submitReply = async (commentId: string) => {
    const text = (replyInputs[commentId] || '').trim();
    if (!text) return;
    try {
      const r = await createStoryReply(commentId, text);
      setReplies((prev) => ({ ...prev, [commentId]: [...(prev[commentId] || []), r] }));
      setReplyInputs((prev) => ({ ...prev, [commentId]: '' }));
    } catch {}
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-green-500 bg-clip-text text-transparent">
              Fanfiction & Stories
            </h1>
            <p className="text-gray-600">Read and write BL stories created by fans</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-teal-500 to-green-500 text-white rounded-full font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
          >
            <Plus size={20} />
            <span className="hidden sm:inline">Write Story</span>
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stories.map((story, index) => (
            <div
              key={story._id}
              id={`story-${story._id}`}
              className="bg-white rounded-2xl shadow-lg p-6 space-y-4 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2"
              style={{
                animationDelay: `${index * 100}ms`,
                transform: `rotate(${Math.random() * 2 - 1}deg)`,
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-r from-teal-500 to-green-500 flex items-center justify-center text-white font-bold">
                  <BookOpen size={20} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-800">{story.author?.username || 'Anonymous'}</p>
                  <p className="text-sm text-gray-500">{story.category}</p>
                </div>
              </div>

              <h3 className="text-xl font-bold text-gray-800 line-clamp-2">
                {story.title}
              </h3>

              <p className="text-gray-600 line-clamp-4">
                {story.content}
              </p>

              {story.tags && story.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {story.tags.slice(0, 3).map((tag, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 bg-teal-100 text-teal-700 rounded-full text-xs font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-4 pt-4 border-t border-gray-100">
                <button
                  onClick={() => handleLike(story._id)}
                  className="flex items-center gap-2 text-gray-600 hover:text-pink-500 transition-colors"
                >
                  <Heart size={18} />
                  <span className="text-sm font-medium">{story.likesCount || 0}</span>
                </button>
                <button onClick={() => toggleComments(story._id)} className="flex items-center gap-2 text-gray-600 hover:text-blue-500 transition-colors">
                  <MessageCircle size={18} />
                  <span className="text-sm font-medium">{openComments[story._id] ? 'Hide' : 'Comment'}</span>
                </button>
                <button onClick={() => handleFavorite(story._id)} className="flex items-center gap-2 text-gray-600 hover:text-amber-600 transition-colors">
                  <Star size={18} />
                  <span className="text-sm font-medium">Favorite</span>
                </button>
                <button
                  onClick={async () => {
                    setSharingStory(story);
                    setShareOpen(true);
                    setForwardLoading(true);
                    try { const list = await fetchConversations(); setForwardList(list); } catch { setForwardList([]); } finally { setForwardLoading(false); }
                  }}
                  className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors"
                >
                  <Share2 size={18} />
                  <span className="text-sm font-medium">Share</span>
                </button>
              </div>

              {openComments[story._id] && (
                <div className="mt-4 border-t border-gray-100 pt-4 space-y-3">
                  {commentsLoading[story._id] ? (
                    <p className="text-sm text-gray-500">Loading comments...</p>
                  ) : (
                    <div className="space-y-3">
                      {(comments[story._id] || []).map((c) => (
                        <div key={c._id} className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-semibold">
                            {c.user.username?.[0]?.toUpperCase() || 'U'}
                          </div>
                          <div className="bg-gray-50 rounded-lg px-3 py-2 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="text-sm font-semibold text-gray-700">{c.user.username}</div>
                              <div className="text-[11px] text-gray-400">{new Date(c.createdAt).toLocaleString()}</div>
                            </div>
                            <div className="text-sm text-gray-700 whitespace-pre-wrap">{c.content}</div>
                            <div className="mt-2">
                              <button onClick={() => toggleRepliesOpen(c._id)} className="text-xs text-blue-600 hover:underline">
                                {openReplies[c._id] ? 'Hide replies' : 'View replies'}
                              </button>
                              {openReplies[c._id] && (
                                <div className="mt-2 space-y-2">
                                  {repliesLoading[c._id] ? (
                                    <p className="text-xs text-gray-500">Loading replies...</p>
                                  ) : (
                                    (replies[c._id] || []).map((r) => (
                                      <div key={r._id} className="ml-6 bg-white rounded px-3 py-2 border">
                                        <div className="flex items-center justify-between">
                                          <div className="text-xs font-semibold text-gray-700">{r.user.username}</div>
                                          <div className="text-[10px] text-gray-400">{new Date(r.createdAt).toLocaleString()}</div>
                                        </div>
                                        <div className="text-xs text-gray-700 whitespace-pre-wrap">{r.content}</div>
                                      </div>
                                    ))
                                  )}
                                  <div className="ml-6 flex items-center gap-2">
                                    <input
                                      type="text"
                                      value={replyInputs[c._id] || ''}
                                      onChange={(e) => setReplyInputs((prev) => ({ ...prev, [c._id]: e.target.value }))}
                                      placeholder="Write a reply..."
                                      className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none"
                                    />
                                    <button onClick={() => submitReply(c._id)} className="px-3 py-1 bg-blue-600 text-white rounded text-xs">Reply</button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                      {(comments[story._id] || []).length === 0 && (
                        <p className="text-sm text-gray-400">No comments yet</p>
                      )}
                    </div>
                  )}
                  {user && (
                    <div className="flex items-center gap-2 mt-2">
                      <input
                        type="text"
                        value={commentInputs[story._id] || ''}
                        onChange={(e) => setCommentInputs((prev) => ({ ...prev, [story._id]: e.target.value }))}
                        placeholder="Write a comment..."
                        className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none"
                      />
                      <button onClick={() => submitComment(story._id)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">Send</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {stories.length === 0 && (
          <div className="text-center py-12">
            <BookOpen size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 text-lg">No stories yet. Be the first to write one!</p>
          </div>
        )}

        {/* Infinite scroll sentinel */}
        <div ref={sentinelRef} className="h-8" />
        {loadingMore && (
          <div className="flex justify-center py-4 text-sm text-gray-500">Loading more...</div>
        )}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-3xl font-bold text-gray-800">Write Your Story</h2>
            <form onSubmit={handleCreateStory} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title
                </label>
                <input
                  type="text"
                  value={newStory.title}
                  onChange={(e) => setNewStory({ ...newStory, title: e.target.value })}
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <input
                  type="text"
                  value={newStory.category}
                  onChange={(e) => setNewStory({ ...newStory, category: e.target.value })}
                  placeholder="e.g., Romance, Angst, Fluff"
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Story
                </label>
                <textarea
                  value={newStory.content}
                  onChange={(e) => setNewStory({ ...newStory, content: e.target.value })}
                  className="w-full p-3 border border-gray-300 rounded-xl resize-none focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none"
                  rows={10}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={newStory.tags}
                  onChange={(e) => setNewStory({ ...newStory, tags: e.target.value })}
                  placeholder="romance, fluff, happy ending"
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-gradient-to-r from-teal-500 to-green-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
                >
                  Publish Story
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {shareOpen && sharingStory && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShareOpen(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <div className="font-semibold text-sm">Share story</div>
              <button className="text-gray-500" onClick={() => setShareOpen(false)}>×</button>
            </div>
            <div className="p-4 space-y-3">
              <button
                className="w-full px-3 py-2 rounded-md border hover:bg-gray-50 text-sm text-gray-700"
                onClick={async () => {
                  const url = `${window.location.origin}/fanfiction#story-${sharingStory._id}`;
                  try { await navigator.clipboard.writeText(url); } catch {}
                }}
              >Copy link</button>
              <div className="text-xs text-gray-500">Share to chat</div>
              <div className="max-h-64 overflow-auto border rounded-md">
                {forwardLoading ? (
                  <div className="py-8 text-center text-gray-500 text-sm">Loading chats…</div>
                ) : (
                  <ul className="divide-y">
                    {forwardList.map((c) => (
                      <li key={c.id}>
                        <button
                          className="w-full px-3 py-2 flex items-center gap-3 hover:bg-gray-50"
                          onClick={async () => {
                            const to = c.otherUser?._id; if (!to) return;
                            const url = `${window.location.origin}/fanfiction#story-${sharingStory._id}`;
                            try { await sendText(to, url); setShareOpen(false); setSharingStory(null); } catch {}
                          }}
                        >
                          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 text-white text-xs font-semibold flex items-center justify-center">
                            {(c.otherUser?.profile?.fullName || c.otherUser?.username || 'U')[0]?.toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0 text-left">
                            <div className="text-sm font-medium truncate">{c.otherUser?.profile?.fullName || c.otherUser?.username || 'Unknown'}</div>
                            <div className="text-[11px] text-gray-500 truncate">{c.lastMessage}</div>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
