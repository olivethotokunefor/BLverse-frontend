import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Pencil, Trash2, X } from 'lucide-react';
import type { CommunityPost, PostComment } from '../../api/community';
import { searchUsers, type UserProfile } from '../../api/users';
import { resolveMediaUrl } from '../../utils/media';
import RichTextRenderer from './RichTextRenderer';
import { Button, Input } from '../ui';

type Props = {
  post: CommunityPost;
  currentUserId?: string | null;
  comments: PostComment[];
  commentsLoading: boolean;
  replies: Record<string, PostComment[]>;
  repliesLoading: Record<string, boolean>;
  openReplies: Record<string, boolean>;
  onClose: () => void;
  onNavigateProfile: (usernameOrId: string) => void;
  onTagClick: (tag: string) => void;
  onCreateComment: (postId: string, content: string) => Promise<boolean>;
  onUpdateComment: (commentId: string, postId: string, content: string) => Promise<boolean>;
  onDeleteComment: (commentId: string, postId: string) => Promise<void>;
  onToggleReplies: (commentId: string) => void;
  onCreateReply: (commentId: string, content: string) => Promise<boolean>;
  onLikeComment: (commentId: string) => void;
};

function parseMentionAtCaret(val: string, caret: number) {
  const left = val.slice(0, caret);
  const at = left.lastIndexOf('@');
  if (at === -1) return null;
  const before = at > 0 ? left[at - 1] : ' ';
  if (before && !/\s/.test(before)) return null;
  const frag = left.slice(at + 1);
  if (!/^[a-zA-Z0-9_]{0,20}$/.test(frag)) return null;
  return { query: frag };
}

