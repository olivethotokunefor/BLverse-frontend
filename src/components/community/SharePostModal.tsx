import { useState } from 'react';
import { Check, Copy, Send, X } from 'lucide-react';
import type { CommunityPost } from '../../api/community';
import { sendText, type Conversation } from '../../api/messages';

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
      // Fallback: copy link if DM fails
      await handleCopy();
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b flex items-center justify-between">
          <div className="font-bold text-sm text-gray-900">Share Post</div>
          <button
            type="button"
            className="p-1 rounded-full text-gray-500 hover:bg-gray-100"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <button
            type="button"
            className="w-full px-4 py-2.5 rounded-xl border border-purple-200 bg-purple-50/50 hover:bg-purple-100/70 text-sm font-semibold text-purple-800 flex items-center justify-center gap-2 transition"
            onClick={handleCopy}
          >
            {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
            {copied ? 'Link Copied to Clipboard!' : 'Copy Link to Post'}
          </button>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Send directly in DMs
            </div>

            {loading ? (
              <div className="text-sm text-gray-500 py-4 text-center">Loading conversations…</div>
            ) : conversations.length === 0 ? (
              <div className="text-sm text-gray-400 py-4 text-center">No recent conversations</div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {conversations.map((c) => {
                  const isSent = !!sentIds[c.id];
                  const isSending = sendingId === c.id;
                  const label = c.otherUser
                    ? c.otherUser.profile?.fullName || `@${c.otherUser.username}`
                    : `Conversation ${c.id}`;
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-gray-100 hover:border-purple-200 bg-gray-50/50"
                    >
                      <span className="text-sm font-medium text-gray-800 truncate">{label}</span>
                      {c.otherUser && (
                        <button
                          type="button"
                          disabled={isSent || isSending}
                          onClick={() => handleSendToDM(c)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition shrink-0 ${
                            isSent
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-60'
                          }`}
                        >
                          {isSent ? (
                            <>
                              <Check size={12} /> Sent
                            </>
                          ) : isSending ? (
                            'Sending...'
                          ) : (
                            <>
                              <Send size={12} /> Send
                            </>
                          )}
                        </button>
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

