import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, MessageCircle, UserPlus } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchConversations, type Conversation } from '../api/messages';
import { resolveMediaUrl } from '../utils/media';
import { Button, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';

export default function MessagesInbox() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInbox = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchConversations();
      setConversations(data);
    } catch {
      setError('Could not load your conversations. Please try again.');
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadInbox();
  }, []);

  const formatTime = (iso: string) => {
    if (!iso) return '';
    const date = new Date(iso);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'short' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="Messages"
          subtitle="Direct conversations with friends."
          actions={
            <Button variant="primary" size="sm" onClick={() => navigate('/search/users')}>
              <UserPlus size={16} /> New chat
            </Button>
          }
        />

        {loading ? (
          <LoadingState label="Loading messages..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadInbox()} />
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={<MessageCircle size={20} />}
            title="No messages yet"
            description="Find a friend to start your first conversation."
            actionLabel="Find friends"
            onAction={() => navigate('/search/users')}
          />
        ) : (
          <div className="border border-gray-200 rounded-xl bg-white overflow-hidden divide-y divide-gray-200">
            {conversations.map((conv) => {
              const unread = conv.unreadCount || 0;
              const name =
                conv.otherUser?.profile?.fullName || conv.otherUser?.username || 'Reader';
              const avatar = conv.otherUser?.profile?.avatar
                ? resolveMediaUrl(conv.otherUser.profile.avatar)
                : '';

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() =>
                    conv.otherUser?._id && navigate(`/messages/${conv.otherUser._id}`)
                  }
                  className="w-full min-h-[72px] px-4 py-3.5 flex items-center gap-3.5 text-left hover:bg-gray-50 transition-colors"
                >
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={name}
                      className="w-12 h-12 rounded-full object-cover border border-gray-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gray-900 text-white flex items-center justify-center text-base font-semibold shrink-0">
                      {name[0]?.toUpperCase() || 'U'}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-base truncate ${
                          unread > 0 ? 'font-bold text-gray-900' : 'font-semibold text-gray-900'
                        }`}
                      >
                        {name}
                      </span>
                      <span className="text-xs text-gray-500 shrink-0">
                        {formatTime(conv.lastMessageAt)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p
                        className={`text-sm truncate ${
                          unread > 0 ? 'text-gray-900 font-medium' : 'text-gray-600'
                        }`}
                      >
                        {conv.lastMessage || 'No messages yet'}
                      </p>

                      {unread > 0 ? (
                        <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-rose text-white text-xs font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                          {unread > 99 ? '99+' : unread}
                        </span>
                      ) : (
                        <ChevronRight size={16} className="text-gray-400 shrink-0" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
