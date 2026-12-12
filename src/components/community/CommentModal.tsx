import { useEffect, useRef, useState } from 'react';
import { Heart, Pencil, Trash2, X } from 'lucide-react';
import type { CommunityPost, PostComment } from '../../api/community';
import { searchUsers, type UserProfile } from '../../api/users';
import { resolveMediaUrl } from '../../utils/media';
import RichTextRenderer from './RichTextRenderer';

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
    const cls = size === 'md' ? 'w-8 h-8 text-xs' : 'w-6 h-6 text-[10px]';
    if (u?.profile?.avatar) {
      return (
        <img
          src={resolveMediaUrl(u.profile.avatar)}
          alt={u.username}
          className={`${cls} rounded-full object-cover shrink-0`}
        />
      );
    }
    return (
      <div
        className={`${cls} rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center font-semibold shrink-0`}
      >
        {u?.username?.[0]?.toUpperCase() || 'U'}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 z-50 bg-white rounded-t-3xl shadow-2xl max-h-[82vh] h-[75vh] w-full sm:max-w-2xl sm:mx-auto flex flex-col">
        <div className="px-5 py-3.5 border-b flex items-center justify-between sticky top-0 bg-white rounded-t-3xl">
          <div className="text-sm font-bold text-gray-800">
            Comments ({post.commentsCount ?? comments.length})
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-gray-500 hover:text-gray-800 hover:bg-gray-100"
            aria-label="Close comments"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {commentsLoading ? (
            <p className="text-sm text-gray-500">Loading comments...</p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No comments yet. Start the conversation!</p>
          ) : (
            comments.map((c) => (
              <div key={c._id} id={`comment-${c._id}`} className="flex items-start gap-3">
                {renderAvatar(c.user, 'md')}
                <div className="bg-gray-50 rounded-2xl px-3.5 py-2.5 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigateProfile(c.user.username || c.user._id)}
                      className="text-sm font-semibold text-gray-800 hover:text-purple-600"
                    >
                      {c.user.username}
                    </button>
                    {currentUserId && c.user._id === currentUserId && editingComments[c._id] === undefined && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditingComments((prev) => ({ ...prev, [c._id]: c.content }))}
                          className="p-1 rounded hover:bg-gray-200 text-gray-600"
                          title="Edit"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteComment(c._id, post._id)}
                          className="p-1 rounded hover:bg-gray-200 text-rose-600"
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>

                  {editingComments[c._id] !== undefined ? (
                    <div className="mt-1 space-y-2">
                      <input
                        value={editingComments[c._id]}
                        onChange={(e) =>
                          setEditingComments((prev) => ({ ...prev, [c._id]: e.target.value }))
                        }
                        className="w-full p-2 border rounded-lg text-sm bg-white"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(c._id)}
                          className="px-3 py-1 bg-emerald-600 text-white rounded-full text-xs font-semibold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingComments((prev) => {
                              const next = { ...prev };
                              delete next[c._id];
                              return next;
                            })
                          }
                          className="px-3 py-1 bg-gray-200 rounded-full text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-gray-700 mt-0.5">
                      <RichTextRenderer
                        text={c.content}
                        onMentionClick={onNavigateProfile}
                        onTagClick={onTagClick}
                      />
                    </div>
                  )}

                  <div className="text-[11px] text-gray-400 mt-1">
                    {new Date(c.createdAt).toLocaleString()}
                  </div>

                  <div className="mt-2 flex items-center gap-4">
                    <button
                      type="button"
                      className={`text-xs flex items-center gap-1 ${
                        c.likedByMe ? 'text-pink-600 font-semibold' : 'text-gray-600 hover:text-pink-600'
                      }`}
                      onClick={() => onLikeComment(c._id)}
                    >
                      <Heart size={13} className={c.likedByMe ? 'fill-current' : ''} />
                      <span>{c.likesCount ?? 0}</span>
                    </button>
                    <button
                      type="button"
                      className="text-xs text-purple-600 hover:underline font-medium"
                      onClick={() => onToggleReplies(c._id)}
                    >
                      {openReplies[c._id] ? 'Hide replies' : 'Reply'}
                      {typeof replies[c._id]?.length === 'number' ? ` (${replies[c._id].length})` : ''}
                    </button>
                  </div>

                  {openReplies[c._id] && (
                    <div className="mt-2.5 ml-4 space-y-2 border-l-2 border-purple-100 pl-3">
                      {repliesLoading[c._id] ? (
                        <div className="text-xs text-gray-500">Loading replies…</div>
                      ) : (
                        <div className="space-y-2">
                          {(replies[c._id] || []).map((r) => (
                            <div key={r._id} id={`reply-${r._id}`} className="flex items-start gap-2">
                              {renderAvatar(r.user, 'sm')}
                              <div className="bg-white rounded-xl px-2.5 py-1.5 flex-1 border border-gray-100">
                                <button
                                  type="button"
                                  onClick={() => onNavigateProfile(r.user.username || r.user._id)}
                                  className="text-xs font-semibold text-gray-800 hover:text-purple-600"
                                >
                                  {r.user.username}
                                </button>
                                <div className="text-xs text-gray-700 mt-0.5">
                                  <RichTextRenderer
                                    text={r.content}
                                    onMentionClick={onNavigateProfile}
                                    onTagClick={onTagClick}
                                  />
                                </div>
                                <div className="flex items-center gap-3 mt-1">
                                  <span className="text-[10px] text-gray-400">
                                    {new Date(r.createdAt).toLocaleString()}
                                  </span>
                                  <button
                                    type="button"
                                    className={`text-[11px] flex items-center gap-1 ${
                                      r.likedByMe ? 'text-pink-600' : 'text-gray-500 hover:text-pink-600'
                                    }`}
                                    onClick={() => onLikeComment(r._id)}
                                  >
                                    <Heart size={11} className={r.likedByMe ? 'fill-current' : ''} />
                                    <span>{r.likesCount ?? 0}</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {currentUserId && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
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
                            placeholder="Write a reply…"
                            className="flex-1 px-3 py-1.5 text-xs border border-gray-200 rounded-full focus:ring-2 focus:ring-purple-500 outline-none bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => submitReply(c._id)}
                            className="px-3 py-1.5 bg-purple-600 text-white rounded-full hover:bg-purple-700 text-xs font-semibold"
                          >
                            Reply
                          </button>
                        </div>
                      )}

                      {mentionOpen && mentionOpen.mode === 'reply' && mentionOpen.id === c._id && (
                        <div className="mt-1 rounded-xl border bg-white shadow-md max-w-sm">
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
                                    if (u.username) insertMention(mentionOpen, u.username);
                                  }}
                                  className={`w-full text-left px-3 py-2 text-xs hover:bg-purple-50 ${
                                    idx === mentionIndex ? 'bg-purple-50' : ''
                                  }`}
                                >
                                  <div className="font-semibold">@{u.username}</div>
                                  <div className="text-[11px] text-gray-500 truncate">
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

        {currentUserId && (
          <div className="p-3 border-t bg-white flex items-center gap-2">
            <input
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
              placeholder="Write a comment... (supports @mentions & ||spoilers||)"
              className="flex-1 min-w-0 px-4 py-2 text-sm border border-gray-200 rounded-full focus:ring-2 focus:ring-purple-500 outline-none"
            />
            <button
              type="button"
              onClick={submitComment}
              disabled={!commentInput.trim()}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full text-sm font-semibold hover:shadow-md disabled:opacity-50 transition"
            >
              Send
            </button>
          </div>
        )}

        {mentionOpen && mentionOpen.mode === 'comment' && mentionOpen.id === post._id && (
          <div className="absolute left-3 right-3 bottom-16 rounded-xl border bg-white shadow-lg">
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
                      if (u.username) insertMention(mentionOpen, u.username);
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
  );
}

