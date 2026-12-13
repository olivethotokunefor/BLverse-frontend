import { useId, useState } from 'react';
import { Check, Copy, Send, X } from 'lucide-react';
import type { CommunityPost } from '../../api/community';
import { sendText, type Conversation } from '../../api/messages';
import { Button } from '../ui';

type Props = {
  post: CommunityPost;
  conversations: Conversation[];
  loading: boolean;
  onClose: () => void;
};

export default function SharePostModal({ post, conversations, loading, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);
  const headingId = useId();

  const postUrl = `${window.location.origin}/community?post=${post._id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleSendToDM = async (conv: Conversation) => {
    if (!conv.otherUser?._id || sendingId || sentIds[conv.id]) return;
    try {
      setSendingId(conv.id);
      const preview = post.content.slice(0, 80) + (post.content.length > 80 ? '...' : '');
      await sendText(
        conv.otherUser._id,
        `Check out this post on BLVerse:\n"${preview}"\n${postUrl}`
      );
      setSentIds((prev) => ({ ...prev, [conv.id]: true }));
    } catch {
      await handleCopy();
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/45 z-50 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={onClose}
    >
      <div
        className="bg-white border border-gray-200 rounded-t-2xl sm:rounded-xl w-full sm:max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
          <h2 id={headingId} className="font-semibold text-base text-gray-900">
            Share post
          </h2>
          <button
            type="button"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
            onClick={onClose}
            aria-label="Close share dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <Button type="button" variant={copied ? 'butter' : 'outline'} fullWidth onClick={handleCopy}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Link copied' : 'Copy link'}
          </Button>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Send in Messages
            </div>

            {loading ? (
              <div className="text-base text-gray-500 py-4 text-center">Loading conversations...</div>
            ) : conversations.length === 0 ? (
              <div className="text-base text-gray-500 py-4 text-center">No recent conversations</div>
            ) : (
              <div className="divide-y divide-gray-200 border border-gray-200 rounded-lg bg-white max-h-60 overflow-y-auto">
                {conversations.map((c) => {
                  const isSent = !!sentIds[c.id];
                  const isSending = sendingId === c.id;
                  const label = c.otherUser
                    ? c.otherUser.profile?.fullName || `@${c.otherUser.username}`
                    : `Conversation ${c.id}`;
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <span className="text-base font-medium text-gray-900 truncate">{label}</span>
                      {c.otherUser && (
                        <Button
                          type="button"
                          variant={isSent ? 'butter' : 'primary'}
                          size="sm"
                          disabled={isSent || isSending}
                          onClick={() => void handleSendToDM(c)}
                        >
                          {isSent ? (
                            <>
                              <Check size={14} /> Sent
                            </>
                          ) : isSending ? (
                            'Sending...'
                          ) : (
                            <>
                              <Send size={14} /> Send
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
