import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Heart, MessageCircle, Image as ImageIcon, Pencil, Trash2, Share2 } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchFeed,
  createCommunityPost,
  toggleLike,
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
  type CommunityPost,
  type PostComment,
  type FeedCursor,
  toggleCommentLike,
} from '../api/community';
import { resolveMediaUrl } from '../utils/media';
import { fetchConversations, type Conversation } from '../api/messages';
import { searchUsers, type UserProfile } from '../api/users';

type PostWithProfile = CommunityPost & {
  user: CommunityPost['user'];
};

export default function Community() {
  const [posts, setPosts] = useState<PostWithProfile[]>([]);
  const [newPost, setNewPost] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [comments, setComments] = useState<Record<string, PostComment[]>>({});
  const [commentsLoading, setCommentsLoading] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [editingPosts, setEditingPosts] = useState<Record<string, { content: string; tags: string }>>({});
  const [editingComments, setEditingComments] = useState<Record<string, string>>({});
  const [cursor, setCursor] = useState<FeedCursor>(undefined);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [openReplies, setOpenReplies] = useState<Record<string, boolean>>({});
  const [replies, setReplies] = useState<Record<string, PostComment[]>>({});
  const [repliesLoading, setRepliesLoading] = useState<Record<string, boolean>>({});
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);

  const [shareOpen, setShareOpen] = useState(false);
  const [sharingPost, setSharingPost] = useState<PostWithProfile | null>(null);
  const [forwardList, setForwardList] = useState<Conversation[]>([]);
  const [forwardLoading, setForwardLoading] = useState(false);

  const [mentionOpen, setMentionOpen] = useState<null | { mode: 'comment' | 'reply'; id: string }>(null);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionResults, setMentionResults] = useState<UserProfile[]>([]);
  const [mentionLoading, setMentionLoading] = useState(false);
  const [mentionIndex, setMentionIndex] = useState(0);
  const mentionTimerRef = React.useRef<number | null>(null);

  const postTextareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const postCaretRef = React.useRef<number>(0);
  const insertIntoPost = (symbol: '@' | '#') => {
    const ta = postTextareaRef.current;
    const pos =
      ta && typeof ta.selectionStart === 'number' ? ta.selectionStart : postCaretRef.current || newPost.length;
    const before = newPost.slice(0, pos);
    const after = newPost.slice(pos);
    const needsSpace = before.length > 0 && !/\s$/.test(before);
    const next = `${before}${needsSpace ? ' ' : ''}${symbol}${after}`;
    setNewPost(next);
    window.setTimeout(() => {
      const t = postTextareaRef.current;
      if (!t) return;
      const newPos = pos + (needsSpace ? 1 : 0) + 1;
      try {
        t.setSelectionRange(newPos, newPos);
        t.focus();
      } catch {}
    }, 0);
  };
  const insertIntoEdit = (postId: string, symbol: '@' | '#') => {
    setEditingPosts((prev) => {
      const cur = prev[postId];
      if (!cur) return prev;
      const needsSpace = cur.content.length > 0 && !/\s/.test(cur.content);
      return { ...prev, [postId]: { ...cur, content: `${cur.content}${needsSpace ? ' ' : ''}${symbol}` } };
    });
  };

  const timeAgo = React.useCallback((iso: string) => {
    const d = new Date(iso);
    const diff = Math.max(0, Date.now() - d.getTime());
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
    return d.toLocaleDateString();
  }, []);

  const loadFirstPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams(location.search);
      const specificPostId = params.get('post');
      if (specificPostId) {
        try {
          const { items } = await fetchFeed({ limit: 200, tag: activeTag || undefined } as any);
          const found = (items as PostWithProfile[]).find((p) => p._id === specificPostId);
          if (found) {
            setPosts([found]);
            setCursor(undefined);
          } else {
            try {
              const post = await fetchPostById(specificPostId);
              setPosts(post ? [post as any as PostWithProfile] : []);
              setCursor(undefined);
            } catch {
              setPosts([]);
              setCursor(undefined);
              setError('Post not found or no longer available.');
            }
          }
        } catch {
          try {
            const post = await fetchPostById(specificPostId);
            setPosts(post ? [post as any as PostWithProfile] : []);
            setCursor(undefined);
          } catch {
            setPosts([]);
            setCursor(undefined);
            setError('Post not found or no longer available.');
          }
        }
      } else {
        const { items, nextCursor } = await fetchFeed({ limit: 20, tag: activeTag || undefined });
        setPosts(items as PostWithProfile[]);
        setCursor(nextCursor);
      }
    } catch (err: any) {
      console.error('❌ Error fetching feed:', err);
      setError('Failed to load posts: ' + (err?.message || 'Unknown error'));
      setPosts([]);
      setCursor(undefined);
    } finally {
      setLoading(false);
    }
  }, [activeTag, location.search]);

  const loadMore = useCallback(async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const { items, nextCursor } = await fetchFeed({ limit: 20, cursor, tag: activeTag || undefined });
      setPosts((prev) => [...prev, ...(items as PostWithProfile[])]);
      setCursor(nextCursor);
    } catch {
      // swallow; user can scroll again
    } finally {
      setLoadingMore(false);
    }
  }, [cursor, loadingMore, activeTag]);

  useEffect(() => {
    if (!authLoading) {
      const timer = setTimeout(() => {
        void loadFirstPage();
      }, 100);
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
            setOpenComments((prev) => ({ ...prev, [meta.post]: true }));
            if (!comments[meta.post]) {
              try {
                setCommentsLoading((prev) => ({ ...prev, [meta.post]: true }));
                const list = await fetchComments(meta.post, 100);
                setComments((prev) => ({ ...prev, [meta.post]: list }));
              } finally {
                setCommentsLoading((prev) => ({ ...prev, [meta.post]: false }));
              }
            }
            if (isReply && meta.parent) {
              setOpenReplies((prev) => ({ ...prev, [meta.parent!]: true }));
              if (!replies[meta.parent]) {
                try {
                  setRepliesLoading((prev) => ({ ...prev, [meta.parent!]: true }));
                  const r = await fetchReplies(meta.parent, 100);
                  setReplies((prev) => ({ ...prev, [meta.parent!]: r }));
                } finally {
                  setRepliesLoading((prev) => ({ ...prev, [meta.parent!]: false }));
                }
              }
            }
          }
        } catch {}
        const t2 = window.setTimeout(() => {
          const el = document.getElementById(hash);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
        return () => window.clearTimeout(t2);
      })();
      return;
    }
    const t = window.setTimeout(() => {
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [location.hash, posts.length, comments, replies]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            void loadMore();
          }
        }
      },
      { rootMargin: '200px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, sentinelRef]);

  // SSE live updates + keep commentsCount in sync automatically
  useEffect(() => {
    const unsub = subscribeCommunityStream({
      post_created: (post) => {
        if (activeTag && !(post.tags || []).includes(activeTag)) return;
        setPosts((prev) => [post as any as PostWithProfile, ...prev]);
      },
      post_updated: (post) => {
        setPosts((prev) => prev.map((p) => (p._id === (post as any)._id ? (post as any) : p)));
      },
      post_deleted: ({ postId }) => {
        setPosts((prev) => prev.filter((p) => p._id !== postId));
      },
      like_toggled: ({ postId, likesCount }) => {
        setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, likesCount } : p)));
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
          setPosts((prevP) =>
            prevP.map((p) => (p._id === postId ? { ...p, commentsCount: (p.commentsCount || 0) + 1 } : p))
          );
        }
      },
      comment_updated: ({ comment }) => {
        setComments((prev) => {
          const map = { ...prev } as Record<string, PostComment[]>;
          for (const k of Object.keys(map))
            map[k] = map[k].map((c) => ((c._id === (comment as any)._id ? (comment as any) : c) as PostComment));
          return map;
        });
      },
      comment_deleted: ({ commentId }) => {
        setComments((prev) => {
          const map = { ...prev } as Record<string, PostComment[]>;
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
          const map = { ...prev } as Record<string, PostComment[]>;
          for (const k of Object.keys(map))
            map[k] = map[k].map((c) => (c._id === commentId ? ({ ...c, likesCount } as any) : c));
          return map;
        });
        setReplies((prev) => {
          const out = { ...prev } as Record<string, PostComment[]>;
          for (const pid of Object.keys(out))
            out[pid] = (out[pid] || []).map((r) => (r._id === commentId ? ({ ...r, likesCount } as any) : r));
          return out;
        });
      },
    });
    return () => unsub();
  }, [activeTag]);

  const renderWithMentions = useCallback(
    (text: string) => {
      const parts: React.ReactNode[] = [];
      const regex = /(^|\s)([@#])([a-zA-Z0-9_]{2,30})\b/g;
      let last = 0;
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const start = m.index + m[1].length;
        if (start > last) parts.push(text.slice(last, start));
        const symbol = m[2];
        const token = m[3];
        if (symbol === '@') {
          parts.push(
            <button
              key={`${start}-m`}
              className="text-blue-600 hover:underline font-medium"
              onClick={() => navigate(`/profile/${token}`)}
            >
              @{token}
            </button>
          );
        } else {
          parts.push(
            <button
              key={`${start}-t`}
              className="text-blue-600 hover:underline font-medium"
              onClick={() => {
                setActiveTag(token);
                void loadFirstPage();
              }}
              title={`View #${token}`}
            >
              #{token}
            </button>
          );
        }
        last = start + 1 + token.length;
      }
      if (last < text.length) parts.push(text.slice(last));
      return <span className="whitespace-pre-wrap">{parts}</span>;
    },
    [navigate, loadFirstPage]
  );

  const parseMentionAtCaret = (val: string, caret: number) => {
    const left = val.slice(0, caret);
    const at = left.lastIndexOf('@');
    if (at === -1) return null;
    const before = at > 0 ? left[at - 1] : ' ';
    if (before && !/\s/.test(before)) return null;
    const frag = left.slice(at + 1);
    if (!/^[a-zA-Z0-9_]{0,20}$/.test(frag)) return null;
    return { query: frag };
  };

  const likeAComment = async (commentId: string) => {
    try {
      const { likesCount, liked } = await toggleCommentLike(commentId);
      setComments((prev) => {
        const map = { ...prev } as Record<string, PostComment[]>;
        for (const k of Object.keys(map))
          map[k] = map[k].map((c) => (c._id === commentId ? ({ ...c, likesCount, likedByMe: liked } as any) : c));
        return map;
      });
      setReplies((prev) => {
        const copy = { ...prev } as Record<string, PostComment[]>;
        for (const k of Object.keys(copy))
          copy[k] = copy[k].map((r) => (r._id === commentId ? ({ ...r, likesCount, likedByMe: liked } as any) : r));
        return copy;
      });
    } catch {}
  };

  const onCommentChange = (postId: string, v: string, caret: number) => {
    setCommentInputs((prev) => ({ ...prev, [postId]: v }));
    const parsed = parseMentionAtCaret(v, caret);
    if (!parsed) {
      setMentionOpen(null);
      setMentionQuery('');
      setMentionResults([]);
      setMentionIndex(0);
      return;
    }
    setMentionOpen({ mode: 'comment', id: postId });
    setMentionQuery(parsed.query);
    setMentionIndex(0);
  };

  const onReplyChange = (commentId: string, v: string, caret: number) => {
    setReplyInputs((prev) => ({ ...prev, [commentId]: v }));
    const parsed = parseMentionAtCaret(v, caret);
    if (!parsed) {
      setMentionOpen(null);
      setMentionQuery('');
      setMentionResults([]);
      setMentionIndex(0);
      return;
    }
    setMentionOpen({ mode: 'reply', id: commentId });
    setMentionQuery(parsed.query);
    setMentionIndex(0);
  };

  const insertMention = (ctx: { mode: 'comment' | 'reply'; id: string }, username: string) => {
    if (ctx.mode === 'comment') {
      setCommentInputs((prev) => {
        const cur = prev[ctx.id] || '';
        const at = cur.lastIndexOf(`@${mentionQuery}`);
        if (at === -1) return prev;
        const before = at > 0 ? cur[at - 1] : ' ';
        if (before && !/\s/.test(before)) return prev;
        const head = cur.slice(0, at);
        const tail = cur.slice(at + 1 + mentionQuery.length);
        const spacer = tail.startsWith(' ') ? '' : ' ';
        return { ...prev, [ctx.id]: `${head}@${username}${spacer}${tail}` };
      });
    } else {
      setReplyInputs((prev) => {
        const cur = prev[ctx.id] || '';
        const at = cur.lastIndexOf(`@${mentionQuery}`);
        if (at === -1) return prev;
        const before = at > 0 ? cur[at - 1] : ' ';
        if (before && !/\s/.test(before)) return prev;
        const head = cur.slice(0, at);
        const tail = cur.slice(at + 1 + mentionQuery.length);
        const spacer = tail.startsWith(' ') ? '' : ' ';
        return { ...prev, [ctx.id]: `${head}@${username}${spacer}${tail}` };
      });
    }
    setMentionOpen(null);
    setMentionResults([]);
    setMentionQuery('');
    setMentionIndex(0);
  };

  useEffect(() => {
    if (!mentionOpen) return;
    if (mentionTimerRef.current) window.clearTimeout(mentionTimerRef.current);
    const q = mentionQuery.trim();
    if (!q) {
      setMentionResults([]);
      setMentionLoading(false);
      return;
    }
    mentionTimerRef.current = window.setTimeout(() => {
      setMentionLoading(true);
      void searchUsers(q)
        .then((res) => setMentionResults(Array.isArray(res) ? res : []))
        .catch(() => setMentionResults([]))
        .finally(() => setMentionLoading(false));
    }, 180);
    return () => {
      if (mentionTimerRef.current) window.clearTimeout(mentionTimerRef.current);
    };
  }, [mentionOpen, mentionQuery]);

  const extractHashtags = useCallback((text: string) => {
    const re = /(^|\s)#([a-zA-Z0-9_]{2,30})\b/g;
    const out = new Set<string>();
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) out.add(m[2]);
    return Array.from(out);
  }, []);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.trim() || !user) {
      setError('Please enter some content for your post.');
      return;
    }

    setPosting(true);
    setError(null);
    setSuccess(false);

    try {
      const tags = extractHashtags(newPost);

      const created = await createCommunityPost({
        content: newPost.trim(),
        tags,
      });

      setPosts((prev) => [{ ...(created as any), user: created.user }, ...prev]);

      if (selectedImage) {
        try {
          const updated = await uploadPostImage(created._id, selectedImage);
          setPosts((prev) => prev.map((p) => (p._id === updated._id ? (updated as any) : p)));
        } catch (e) {
          console.error('Image upload failed', e);
          setError('Failed to upload image. Post created without image.');
        }
      }

      setNewPost('');
      setSelectedImage(null);
      setImagePreview(null);
      setSuccess(true);

      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Error creating post:', err);
      if (!error) {
        setError('Failed to create post. Please try again.');
      }
    } finally {
      setPosting(false);
    }
  };

  const startEditPost = (post: PostWithProfile) => {
    setEditingPosts((prev) => ({
      ...prev,
      [post._id]: { content: post.content, tags: (post.tags || []).join(', ') },
    }));
  };

  const saveEditPost = async (postId: string) => {
    const state = editingPosts[postId];
    if (!state) return;
    try {
      const tags = extractHashtags(state.content);
      const updated = await updateCommunityPost(postId, { content: state.content, tags });
      setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, ...updated } : p)) as PostWithProfile[]);
      setEditingPosts((prev) => {
        const next = { ...prev } as Record<string, { content: string; tags: string }>;
        delete next[postId];
        return next;
      });
    } catch {
      setError('Failed to update post.');
    }
  };

  const cancelEditPost = (postId: string) => {
    setEditingPosts((prev) => {
      const next = { ...prev } as Record<string, { content: string; tags: string }>;
      delete next[postId];
      return next;
    });
  };

  const removePost = async (postId: string) => {
    try {
      await deleteCommunityPost(postId);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
    } catch {
      setError('Failed to delete post.');
    }
  };

  const saveEditComment = async (commentId: string, postId: string) => {
    const text = (editingComments[commentId] || '').trim();
    if (!text) return;
    try {
      const updated = await apiUpdateComment(commentId, text);
      setComments((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).map((c) => (c._id === commentId ? updated : c)),
      }));
      setEditingComments((prev) => {
        const next = { ...prev } as Record<string, string>;
        delete next[commentId];
        return next;
      });
    } catch {
      setError('Failed to update comment.');
    }
  };

  const removeComment = async (commentId: string, postId: string) => {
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

  const toggleComments = async (postId: string) => {
    setOpenComments((prev) => ({ ...prev, [postId]: !prev[postId] }));
    const opening = !openComments[postId];
    if (opening && !comments[postId]) {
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

  const submitComment = async (postId: string) => {
    if (!user) {
      setError('Please sign in to comment.');
      return;
    }
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    try {
      const newComment = await createComment(postId, text);
      setComments((prev) => {
        const list = prev[postId] || [];
        if (list.some((c) => c._id === newComment._id)) return prev;
        return { ...prev, [postId]: [...list, newComment] };
      });
      setPosts((prev) =>
        prev.map((p) =>
          p._id === postId ? { ...p, commentsCount: (p.commentsCount || 0) + 1 } : p
        )
      );
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      setMentionOpen(null);
    } catch (err: any) {
      console.error('Failed to add comment:', err);
      if (err && err.status === 401) {
        setError('Please sign in to comment.');
      } else if (err && err.message) {
        setError('Failed to add comment: ' + err.message);
      } else {
        setError('Failed to add comment.');
      }
    }
  };

  const toggleReplies = async (commentId: string) => {
    setOpenReplies((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
    const opening = !openReplies[commentId];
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

  const submitReply = async (commentId: string) => {
    if (!user) {
      setError('Please sign in to reply.');
      return;
    }
    const text = (replyInputs[commentId] || '').trim();
    if (!text) return;
    try {
      const newReply = await createReply(commentId, text);
      setReplies((prev) => {
        const list = prev[commentId] || [];
        if (list.some((r) => r._id === newReply._id)) return prev;
        return { ...prev, [commentId]: [...list, newReply] };
      });
      setReplyInputs((prev) => ({ ...prev, [commentId]: '' }));
      setMentionOpen(null);
    } catch {
      setError('Failed to add reply.');
    }
  };

  const handleLike = async (postId: string) => {
    if (!user) {
      setError('Please sign in to like posts.');
      return;
    }
    let nextLiked = false;
    setPosts((prev) =>
      prev.map((post) => {
        if (post._id !== postId) return post;
        const currentlyLiked = !!post.likedByMe;
        nextLiked = !currentlyLiked;
        return {
          ...post,
          likedByMe: nextLiked,
          likesCount: Math.max(0, (post.likesCount || 0) + (nextLiked ? 1 : -1)),
        };
      }) as PostWithProfile[]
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

  if (loading || authLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
            <p className="text-gray-600">{authLoading ? 'Loading...' : 'Loading posts...'}</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
            Community
          </h1>
          <p className="text-gray-600">Share your thoughts and connect with fellow BL fans</p>
        </div>

        {!user && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-center">
            <p className="text-yellow-800">Please sign in to create posts.</p>
          </div>
        )}

        {user && (
          <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
            <h2 className="text-xl font-bold text-gray-800">Create a Post</h2>
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}
            {success && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-green-600 text-sm">✓ Post created successfully!</p>
              </div>
            )}
            <form onSubmit={handleCreatePost} className="space-y-4">
              <textarea
                ref={postTextareaRef}
                value={newPost}
                onChange={(e) => {
                  setNewPost(e.target.value);
                  setError(null);
                }}
                onSelect={(e) => {
                  const t = e.currentTarget;
                  postCaretRef.current = t.selectionStart ?? (t.value?.length || 0);
                }}
                onKeyUp={(e) => {
                  const t = e.currentTarget;
                  postCaretRef.current = t.selectionStart ?? (t.value?.length || 0);
                }}
                onClick={(e) => {
                  const t = e.currentTarget;
                  postCaretRef.current = t.selectionStart ?? (t.value?.length || 0);
                }}
                placeholder="What's on your mind?"
                className="w-full p-4 border border-gray-300 rounded-xl resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                rows={4}
                required
                disabled={posting}
              />
              <div className="flex items-center gap-2 -mt-1">
                <button
                  type="button"
                  onClick={() => insertIntoPost('#')}
                  className="px-3 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200"
                >
                  Hashtag
                </button>
                <button
                  type="button"
                  onClick={() => insertIntoPost('@')}
                  className="px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                >
                  Mention
                </button>
              </div>
              {extractHashtags(newPost).length > 0 && (
                <div className="text-xs text-blue-600 whitespace-pre-wrap">
                  {extractHashtags(newPost).map((t) => `#${t}`).join(' ')}
                </div>
              )}
              <div className="flex justify-between items-center">
                <div className="flex gap-2">
                  <label className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600 cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setSelectedImage(file);
                        setImagePreview(file ? URL.createObjectURL(file) : null);
                      }}
                    />
                    <ImageIcon size={20} />
                  </label>
                  {imagePreview && (
                    <div className="relative">
                      <img src={imagePreview} alt="preview" className="w-16 h-16 object-cover rounded" />
                      <button
                        type="button"
                        className="absolute -top-2 -right-2 bg-white rounded-full p-1 shadow"
                        onClick={() => {
                          setSelectedImage(null);
                          setImagePreview(null);
                        }}
                        title="Remove"
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={posting}
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg shadow hover:shadow-lg disabled:opacity-60 transition"
                >
                  Post
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="space-y-6">
          {posts.map((post) => {
            const isMine = user && post.user && (post.user as any)._id === user._id;
            return (
              <div key={post._id} id={`post-${post._id}`} className="bg-white rounded-2xl shadow p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-semibold">
                      {(post.user as any)?.username?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900">{(post.user as any)?.username || 'Unknown'}</div>
                      <div className="text-xs text-gray-500">{timeAgo(post.createdAt)}</div>
                    </div>
                  </div>
                  {isMine && (
                    <div className="flex items-center gap-2">
                      {!editingPosts[post._id] && (
                        <>
                          <button onClick={() => startEditPost(post)} className="p-2 rounded hover:bg-gray-100" title="Edit">
                            <Pencil size={18} />
                          </button>
                          <button
                            onClick={() => removePost(post._id)}
                            className="p-2 rounded hover:bg-gray-100 text-red-600"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {editingPosts[post._id] ? (
                  <div className="space-y-2">
                    <textarea
                      value={editingPosts[post._id].content}
                      onChange={(e) =>
                        setEditingPosts((prev) => ({
                          ...prev,
                          [post._id]: { ...prev[post._id], content: e.target.value },
                        }))
                      }
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                      rows={3}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => insertIntoEdit(post._id, '#')}
                        className="px-2 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200"
                      >
                        Hashtag
                      </button>
                      <button
                        type="button"
                        onClick={() => insertIntoEdit(post._id, '@')}
                        className="px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                      >
                        Mention
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => saveEditPost(post._id)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => cancelEditPost(post._id)}
                        className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-700 leading-relaxed">{renderWithMentions(post.content)}</p>
                )}

                {extractHashtags(post.content).length === 0 && post.tags && post.tags.length > 0 && (
                  <div className="mt-1 text-sm text-blue-600 whitespace-pre-wrap">
                    {post.tags.map((tag, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setActiveTag(tag);
                          void loadFirstPage();
                        }}
                        className="hover:underline font-medium mr-2"
                        title={`View #${tag}`}
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                )}

                {post.mediaUrl && (
                  <div className="inline-block">
                    <img
                      src={resolveMediaUrl(post.mediaUrl)}
                      alt="post"
                      className="max-w-full h-auto object-contain rounded-lg border"
                    />
                  </div>
                )}

                <div className="flex items-center gap-6 pt-4 border-t border-gray-100">
                  <button
                    onClick={() => handleLike(post._id)}
                    aria-pressed={!!post.likedByMe}
                    className={`flex items-center gap-2 transition-colors group ${
                      post.likedByMe ? 'text-pink-600' : 'text-gray-600 hover:text-pink-500'
                    }`}
                  >
                    <Heart
                      size={20}
                      fill={post.likedByMe ? 'currentColor' : 'none'}
                      className={`group-hover:scale-110 transition-transform ${post.likedByMe ? 'text-pink-600' : ''}`}
                    />
                    <span className={`font-medium ${post.likedByMe ? 'text-pink-600' : ''}`}>{post.likesCount}</span>
                  </button>
                  <button
                    onClick={() => toggleComments(post._id)}
                    className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors"
                    title="Comments"
                  >
                    <MessageCircle size={18} />
                    <span className="text-sm font-medium">
                      {post.commentsCount ?? 0}
                    </span>
                  </button>
                  <button
                    onClick={async () => {
                      setSharingPost(post);
                      setShareOpen(true);
                      setForwardLoading(true);
                      try {
                        const list = await fetchConversations();
                        setForwardList(list);
                      } catch {
                        setForwardList([]);
                      } finally {
                        setForwardLoading(false);
                      }
                    }}
                    className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors group"
                  >
                    <Share2 size={18} className="group-hover:scale-110 transition-transform" />
                    <span className="font-medium">Share</span>
                  </button>
                </div>

                {openComments[post._id] && (
                  <div className="fixed inset-0 z-40">
                    <div
                      className="absolute inset-0 bg-black/40"
                      onClick={() => toggleComments(post._id)}
                    />
                    <div className="absolute inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl shadow-2xl max-h-[80vh] h-[75vh] w-full sm:max-w-2xl sm:mx-auto flex flex-col">
                      <div className="px-4 py-2 border-b flex items-center justify-between sticky top-0 bg-white">
                        <div className="text-sm font-semibold text-gray-700">
                          Comments ({post.commentsCount ?? 0})
                        </div>
                        <button
                          onClick={() => toggleComments(post._id)}
                          className="text-xs text-gray-500 hover:text-gray-700"
                        >
                          Close
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        {commentsLoading[post._id] ? (
                          <p className="text-sm text-gray-500">Loading comments...</p>
                        ) : (
                          <>
                            {(comments[post._id] || []).map((c) => (
                              <div key={c._id} id={`comment-${c._id}`} className="flex items-start gap-3">
                                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-semibold">
                                  {c.user.username?.[0]?.toUpperCase() || 'U'}
                                </div>
                                <div className="bg-gray-50 rounded-xl px-3 py-2 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="text-sm font-semibold text-gray-700">{c.user.username}</div>
                                    {user && c.user._id === user._id && editingComments[c._id] === undefined && (
                                      <div className="flex items-center gap-1">
                                        <button
                                          onClick={() =>
                                            setEditingComments((prev) => ({ ...prev, [c._id]: c.content }))
                                          }
                                          className="p-1 rounded hover:bg-gray-200"
                                          title="Edit"
                                        >
                                          <Pencil size={14} />
                                        </button>
                                        <button
                                          onClick={() => removeComment(c._id, post._id)}
                                          className="p-1 rounded hover:bg-gray-200 text-red-600"
                                          title="Delete"
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  {editingComments[c._id] !== undefined ? (
                                    <div className="mt-1">
                                      <input
                                        value={editingComments[c._id]}
                                        onChange={(e) =>
                                          setEditingComments((prev) => ({ ...prev, [c._id]: e.target.value }))
                                        }
                                        className="w-full p-2 border rounded"
                                      />
                                      <div className="flex gap-2 mt-2">
                                        <button
                                          onClick={() => saveEditComment(c._id, post._id)}
                                          className="px-3 py-1 bg-green-600 text-white rounded text-xs"
                                        >
                                          Save
                                        </button>
                                        <button
                                          onClick={() =>
                                            setEditingComments((prev) => {
                                              const next = { ...prev } as Record<string, string>;
                                              delete next[c._id];
                                              return next;
                                            })
                                          }
                                          className="px-3 py-1 bg-gray-200 rounded text-xs"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-sm text-gray-700">{renderWithMentions(c.content)}</div>
                                  )}

                                  <div className="text-xs text-gray-400 mt-1">
                                    {new Date(c.createdAt).toLocaleString()}
                                  </div>

                                  <div className="mt-2 flex items-center gap-4">
                                    <button
                                      className={`text-xs flex items-center gap-1 ${
                                        c.likedByMe ? 'text-pink-600' : 'text-gray-600 hover:text-pink-600'
                                      }`}
                                      onClick={() => likeAComment(c._id)}
                                    >
                                      <Heart size={14} className={c.likedByMe ? 'fill-current' : ''} />
                                      <span>{c.likesCount ?? 0}</span>
                                    </button>
                                    <button
                                      className="text-xs text-blue-600 hover:underline"
                                      onClick={() => toggleReplies(c._id)}
                                    >
                                      {openReplies[c._id] ? 'Hide replies' : 'Reply'}
                                      {typeof replies[c._id]?.length === 'number'
                                        ? ` (${replies[c._id]?.length || 0})`
                                        : ''}
                                    </button>
                                  </div>

                                  {openReplies[c._id] && (
                                    <div className="mt-2 ml-6 space-y-2">
                                      {repliesLoading[c._id] ? (
                                        <div className="text-xs text-gray-500">Loading replies…</div>
                                      ) : (
                                        <div className="space-y-2">
                                          {(replies[c._id] || []).map((r) => (
                                            <div key={r._id} id={`reply-${r._id}`} className="flex items-start gap-2">
                                              <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 text-xs font-semibold">
                                                {r.user.username?.[0]?.toUpperCase() || 'U'}
                                              </div>
                                              <div className="bg-white rounded px-2 py-1 flex-1 border">
                                                <div className="text-sm font-medium text-gray-700">{r.user.username}</div>
                                                <div className="text-sm text-gray-700">
                                                  {renderWithMentions(r.content)}
                                                </div>
                                                <div className="text-[10px] text-gray-400 mt-0.5">
                                                  {new Date(r.createdAt).toLocaleString()}
                                                </div>
                                                <div className="mt-1">
                                                  <button
                                                    className={`text-[11px] flex items-center gap-1 ${
                                                      r.likedByMe ? 'text-pink-600' : 'text-gray-600 hover:text-pink-600'
                                                    }`}
                                                    onClick={() => likeAComment(r._id)}
                                                  >
                                                    <Heart size={12} className={r.likedByMe ? 'fill-current' : ''} />
                                                    <span>{r.likesCount ?? 0}</span>
                                                  </button>
                                                </div>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}

                                      {user && (
                                        <div className="flex items-center gap-2">
                                          <input
                                            type="text"
                                            value={replyInputs[c._id] || ''}
                                            onChange={(e) =>
                                              onReplyChange(
                                                c._id,
                                                e.target.value,
                                                e.currentTarget.selectionStart ?? e.target.value.length
                                              )
                                            }
                                            onKeyDown={(e) => {
                                              if (!mentionOpen || mentionOpen.mode !== 'reply' || mentionOpen.id !== c._id)
                                                return;
                                              if (!mentionResults.length) return;
                                              if (e.key === 'ArrowDown') {
                                                e.preventDefault();
                                                setMentionIndex((i) => Math.min(mentionResults.length - 1, i + 1));
                                              } else if (e.key === 'ArrowUp') {
                                                e.preventDefault();
                                                setMentionIndex((i) => Math.max(0, i - 1));
                                              } else if (e.key === 'Enter' || e.key === 'Tab') {
                                                e.preventDefault();
                                                const pick = mentionResults[mentionIndex];
                                                if (pick?.username) insertMention(mentionOpen, pick.username);
                                              } else if (e.key === 'Escape') {
                                                setMentionOpen(null);
                                              }
                                            }}
                                            placeholder="Write a reply…"
                                            className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                                          />
                                          <button
                                            onClick={() => submitReply(c._id)}
                                            className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                                          >
                                            Reply
                                          </button>
                                        </div>
                                      )}

                                      {mentionOpen &&
                                        mentionOpen.mode === 'reply' &&
                                        mentionOpen.id === c._id && (
                                          <div className="mt-1 ml-1 rounded border bg-white shadow-sm max-w-sm">
                                            {mentionLoading ? (
                                              <div className="px-3 py-2 text-xs text-gray-600">Searching…</div>
                                            ) : mentionResults.length === 0 ? (
                                              <div className="px-3 py-2 text-xs text-gray-600">No users found</div>
                                            ) : (
                                              <div className="max-h-40 overflow-y-auto">
                                                {mentionResults.slice(0, 8).map((u, idx) => (
                                                  <button
                                                    key={u._id}
                                                    type="button"
                                                    onMouseDown={(ev) => {
                                                      ev.preventDefault();
                                                      if (u.username) insertMention(mentionOpen!, u.username);
                                                    }}
                                                    className={`w-full text-left px-3 py-2 text-sm hover:bg-purple-50 ${
                                                      idx === mentionIndex ? 'bg-purple-50' : ''
                                                    }`}
                                                  >
                                                    <div className="font-medium">@{u.username}</div>
                                                    <div className="text-xs text-gray-500 truncate">
                                                      {u.profile?.fullName || u.email}
                                                    </div>
                                                  </button>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                            {comments[post._id] && comments[post._id].length === 0 && (
                              <p className="text-sm text-gray-400">No comments yet</p>
                            )}
                          </>
                        )}
                      </div>

                      {user && (
                        <div className="p-3 border-t bg-white flex items-center gap-2">
                          <input
                            type="text"
                            value={commentInputs[post._id] || ''}
                            onChange={(e) =>
                              onCommentChange(
                                post._id,
                                e.target.value,
                                e.currentTarget.selectionStart ?? e.target.value.length
                              )
                            }
                            onKeyDown={(e) => {
                              if (!mentionOpen || mentionOpen.mode !== 'comment' || mentionOpen.id !== post._id) return;
                              if (!mentionResults.length) return;
                              if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                setMentionIndex((i) => Math.min(mentionResults.length - 1, i + 1));
                              } else if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                setMentionIndex((i) => Math.max(0, i - 1));
                              } else if (e.key === 'Enter' || e.key === 'Tab') {
                                e.preventDefault();
                                const pick = mentionResults[mentionIndex];
                                if (pick?.username) insertMention(mentionOpen, pick.username);
                              } else if (e.key === 'Escape') {
                                setMentionOpen(null);
                              }
                            }}
                            placeholder="Write a comment..."
                            className="flex-1 min-w-0 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                          />
                          <button
                            onClick={() => submitComment(post._id)}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            Send
                          </button>
                        </div>
                      )}

                      {mentionOpen && mentionOpen.mode === 'comment' && mentionOpen.id === post._id && (
                        <div className="absolute left-3 right-3 bottom-20 rounded border bg-white shadow-sm">
                          {mentionLoading ? (
                            <div className="px-3 py-2 text-xs text-gray-600">Searching…</div>
                          ) : mentionResults.length === 0 ? (
                            <div className="px-3 py-2 text-xs text-gray-600">No users found</div>
                          ) : (
                            <div className="max-h-40 overflow-y-auto">
                              {mentionResults.slice(0, 8).map((u, idx) => (
                                <button
                                  key={u._id}
                                  type="button"
                                  onMouseDown={(ev) => {
                                    ev.preventDefault();
                                    if (u.username) insertMention(mentionOpen!, u.username);
                                  }}
                                  className={`w-full text-left px-3 py-2 text-sm hover:bg-purple-50 ${
                                    idx === mentionIndex ? 'bg-purple-50' : ''
                                  }`}
                                >
                                  <div className="font-medium">@{u.username}</div>
                                  <div className="text-xs text-gray-500 truncate">
                                    {u.profile?.fullName || u.email}
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={() => loadFirstPage()}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && posts.length === 0 && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
              <MessageCircle className="text-gray-400" size={32} />
            </div>
            <p className="text-gray-500 text-lg font-medium mb-2">No posts yet</p>
            <p className="text-gray-400 text-sm">Be the first to share something with the community!</p>
          </div>
        )}

        <div ref={sentinelRef} className="h-8"></div>
        {loadingMore && <div className="flex justify-center py-4 text-sm text-gray-500">Loading more...</div>}
      </div>

      {shareOpen && sharingPost && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShareOpen(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <div className="font-semibold text-sm">Share post</div>
              <button className="text-gray-500" onClick={() => setShareOpen(false)}>
                ×
              </button>
            </div>
            <div className="p-4 space-y-3">
              <button
                className="w-full px-3 py-2 rounded-md border hover:bg-gray-50 text-sm text-gray-700"
                onClick={async () => {
                  const url = `${window.location.origin}/community#post-${sharingPost._id}`;
                  try {
                    await navigator.clipboard.writeText(url);
                  } catch {}
                }}
              >
                Copy link to post
              </button>

              <div>
                {forwardLoading ? (
                  <div className="text-sm text-gray-500">Loading conversations…</div>
                ) : forwardList.length === 0 ? (
                  <div className="text-sm text-gray-500">No conversations</div>
                ) : (
                  <div className="space-y-2">
                    {forwardList.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className="w-full text-left px-3 py-2 rounded-md border hover:bg-gray-50 text-sm text-gray-700"
                        onClick={async () => {
                          try {
                            const url = c.otherUser ? `${window.location.origin}/messages/${c.otherUser._id}` : `${window.location.origin}/messages/${c.id}`;
                            await navigator.clipboard.writeText(url);
                            setShareOpen(false);
                          } catch {}
                        }}
                      >
                        {c.otherUser ? `Message ${c.otherUser.username}` : `Conversation ${c.id}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}