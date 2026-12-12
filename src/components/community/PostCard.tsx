import { useState } from 'react';
import { Heart, MessageCircle, Pencil, Trash2, Share2, Eye, EyeOff } from 'lucide-react';
import type { CommunityPost, PostCategory } from '../../api/community';
import { resolveMediaUrl } from '../../utils/media';
import { POST_CATEGORIES, extractHashtags, getCategoryMeta, timeAgo } from './constants';
import RichTextRenderer from './RichTextRenderer';
import PollWidget from './PollWidget';

type Props = {
  post: CommunityPost;
  currentUserId?: string | null;
  onNavigateProfile: (usernameOrId: string) => void;
  onTagClick: (tag: string) => void;
  onToggleLike: (postId: string) => void;
  onOpenComments: (postId: string) => void;
  onShare: (post: CommunityPost) => void;
  onSaveEdit: (
    postId: string,
    payload: { content: string; tags: string[]; category: PostCategory; hasSpoiler: boolean; spoilerLabel: string }
  ) => Promise<void>;
  onDelete: (postId: string) => Promise<void>;
  onVotePoll: (postId: string, optionIndex: number) => Promise<void>;
};

export default function PostCard({
  post,
  currentUserId,
  onNavigateProfile,
  onTagClick,
  onToggleLike,
  onOpenComments,
  onShare,
  onSaveEdit,
  onDelete,
  onVotePoll,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [editCategory, setEditCategory] = useState<PostCategory>(post.category || 'discussion');
  const [editHasSpoiler, setEditHasSpoiler] = useState(!!post.hasSpoiler);
  const [editSpoilerLabel, setEditSpoilerLabel] = useState(post.spoilerLabel || '');
  const [saving, setSaving] = useState(false);

  // Local spoiler shield state (collapsed by default if post.hasSpoiler === true)
  const [spoilerRevealed, setSpoilerRevealed] = useState(false);

  const isMine = !!(currentUserId && post.user && post.user._id === currentUserId);
  const catMeta = getCategoryMeta(post.category);
  const authorName = post.user?.profile?.fullName || post.user?.username || 'Unknown';
  const authorHandle = post.user?.username || 'unknown';
  const avatarUrl = post.user?.profile?.avatar ? resolveMediaUrl(post.user.profile.avatar) : '';

  const startEdit = () => {
    setEditContent(post.content);
    setEditCategory(post.category || 'discussion');
    setEditHasSpoiler(!!post.hasSpoiler);
    setEditSpoilerLabel(post.spoilerLabel || '');
    setEditing(true);
  };

  const handleSave = async () => {
    if (!editContent.trim()) return;
    try {
      setSaving(true);
      await onSaveEdit(post._id, {
        content: editContent.trim(),
        tags: extractHashtags(editContent),
        category: editCategory,
        hasSpoiler: editHasSpoiler,
        spoilerLabel: editHasSpoiler ? editSpoilerLabel.trim() : '',
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const insertIntoEdit = (symbol: '@' | '#') => {
    const needsSpace = editContent.length > 0 && !/\s$/.test(editContent);
    setEditContent(`${editContent}${needsSpace ? ' ' : ''}${symbol}`);
  };

  const isShielded = !!post.hasSpoiler && !spoilerRevealed && !editing;

  return (
    <article
      id={`post-${post._id}`}
      className="bg-white rounded-3xl shadow-sm hover:shadow-md transition-shadow border border-purple-50/80 p-5 md:p-6 space-y-4"
    >
      {/* Post Header */}
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigateProfile(authorHandle || post.user._id)}
          className="flex items-center gap-3 text-left group"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={authorName}
              className="w-10 h-10 rounded-full object-cover border border-purple-100 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-bold shrink-0 shadow-xs">
              {authorName[0]?.toUpperCase() || 'U'}
            </div>
          )}
          <div>
            <div className="font-semibold text-gray-900 group-hover:text-purple-600 transition-colors leading-tight">
              {authorName}
            </div>
            <div className="text-xs text-gray-500 flex items-center gap-1.5">
              <span>@{authorHandle}</span>
              <span>•</span>
              <span>{timeAgo(post.createdAt)}</span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${catMeta.badgeClass}`}
          >
            <span>{catMeta.emoji}</span>
            <span>{catMeta.label}</span>
          </span>

          {isMine && !editing && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={startEdit}
                className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                title="Edit post"
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                onClick={() => onDelete(post._id)}
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                title="Delete post"
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Body or Edit Mode */}
      {editing ? (
        <div className="space-y-3 p-3 rounded-2xl bg-gray-50 border border-gray-200">
          <div className="flex flex-wrap gap-1.5">
            {POST_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setEditCategory(cat.value)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  editCategory === cat.value
                    ? `${cat.badgeClass} ring-1 ring-purple-400`
                    : 'bg-white text-gray-600 border-gray-200'
                }`}
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>

          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-purple-500 outline-none text-sm"
            rows={3}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => insertIntoEdit('#')}
              className="px-2.5 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200"
            >
              # Hashtag
            </button>
            <button
              type="button"
              onClick={() => insertIntoEdit('@')}
              className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
            >
              @ Mention
            </button>
            <button
              type="button"
              onClick={() => setEditHasSpoiler((v) => !v)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                editHasSpoiler ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-rose-700 border-rose-200'
              }`}
            >
              {editHasSpoiler ? 'Spoiler Shield: ON' : 'Blur Whole Post'}
            </button>
          </div>

          {editHasSpoiler && (
            <input
              type="text"
              value={editSpoilerLabel}
              onChange={(e) => setEditSpoilerLabel(e.target.value)}
              placeholder="Spoiler label (e.g. Ep 8 ending)"
              className="w-full px-3 py-1.5 rounded-lg border border-rose-200 bg-white text-xs"
            />
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-full hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-1.5 bg-gray-200 text-gray-800 text-xs font-semibold rounded-full hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="relative">
          {/* Spoiler Gate Overlay */}
          {isShielded && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-5 text-center space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold">
                <EyeOff size={13} />
                SPOILER ALERT
              </div>
              {post.spoilerLabel && (
                <p className="text-sm font-semibold text-rose-950">Contains spoilers for: {post.spoilerLabel}</p>
              )}
              <p className="text-xs text-rose-700">This post has been hidden to protect your viewing experience.</p>
              <button
                type="button"
                onClick={() => setSpoilerRevealed(true)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-rose-300 text-rose-700 hover:bg-rose-100 text-xs font-bold shadow-xs transition"
              >
                <Eye size={13} /> Reveal Post
              </button>
            </div>
          )}

          {!isShielded && (
            <div className="space-y-3">
              {post.hasSpoiler && spoilerRevealed && (
                <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-100 text-xs text-rose-800">
                  <span>
                    Spoiler{post.spoilerLabel ? `: ${post.spoilerLabel}` : ' revealed'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSpoilerRevealed(false)}
                    className="font-semibold underline hover:text-rose-950"
                  >
                    Hide again
                  </button>
                </div>
              )}

              <div className="text-gray-800 leading-relaxed text-sm md:text-base">
                <RichTextRenderer
                  text={post.content}
                  onMentionClick={onNavigateProfile}
                  onTagClick={onTagClick}
                />
              </div>

              {extractHashtags(post.content).length === 0 && post.tags && post.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {post.tags.map((tag, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onTagClick(tag)}
                      className="text-xs font-medium text-purple-600 hover:underline bg-purple-50 px-2.5 py-0.5 rounded-full"
                      title={`Filter by #${tag}`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}

              {post.poll && post.poll.options && post.poll.options.length >= 2 && (
                <PollWidget
                  poll={post.poll}
                  isAuthenticated={!!currentUserId}
                  onVote={(optionIndex) => onVotePoll(post._id, optionIndex)}
                />
              )}

              {post.mediaUrl && (
                <div className="rounded-2xl overflow-hidden border border-gray-100 bg-gray-50 max-h-[500px] flex justify-center">
                  <img
                    src={resolveMediaUrl(post.mediaUrl)}
                    alt="post media"
                    loading="lazy"
                    className="max-w-full max-h-[500px] object-contain"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Action Footer */}
      <div className="flex items-center gap-6 pt-3 border-t border-gray-100">
        <button
          type="button"
          onClick={() => onToggleLike(post._id)}
          aria-pressed={!!post.likedByMe}
          className={`flex items-center gap-1.5 text-sm transition-colors group ${
            post.likedByMe ? 'text-pink-600 font-semibold' : 'text-gray-600 hover:text-pink-500'
          }`}
        >
          <Heart
            size={18}
            fill={post.likedByMe ? 'currentColor' : 'none'}
            className="group-hover:scale-110 transition-transform"
          />
          <span>{post.likesCount}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenComments(post._id)}
          className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-blue-600 transition-colors"
          title="Comments"
        >
          <MessageCircle size={18} />
          <span className="font-medium">{post.commentsCount ?? 0}</span>
        </button>

        <button
          type="button"
          onClick={() => onShare(post)}
          className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-purple-600 transition-colors group"
        >
          <Share2 size={17} className="group-hover:scale-110 transition-transform" />
          <span className="font-medium">Share</span>
        </button>
      </div>
    </article>
  );
}

