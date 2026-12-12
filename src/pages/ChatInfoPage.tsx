import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { fetchUserById, type UserProfile } from '../api/users';
import { getOrCreateConversation, fetchMessages, type ChatMessage } from '../api/messages';
import { resolveMediaUrl } from '../utils/media';

export default function ChatInfoPage() {
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const [otherUser, setOtherUser] = useState<UserProfile | null>(null);
  const [media, setMedia] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!chatId) return;
    let mounted = true;
    (async () => {
      try {
        const u = await fetchUserById(chatId);
        if (!mounted) return;
        setOtherUser(u);
        const convo = await getOrCreateConversation(chatId);
        if (!mounted) return;
        const msgs = await fetchMessages(convo.id, 200);
        if (!mounted) return;
        setMedia(msgs.filter((m) => m.type === 'image' || m.type === 'audio'));
      } catch (e) {
        setOtherUser(null);
        setMedia([]);
      } finally {
        setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [chatId]);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500" />
        </div>
      </Layout>
    );
  }

  if (!otherUser) {
    return (
      <Layout>
        <div className="text-center py-24 text-gray-600">User not found.</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl shadow-2xl border border-purple-50 overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-4 border-b bg-gradient-to-r from-purple-50 via-pink-50 to-amber-50">
            <button onClick={() => navigate(`/messages/${chatId}`)} className="text-sm text-gray-600 hover:text-gray-900">Back to chat</button>
          </div>
          <div className="p-5 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-lg font-semibold">
              {(otherUser.profile?.fullName || otherUser.username)[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-lg font-semibold text-gray-900 truncate">{otherUser.profile?.fullName || otherUser.username}</div>
              <div className="text-sm text-gray-500 truncate">@{otherUser.username}</div>
            </div>
            <button
              onClick={() => navigate(`/profile/${otherUser._id}`)}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-semibold shadow hover:shadow-md"
            >
              View Profile
            </button>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl border border-purple-50 overflow-hidden">
          <div className="px-5 py-3 border-b text-sm font-semibold text-gray-800">Shared Media</div>
          <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {media.length === 0 && (
              <div className="col-span-full text-center text-gray-500 text-sm py-8">No media in this chat yet.</div>
            )}
            {media.map((m) => (
              m.type === 'image' && m.mediaUrl ? (
                <a key={m.id} href={resolveMediaUrl(m.mediaUrl)} target="_blank" rel="noreferrer" className="block">
                  <img src={resolveMediaUrl(m.mediaUrl)} alt="shared" className="w-full h-32 object-cover rounded-lg border" />
                </a>
              ) : (
                <div key={m.id} className="col-span-full sm:col-span-2 flex items-center gap-2 bg-gray-50 border rounded-lg p-2">
                  <audio controls src={resolveMediaUrl(m.mediaUrl || '')} className="w-full" />
                </div>
              )
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
