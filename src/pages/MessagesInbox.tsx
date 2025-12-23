import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageCircle, Clock, Circle } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { fetchConversations, fetchMessages, type Conversation } from '../api/messages';

type InboxConversation = Conversation;

export default function MessagesInbox() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [conversations, setConversations] = useState<InboxConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadByConv, setUnreadByConv] = useState<Record<string, number>>({});

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await fetchConversations();
        if (!mounted) return;
        setConversations(data);
        try {
          const slice = data.slice(0, 30);
          const results = await Promise.all(
            slice.map(async (c) => {
              const msgs = await fetchMessages(c.id, 50);
              const unread = msgs.reduce((n, m) => n + ((user && m.sender !== user._id && (!m.readBy || !m.readBy.includes(user._id))) ? 1 : 0), 0);
              return { id: c.id, unread };
            })
          );
          if (!mounted) return;
          const map: Record<string, number> = {};
          for (const r of results) map[r.id] = r.unread;
          setUnreadByConv(map);
        } catch {}
      } catch (e) {
        if (!mounted) return;
        setConversations([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [user]);

  const formatTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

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
              {conversations.map((conv) => (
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
                      {((unreadByConv[conv.id] ?? conv.unreadCount) || 0) > 0 && (
                        <Circle className="w-3 h-3 text-emerald-400 absolute -top-1 -right-1 fill-emerald-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-gray-900 truncate">{conv.otherUser?.profile?.fullName || conv.otherUser?.username || 'Unknown'}</p>
                        <span className="flex items-center gap-1 text-[11px] text-gray-400">
                          <Clock size={12} />
                          {formatTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-0.5 truncate">{conv.lastMessage}</p>
                    </div>
                    {((unreadByConv[conv.id] ?? conv.unreadCount) || 0) > 0 && (
                      <span className="text-[11px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">
                        {unreadByConv[conv.id] ?? conv.unreadCount}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </motion.div>
    </Layout>
  );
}
