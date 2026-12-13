import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Flag, Heart, MessageCircle, Pencil, Send, Trash2 } from 'lucide-react';
import type { CommunityPost, PostCategory } from '../../api/community';
import { resolveMediaUrl } from '../../utils/media';
import { POST_CATEGORIES, extractHashtags, getCategoryMeta, timeAgo } from './constants';
import RichTextRenderer from './RichTextRenderer';
import PollWidget from './PollWidget';
import ReportModal from '../ReportModal';
import { Button, Input, Textarea } from '../ui';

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
  const [spoilerRevealed, setSpoilerRevealed] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const isMine = !!(currentUserId && post.user && post.user._id === currentUserId);
  const catMeta = getCategoryMeta(post.category);
  const authorName = post.user?.profile?.fullName || post.user?.username || 'Reader';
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
  const hasImage = !!post.mediaUrl;
  const commentCount = post.commentsCount ?? 0;

  return (
    <article
      id={`post-${post._id}`}
      className="bg-white border border-gray-200 rounded-xl overflow-hidden"
    >
      {/* Header: Avatar, Username, Time, Edit/Delete */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigateProfile(authorHandle || post.user._id)}
          className="min-h-[44px] flex items-center gap-3 text-left group min-w-0"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={`${authorName} avatar`}
              className="w-10 h-10 rounded-full object-cover border border-gray-200 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-semibold shrink-0">
              {authorName[0]?.toUpperCase() || 'U'}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-gray-900 group-hover:text-rose truncate transition-colors">
              {authorHandle}
            </div>
            <div className="text-xs text-gray-500 flex items-center gap-1.5">
              <span>{timeAgo(post.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span>{catMeta.label}</span>
            </div>
          </div>
        </button>

        {isMine && !editing ? (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={startEdit}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              aria-label="Edit post"
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              onClick={() => void onDelete(post._id)}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-rose-tint hover:text-rose"
              aria-label="Delete post"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ) : !isMine && !editing ? (
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-rose shrink-0"
            aria-label="Report post"
            title="Report post"
          >
            <Flag size={16} />
          </button>
        ) : null}
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="post"
        targetId={post._id}
        targetOwner={post.user?._id}
        targetLabel="post"
      />

      {/* Edit Mode */}
      {editing ? (
        <div className="px-4 pb-4 space-y-3 border-t border-gray-200 pt-3 bg-gray-50">
          <div className="flex flex-wrap gap-1.5">
            {POST_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setEditCategory(cat.value)}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border ${
                    editCategory === cat.value
                      ? 'bg-rose text-white border-rose'
                      : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  <Icon size={13} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <Textarea
            label="Edit post"
            hideLabel
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={3}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => insertIntoEdit('#')}
              className="min-h-[44px] px-3 py-1 rounded-lg text-xs font-medium bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
            >
              # Hashtag
            </button>
            <button
              type="button"
              onClick={() => insertIntoEdit('@')}
              className="min-h-[44px] px-3 py-1 rounded-lg text-xs font-medium bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
            >
              @ Mention
            </button>
            <button
              type="button"
              onClick={() => setEditHasSpoiler((v) => !v)}
              className={`min-h-[44px] px-3 py-1 rounded-lg text-xs font-medium border ${
                editHasSpoiler
                  ? 'bg-rose-tint text-rose border-rose/40'
                  : 'bg-white text-gray-700 border-gray-200'
              }`}
            >
              {editHasSpoiler ? 'Spoiler shield on' : 'Hide spoilers'}
            </button>
          </div>

          {editHasSpoiler && (
            <Input
              label="Spoiler warning"
              value={editSpoilerLabel}
              onChange={(e) => setEditSpoilerLabel(e.target.value)}
              placeholder="e.g. Ep 8 ending"
            />
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="primary" size="sm" onClick={() => void handleSave()} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : isShielded ? (
        <div className="mx-4 mb-4 rounded-lg border border-gray-200 bg-gray-50 p-6 text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gray-900 text-white text-xs font-semibold">
            <EyeOff size={13} />
            Spoiler hidden
          </div>
          {post.spoilerLabel && (
            <p className="text-base font-medium text-gray-900">{post.spoilerLabel}</p>
          )}
          <Button variant="outline" size="sm" onClick={() => setSpoilerRevealed(true)}>
            <Eye size={15} /> Show post
          </Button>
        </div>
      ) : (
        <>
          {post.hasSpoiler && spoilerRevealed && (
            <div className="mx-4 mb-2 flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-gray-50 border border-gray-200 text-xs text-gray-700">
              <span>Spoiler{post.spoilerLabel ? `: ${post.spoilerLabel}` : ''}</span>
              <button
                type="button"
                onClick={() => setSpoilerRevealed(false)}
                className="min-h-[36px] px-2 font-semibold text-rose hover:underline"
              >
                Hide
              </button>
            </div>
          )}

          {/* Media: ONLY shown if post has an image */}
          {hasImage && (
            <div className="w-full border-y border-gray-200 bg-gray-50 flex justify-center">
              <img
                src={resolveMediaUrl(post.mediaUrl!)}
                alt={`Post image by ${authorHandle}`}
                loading="lazy"
                className="w-full max-h-[540px] object-contain"
              />
            </div>
          )}

          {/* Text-only posts get clean prominent body right above actions (no empty image box) */}
          {!hasImage && (
            <div className="px-4 pt-1 pb-3 text-base text-gray-900 leading-relaxed">
              <RichTextRenderer
                text={post.content}
                onMentionClick={onNavigateProfile}
                onTagClick={onTagClick}
              />
            </div>
          )}

          {post.poll && post.poll.options && post.poll.options.length >= 2 && (
            <div className="px-4 pb-3">
              <PollWidget
                poll={post.poll}
                isAuthenticated={!!currentUserId}
                onVote={(optionIndex) => onVotePoll(post._id, optionIndex)}
              />
            </div>
          )}

          {/* Action Bar: Like, Comment, Share */}
          <div className="px-2 pt-1 flex items-center gap-1 border-t border-gray-100">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => onToggleLike(post._id)}
              aria-pressed={!!post.likedByMe}
              aria-label={`Like post (${post.likesCount})`}
              className={`min-w-[44px] min-h-[44px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
                post.likedByMe ? 'text-rose' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <motion.span
                key={post.likedByMe ? 'liked' : 'unliked'}
                initial={{ scale: 0.85 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.18 }}
                className="inline-flex"
              >
                <Heart size={20} fill={post.likedByMe ? 'currentColor' : 'none'} />
              </motion.span>
              <span className="tabular-nums">{post.likesCount}</span>
            </motion.button>

            <button
              type="button"
              onClick={() => onOpenComments(post._id)}
              aria-label={`Comments (${commentCount})`}
              className="min-w-[44px] min-h-[44px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <MessageCircle size={20} />
              <span className="tabular-nums">{commentCount}</span>
            </button>

            <button
              type="button"
              onClick={() => onShare(post)}
              aria-label="Share post"
              className="min-w-[44px] min-h-[44px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <Send size={19} />
            </button>
          </div>

          {/* Likes + Caption (when image post) + View all comments */}
          <div className="px-4 pb-4 space-y-1.5">
            {hasImage && (
              <div className="text-base text-gray-900 leading-relaxed">
                <button
                  type="button"
                  onClick={() => onNavigateProfile(authorHandle || post.user._id)}
                  className="font-semibold text-gray-900 hover:text-rose mr-2"
                >
                  {authorHandle}
                </button>
                <RichTextRenderer
                  text={post.content}
                  onMentionClick={onNavigateProfile}
                  onTagClick={onTagClick}
                />
              </div>
            )}

            {extractHashtags(post.content).length === 0 && post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {post.tags.map((tag, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onTagClick(tag)}
                    className="text-sm font-medium text-rose hover:underline"
                    title={`Filter by #${tag}`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={() => onOpenComments(post._id)}
                className="min-h-[44px] inline-flex items-center text-sm text-gray-600 hover:text-gray-900 font-medium"
              >
                {commentCount > 0
                  ? `View all ${commentCount} ${commentCount === 1 ? 'comment' : 'comments'}`
                  : 'Add a comment...'}
              </button>
            </div>
          </div>
        </>
      )}
    </article>
  );
}