export default function CommentModal({
  post,
  currentUserId,
  comments,
  commentsLoading,
  replies,
  repliesLoading,
  openReplies,
  onClose,
  onNavigateProfile,
  onTagClick,
  onCreateComment,
  onUpdateComment,
  onDeleteComment,
  onToggleReplies,
  onCreateReply,
  onLikeComment,
}: Props) {
  const [commentInput, setCommentInput] = useState('');
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [editingComments, setEditingComments] = useState<Record<string, string>>({});

  const [mentionOpen, setMentionOpen] = useState<null | { mode: 'comment' | 'reply'; id: string }>(null);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionResults, setMentionResults] = useState<UserProfile[]>([]);
  const [mentionLoading, setMentionLoading] = useState(false);
  const [mentionIndex, setMentionIndex] = useState(0);
  const mentionTimerRef = useRef<number | null>(null);
  const headingId = useId();
  const commentFieldId = useId();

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

  const handleCommentChange = (v: string, caret: number) => {
    setCommentInput(v);
    const parsed = parseMentionAtCaret(v, caret);
    if (!parsed) {
      setMentionOpen(null);
      setMentionQuery('');
      setMentionResults([]);
      setMentionIndex(0);
      return;
    }
    setMentionOpen({ mode: 'comment', id: post._id });
    setMentionQuery(parsed.query);
    setMentionIndex(0);
  };

  const handleReplyChange = (commentId: string, v: string, caret: number) => {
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
    const apply = (cur: string) => {
      const at = cur.lastIndexOf(`@${mentionQuery}`);
      if (at === -1) return cur;
      const before = at > 0 ? cur[at - 1] : ' ';
      if (before && !/\s/.test(before)) return cur;
      const head = cur.slice(0, at);
      const tail = cur.slice(at + 1 + mentionQuery.length);
      const spacer = tail.startsWith(' ') ? '' : ' ';
      return `${head}@${username}${spacer}${tail}`;
    };

    if (ctx.mode === 'comment') {
      setCommentInput(apply);
    } else {
      setReplyInputs((prev) => ({ ...prev, [ctx.id]: apply(prev[ctx.id] || '') }));
    }
    setMentionOpen(null);
    setMentionResults([]);
    setMentionQuery('');
    setMentionIndex(0);
  };

  const submitComment = async () => {
    const text = commentInput.trim();
    if (!text) return;
    const ok = await onCreateComment(post._id, text);
    if (ok) {
      setCommentInput('');
      setMentionOpen(null);
    }
  };

  const submitReply = async (commentId: string) => {
    const text = (replyInputs[commentId] || '').trim();
    if (!text) return;
    const ok = await onCreateReply(commentId, text);
    if (ok) {
      setReplyInputs((prev) => ({ ...prev, [commentId]: '' }));
      setMentionOpen(null);
    }
  };

  const saveEdit = async (commentId: string) => {
    const text = (editingComments[commentId] || '').trim();
    if (!text) return;
    const ok = await onUpdateComment(commentId, post._id, text);
    if (ok) {
      setEditingComments((prev) => {
        const next = { ...prev };
        delete next[commentId];
        return next;
      });
    }
  };

  const renderAvatar = (u?: PostComment['user'], size: 'md' | 'sm' = 'md') => {
    const cls = size === 'md' ? 'w-9 h-9 text-xs' : 'w-7 h-7 text-xs';
    if (u?.profile?.avatar) {
      return (
        <img
          src={resolveMediaUrl(u.profile.avatar)}
          alt={`${u.username} avatar`}
          className={`${cls} rounded-full object-cover border border-gray-200 shrink-0`}
        />
      );
    }
    return (
      <div
        className={`${cls} rounded-full bg-gray-900 text-white flex items-center justify-center font-semibold shrink-0`}
      >
        {u?.username?.[0]?.toUpperCase() || 'U'}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="relative bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl border border-gray-200 max-h-[88vh] h-[80vh] sm:h-[620px] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between shrink-0">
          <h2 id={headingId} className="text-base font-semibold text-gray-900">
            Comments ({post.commentsCount ?? comments.length})
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
            aria-label="Close comments"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 divide-y divide-gray-100">
          {commentsLoading ? (
            <p className="text-base text-gray-500 py-8 text-center">Loading comments...</p>
          ) : comments.length === 0 ? (
            <p className="text-base text-gray-500 text-center py-10">
              No comments yet. Be the first to comment.
            </p>
          ) : (
            comments.map((c) => (
              <div key={c._id} id={`comment-${c._id}`} className="flex items-start gap-3 py-3.5 first:pt-1">
                {renderAvatar(c.user, 'md')}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigateProfile(c.user.username || c.user._id)}
                      className="text-sm font-semibold text-gray-900 hover:text-rose text-left"
                    >
                      {c.user.username}
                    </button>
                    {currentUserId && c.user._id === currentUserId && editingComments[c._id] === undefined && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingComments((prev) => ({ ...prev, [c._id]: c.content }))}
                          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-900"
                          aria-label="Edit comment"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteComment(c._id, post._id)}
                          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg hover:bg-rose-tint text-rose"
                          aria-label="Delete comment"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {editingComments[c._id] !== undefined ? (
                    <div className="mt-2 space-y-2">
                      <Input
                        label="Edit comment"
                        hideLabel
                        value={editingComments[c._id]}
                        onChange={(e) =>
                          setEditingComments((prev) => ({ ...prev, [c._id]: e.target.value }))
                        }
                      />
                      <div className="flex gap-2">
                        <Button type="button" variant="primary" size="sm" onClick={() => void saveEdit(c._id)}>
                          Save
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setEditingComments((prev) => {
                              const next = { ...prev };
                              delete next[c._id];
                              return next;
                            })
                          }
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-base text-gray-800 mt-0.5 leading-relaxed">
                      <RichTextRenderer
                        text={c.content}
                        onMentionClick={onNavigateProfile}
                        onTagClick={onTagClick}
                      />
                    </div>
                  )}

                  <div className="mt-1.5 flex items-center gap-4 text-xs text-gray-500">
                    <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                    <button
                      type="button"
                      className={`min-h-[36px] px-1.5 inline-flex items-center gap-1 ${
                        c.likedByMe ? 'text-rose font-semibold' : 'text-gray-600 hover:text-rose'
                      }`}
                      onClick={() => onLikeComment(c._id)}
                    >
                      <Heart size={13} className={c.likedByMe ? 'fill-current' : ''} />
                      <span className="tabular-nums">{c.likesCount ?? 0}</span>
                    </button>
                    <button
                      type="button"
                      className="min-h-[36px] px-1.5 text-gray-600 hover:text-gray-900 font-medium"
                      onClick={() => onToggleReplies(c._id)}
                    >
                      {openReplies[c._id] ? 'Hide replies' : 'Reply'}
                      {typeof replies[c._id]?.length === 'number' ? ` (${replies[c._id].length})` : ''}
                    </button>
                  </div>

                  {/* Indented Replies */}
                  {openReplies[c._id] && (
                    <div className="mt-2 ml-3 space-y-3 border-l-2 border-gray-200 pl-3">
                      {repliesLoading[c._id] ? (
                        <div className="text-sm text-gray-500">Loading replies...</div>
                      ) : (
                        <div className="space-y-3">
                          {(replies[c._id] || []).map((r) => (
                            <div key={r._id} id={`reply-${r._id}`} className="flex items-start gap-2.5">
                              {renderAvatar(r.user, 'sm')}
                              <div className="flex-1 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onNavigateProfile(r.user.username || r.user._id)}
                                  className="text-xs font-semibold text-gray-900 hover:text-rose"
                                >
                                  {r.user.username}
                                </button>
                                <div className="text-sm text-gray-800 mt-0.5">
                                  <RichTextRenderer
                                    text={r.content}
                                    onMentionClick={onNavigateProfile}
                                    onTagClick={onTagClick}
                                  />
                                </div>
                                <div className="flex items-center gap-3 mt-1">
                                  <span className="text-xs text-gray-500">
                                    {new Date(r.createdAt).toLocaleDateString()}
                                  </span>
                                  <button
                                    type="button"
                                    className={`min-h-[32px] text-xs inline-flex items-center gap-1 ${
                                      r.likedByMe ? 'text-rose font-semibold' : 'text-gray-500 hover:text-rose'
                                    }`}
                                    onClick={() => onLikeComment(r._id)}
                                  >
                                    <Heart size={12} className={r.likedByMe ? 'fill-current' : ''} />
                                    <span className="tabular-nums">{r.likesCount ?? 0}</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {currentUserId && (
                        <div className="flex items-center gap-2 pt-1">
                          <label htmlFor={`reply-input-${c._id}`} className="sr-only">
                            Write a reply to {c.user.username}
                          </label>
                          <input
                            id={`reply-input-${c._id}`}
                            type="text"
                            value={replyInputs[c._id] || ''}
                            onChange={(e) =>
                              handleReplyChange(
                                c._id,
                                e.target.value,
                                e.currentTarget.selectionStart ?? e.target.value.length
                              )
                            }
                            onKeyDown={(e) => {
                              if (mentionOpen?.mode === 'reply' && mentionOpen.id === c._id && mentionResults.length) {
                                if (e.key === 'ArrowDown') {
                                  e.preventDefault();
                                  setMentionIndex((i) => Math.min(mentionResults.length - 1, i + 1));
                                  return;
                                }
                                if (e.key === 'ArrowUp') {
                                  e.preventDefault();
                                  setMentionIndex((i) => Math.max(0, i - 1));
                                  return;
                                }
                                if (e.key === 'Enter' || e.key === 'Tab') {
                                  e.preventDefault();
                                  const pick = mentionResults[mentionIndex];
                                  if (pick?.username) insertMention(mentionOpen, pick.username);
                                  return;
                                }
                                if (e.key === 'Escape') {
                                  setMentionOpen(null);
                                  return;
                                }
                              }
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void submitReply(c._id);
                              }
                            }}
                            placeholder="Write a reply..."
                            className="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-gray-900"
                          />
                          <Button type="button" variant="primary" size="sm" onClick={() => void submitReply(c._id)}>
                            Reply
                          </Button>
                        </div>
                      )}

                      {mentionOpen && mentionOpen.mode === 'reply' && mentionOpen.id === c._id && (
                        <div className="mt-1 rounded-lg border border-gray-200 bg-white max-w-sm">
                          {mentionLoading ? (
                            <div className="px-3 py-2 text-sm text-gray-500">Searching...</div>
                          ) : mentionResults.length === 0 ? (
                            <div className="px-3 py-2 text-sm text-gray-500">No users found</div>
                          ) : (
                            <div className="max-h-40 overflow-y-auto divide-y divide-gray-100">
                              {mentionResults.slice(0, 8).map((u, idx) => (
                                <button
                                  key={u._id}
                                  type="button"
                                  onMouseDown={(ev) => {
                                    ev.preventDefault();
                                    if (u.username) insertMention(mentionOpen, u.username);
                                  }}
                                  className={`w-full min-h-[44px] text-left px-3 py-2 text-sm hover:bg-gray-50 ${
                                    idx === mentionIndex ? 'bg-rose-tint' : ''
                                  }`}
                                >
                                  <div className="font-semibold text-gray-900">@{u.username}</div>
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
            ))
          )}
        </div>

        {/* Fixed bottom input bar */}
        {currentUserId && (
          <div className="p-3 border-t border-gray-200 bg-white flex items-center gap-2 shrink-0">
            <label htmlFor={commentFieldId} className="sr-only">
              Write a comment
            </label>
            <input
              id={commentFieldId}
              type="text"
              value={commentInput}
              onChange={(e) =>
                handleCommentChange(
                  e.target.value,
                  e.currentTarget.selectionStart ?? e.target.value.length
                )
              }
              onKeyDown={(e) => {
                if (mentionOpen?.mode === 'comment' && mentionOpen.id === post._id && mentionResults.length) {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setMentionIndex((i) => Math.min(mentionResults.length - 1, i + 1));
                    return;
                  }
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setMentionIndex((i) => Math.max(0, i - 1));
                    return;
                  }
                  if (e.key === 'Enter' || e.key === 'Tab') {
                    e.preventDefault();
                    const pick = mentionResults[mentionIndex];
                    if (pick?.username) insertMention(mentionOpen, pick.username);
                    return;
                  }
                  if (e.key === 'Escape') {
                    setMentionOpen(null);
                    return;
                  }
                }
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void submitComment();
                }
              }}
              placeholder="Add a comment..."
              className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 text-base border border-gray-300 rounded-lg bg-white text-gray-900"
            />
            <Button
              type="button"
              variant="primary"
              onClick={() => void submitComment()}
              disabled={!commentInput.trim()}
            >
              Post
            </Button>
          </div>
        )}

        {mentionOpen && mentionOpen.mode === 'comment' && mentionOpen.id === post._id && (
          <div className="absolute left-3 right-3 bottom-18 rounded-lg border border-gray-200 bg-white">
            {mentionLoading ? (
              <div className="px-3 py-2 text-sm text-gray-500">Searching...</div>
            ) : mentionResults.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500">No users found</div>
            ) : (
              <div className="max-h-40 overflow-y-auto divide-y divide-gray-100">
                {mentionResults.slice(0, 8).map((u, idx) => (
                  <button
                    key={u._id}
                    type="button"
                    onMouseDown={(ev) => {
                      ev.preventDefault();
                      if (u.username) insertMention(mentionOpen, u.username);
                    }}
                    className={`w-full min-h-[44px] text-left px-3 py-2 text-sm hover:bg-gray-50 ${
                      idx === mentionIndex ? 'bg-rose-tint' : ''
                    }`}
                  >
                    <div className="font-semibold text-gray-900">@{u.username}</div>
                    <div className="text-xs text-gray-500 truncate">
                      {u.profile?.fullName || u.email}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
