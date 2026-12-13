import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchUserById, type UserProfile } from '../api/users';
import { fetchMessages, getOrCreateConversation, type ChatMessage } from '../api/messages';
import { resolveMediaUrl } from '../utils/media';
import { Button, EmptyState, ErrorState, LoadingState } from '../components/ui';

export default function ChatInfoPage() {
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const [otherUser, setOtherUser] = useState<UserProfile | null>(null);
  const [media, setMedia] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInfo = async () => {
    if (!chatId) return;
    setLoading(true);
    setError(null);
    try {
      const u = await fetchUserById(chatId);
      setOtherUser(u);
      const convo = await getOrCreateConversation(chatId);
      const msgs = await fetchMessages(convo.id, 200);
      setMedia(msgs.filter((m) => m.type === 'image' || m.type === 'audio'));
    } catch {
      setError('Could not load chat details.');
      setOtherUser(null);
      setMedia([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadInfo();
  }, [chatId]);

  if (loading) {
    return (
      <Layout>
        <LoadingState label="Loading chat details..." />
      </Layout>
    );
  }

  if (error || !otherUser) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto py-8 space-y-4">
          <ErrorState
            message={error || 'User not found.'}
            onRetry={() => void loadInfo()}
          />
          <div className="text-center">
            <Button variant="outline" onClick={() => navigate('/messages')}>
              Back to messages
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  const displayName = otherUser.profile?.fullName || otherUser.username;
  const avatarUrl = otherUser.profile?.avatar ? resolveMediaUrl(otherUser.profile.avatar) : '';

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        <div>
          <Button variant="outline" size="sm" onClick={() => navigate(`/messages/${chatId}`)}>
            <ArrowLeft size={16} /> Back to chat
          </Button>
        </div>

        {/* User Details Card */}
        <section className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-16 h-16 rounded-full object-cover border border-gray-200 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gray-900 text-white flex items-center justify-center text-xl font-semibold shrink-0">
                {displayName[0]?.toUpperCase() || 'U'}
              </div>
            )}

            <div className="min-w-0 space-y-0.5">
              <h1 className="text-xl font-bold text-gray-900 truncate">{displayName}</h1>
              <p className="text-sm text-gray-600 truncate">@{otherUser.username}</p>
              {otherUser.profile?.country && (
                <p className="text-xs text-gray-500">{otherUser.profile.country}</p>
              )}
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate(`/profile/${otherUser.username || otherUser._id}`)}
          >
            View profile
          </Button>
        </section>

        {/* Shared Media */}
        <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">Shared Media</h2>
            <span className="text-xs text-gray-500 tabular-nums">{media.length} items</span>
          </div>

          <div className="p-4">
            {media.length === 0 ? (
              <EmptyState
                icon={<ImageIcon size={20} />}
                title="No shared media yet"
                description="Photos and voice notes shared in this chat will appear here."
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {media.map((m) =>
                  m.type === 'image' && m.mediaUrl ? (
                    <a
                      key={m.id}
                      href={resolveMediaUrl(m.mediaUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg overflow-hidden border border-gray-200 aspect-square bg-gray-100"
                    >
                      <img
                        src={resolveMediaUrl(m.mediaUrl)}
                        alt="Shared chat media"
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ) : (
                    <div
                      key={m.id}
                      className="col-span-full sm:col-span-2 flex items-center bg-gray-50 border border-gray-200 rounded-lg p-2.5"
                    >
                      <audio controls src={resolveMediaUrl(m.mediaUrl || '')} className="w-full" />
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
