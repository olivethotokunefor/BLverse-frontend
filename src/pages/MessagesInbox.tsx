import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageCircle, Clock, Circle } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchConversations, type Conversation } from '../api/messages';

// The backend now returns real unreadCount via a single aggregation query.
// We no longer fetch all messages per conversation to calculate unread counts.

export default function MessagesInbox() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await fetchConversations();
        if (!mounted) return;
        setConversations(data);
      } catch {
        if (!mounted) return;
        setConversations([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const formatTime = (iso: string) => {
    const date = new Date(iso);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return date.toLocaleDateString([], { weekday: 'short' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-3xl mx-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-purple-600 via-pink-500 to-amber-500 bg-clip-text text-transparent">
              Messages
            </h1>
            <p className="text-sm text-gray-600 mt-1">Your BLVerse DMs and chaos central.</p>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs text-gray-500 bg-white/70 px-3 py-1.5 rounded-full shadow-sm">
            <MessageCircle size={16} className="text-purple-500" />
            <span>{conversations.length} conversations</span>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl border border-purple-50 overflow-hidden">
          {conversations.length === 0 ? (
            <div className="py-16 text-center text-gray-500 text-sm">
              No conversations yet. Start a new chat from a profile or the user search page.
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {conversations.map((conv) => {
                const unread = conv.unreadCount || 0;
                return (
                  <li
                    key={conv.id}
                    className="hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 transition-colors cursor-pointer"
                    onClick={() => conv.otherUser?._id && navigate(`/messages/${conv.otherUser._id}`)}
                  >
                    <div className="flex items-center gap-4 px-5 py-4">
                      <div className="relative">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-semibold shadow-md">
                          {(conv.otherUser?.profile?.fullName || conv.otherUser?.username || 'U')[0]?.toUpperCase()}
                        </div>
                        {unread > 0 && (
                          <Circle className="w-3 h-3 text-emerald-400 absolute -top-1 -right-1 fill-emerald-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className={`font-semibold truncate ${unread > 0 ? 'text-gray-900' : 'text-gray-700'}`}>
                            {conv.otherUser?.profile?.fullName || conv.otherUser?.username || 'Unknown'}
                          </p>
                          <span className="flex items-center gap-1 text-[11px] text-gray-400 shrink-0">
                            <Clock size={12} />
                            {formatTime(conv.lastMessageAt)}
                          </span>
                        </div>
                        <p className={`text-xs mt-0.5 truncate ${unread > 0 ? 'text-gray-800 font-medium' : 'text-gray-500'}`}>
                          {conv.lastMessage || 'No messages yet'}
                        </p>
                      </div>
                      {unread > 0 && (
                        <span className="text-[11px] bg-purple-500 text-white px-2 py-0.5 rounded-full font-semibold shrink-0">
                          {unread}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </motion.div>
    </Layout>
  );
}
