import type { FormEvent } from 'react';
import { useEffect, useRef, useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Send, Paperclip, Mic, StopCircle, Search, Download, Play, Pause } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserById, type UserProfile } from '../api/users';
import { getOrCreateConversation, fetchMessages as apiFetchMessages, sendText as apiSendText, sendMedia as apiSendMedia, markRead as apiMarkRead, sendTyping, markDelivered as apiMarkDelivered, deleteMessage as apiDeleteMessage, searchMessages as apiSearchMessages, reactToMessage, unreactMessage, editMessage as apiEditMessage, fetchConversations, type ChatMessage, type Conversation } from '../api/messages';
import { connectSocket, joinConversation, joinUserRoom, onSocket } from '../realtime/socket';
import { API_ORIGIN } from '../api/client';

export default function ChatPage() {
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [otherUser, setOtherUser] = useState<UserProfile | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const typingTimer = useRef<number | null>(null);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ChatMessage[]>([]);
  const reactionEmojis = ['❤️', '😂', '👍', '😮', '😢', '🙏'];
  const [contextOpen, setContextOpen] = useState(false);
  const [contextAt, setContextAt] = useState<{ x: number; y: number } | null>(null);
  const [contextMsg, setContextMsg] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const longPressTimer = useRef<number | null>(null);
  const [forwardOpen, setForwardOpen] = useState(false);
  const [forwardingMsg, setForwardingMsg] = useState<ChatMessage | null>(null);
  const [forwardList, setForwardList] = useState<Conversation[]>([]);
  const [forwardLoading, setForwardLoading] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  type LinkPreview = { url: string; title: string; description: string; image: string; siteName: string; domain: string; author?: string; thumbnail?: string };
  const [linkPreviews, setLinkPreviews] = useState<Record<string, LinkPreview[]>>({});

  // Resolve media URL: if absolute, use as-is; else prefix API_ORIGIN
  const resolveMediaUrl = (u?: string) => {
    if (!u) return '';
    return /^https?:\/\//i.test(u) ? u : `${API_ORIGIN}${u}`;
  };

  // Last outgoing message that has been seen by the other user (for the "Seen" label)
  const lastSeenId = useMemo(() => {
    const mine = messages.filter(
      (m) => m.sender === user?._id && (m.readBy || []).includes(chatId || '')
    );
    return mine.length ? mine[mine.length - 1].id : null;
  }, [messages, user, chatId]);

  // Compute a download-friendly URL: our API uses ?download=1; Cloudinary uses fl_attachment
  const mediaDownloadUrl = (u?: string) => {
    const url = resolveMediaUrl(u);
    if (!url) return '';
    try {
      const parsed = new URL(url);
      if (/res\.cloudinary\.com/i.test(parsed.hostname)) {
        // Add fl_attachment if not present
        if (!parsed.searchParams.has('fl_attachment')) {
          parsed.searchParams.set('fl_attachment', '1');
        }
        return parsed.toString();
      }
    } catch {}
    // Default to our server download param
    return `${url}?download=1`;
  };

  // WhatsApp-style voice note UI
  const VoiceNote = ({ src, isMine }: { src: string; isMine: boolean }) => {
    const aRef = useRef<HTMLAudioElement | null>(null);
    const [playing, setPlaying] = useState(false);
    const [cur, setCur] = useState(0);
    const [dur, setDur] = useState(0);
    useEffect(() => {
      const a = aRef.current; if (!a) return;
      const onTime = () => setCur(a.currentTime || 0);
      const onMeta = () => setDur(a.duration || 0);
      const onEnd = () => setPlaying(false);
      a.addEventListener('timeupdate', onTime);
      a.addEventListener('loadedmetadata', onMeta);
      a.addEventListener('ended', onEnd);
      return () => {
        a.removeEventListener('timeupdate', onTime);
        a.removeEventListener('loadedmetadata', onMeta);
        a.removeEventListener('ended', onEnd);
      };
    }, []);
    const toggle = () => {
      const a = aRef.current; if (!a) return;
      if (a.paused) { a.play().then(() => setPlaying(true)).catch(() => {}); }
      else { a.pause(); setPlaying(false); }
    };
    const seek = (v: number) => {
      const a = aRef.current; if (!a) return;
      a.currentTime = Math.min(Math.max(0, v), dur || 0);
    };
    const fmt = (s: number) => {
      const m = Math.floor(s / 60); const ss = Math.floor(s % 60);
      return `${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;
    };

  return (
      <div className={`flex items-center gap-3 px-2 py-1.5 rounded-full max-w-full overflow-hidden ${isMine ? 'bg-white/15 text-white' : 'bg-gray-100 text-gray-800'}`}>
        <button type="button" onClick={toggle} className={`w-8 h-8 rounded-full flex items-center justify-center ${isMine ? 'bg-white/20 hover:bg-white/30' : 'bg-white hover:bg-gray-50'} shadow`}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
        <input type="range" min={0} max={dur || 0} step={0.1} value={Math.min(cur, dur || 0)} onChange={(e) => seek(parseFloat(e.target.value))} className="flex-1 min-w-0 accent-purple-500" />
        <span className="text-[11px] tabular-nums opacity-80 shrink-0">{fmt(cur)} / {fmt(dur || 0)}</span>
        <a href={`${src}?download=1`} target="_blank" rel="noopener noreferrer" title="Download voice note" className={`shrink-0 p-1.5 rounded-full ${isMine ? 'bg-white/20 hover:bg-white/30' : 'bg-white hover:bg-gray-50'} shadow`}>
          <Download size={14} />
        </a>
        <audio ref={aRef} src={src} preload="metadata" className="hidden" />
      </div>
    );
  };

  useEffect(() => {
    if (!forwardOpen) return;
    let mounted = true;
    (async () => {
      try {
        setForwardLoading(true);
        const list = await fetchConversations();
        if (!mounted) return;
        setForwardList(list);
      } catch {
        if (!mounted) return;
        setForwardList([]);
      } finally {
        if (mounted) setForwardLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [forwardOpen]);

  useEffect(() => {
    if (!chatId || !user) return;
    (async () => {
      try {
        const other = await fetchUserById(chatId);
        setOtherUser(other);
        const convo = await getOrCreateConversation(chatId);
        setConversationId(convo.id);
        const msgs = await apiFetchMessages(convo.id, 50);
        setMessages(msgs);
        if (msgs.length) {
          try { await apiMarkRead(convo.id); } catch {}
          try { await apiMarkDelivered(convo.id); } catch {}
        }
      } catch (error) {
        console.error('Error loading chat', error);
      } finally {
        setLoading(false);
      }
    })();
  }, [chatId, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!chatId || !user || !input.trim()) return;
    try {
      setSending(true);
      // If editing an existing text message
      if (editingMsg) {
        const updated = await apiEditMessage(editingMsg.id, input.trim());
        setMessages((prev) => prev.map((m) => (m.id === updated.id ? { ...m, content: updated.content } : m)));
        setEditingMsg(null);
        setInput('');
      } else {
        const sent = await apiSendText(chatId, input.trim(), replyTo?.id);
        setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
        setInput('');
        setReplyTo(null);
      }
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setSending(false);
    }
  };

  const openLink = (url: string) => {
    try {
      if (url.startsWith('/')) return navigate(url);
      if (/^https?:\/\//i.test(url)) {
        const u = new URL(url);
        if (u.origin === window.location.origin) return navigate(`${u.pathname}${u.search}${u.hash}`);
        window.open(url, '_blank');
      }
    } catch {}
  };

  useEffect(() => {
    const rx = /(https?:\/\/[^\s]+|\/[\w\-#?=&%.\/]+(?:#[^\s]*)?)/g;
    const isSameOrigin = (u: string) => {
      try { const x = new URL(u); return x.origin === window.location.origin; } catch { return false; }
    };
    const parseCommunityPostId = (u: string) => {
      try {
        if (u.startsWith('/')) {
          const hash = u.split('#')[1] || '';
          if (hash.startsWith('post-')) return hash.replace('post-','');
          return null;
        }
        if (/^https?:\/\//i.test(u) && isSameOrigin(u)) {
          const url = new URL(u);
          const h = (url.hash || '').replace('#','');
          if (h.startsWith('post-')) return h.replace('post-','');
        }
      } catch {}
      return null;
    };
    const toProcess: { id: string; urls: string[] }[] = [];
    for (const m of messages) {
      if (m.type !== 'text' || linkPreviews[m.id] !== undefined) continue;
      const text = m.content || '';
      const urls = Array.from(text.matchAll(rx)).map((mm) => mm[0]);
      const uniq = Array.from(new Set(urls));
      if (uniq.length === 0) continue;
      toProcess.push({ id: m.id, urls: uniq });
    }
    if (toProcess.length === 0) return;
    (async () => {
      for (const msg of toProcess) {
        const previews: LinkPreview[] = [];
        for (const url of msg.urls) {
          try {
            const postId = parseCommunityPostId(url);
            if (postId) {
              const resp = await fetch(`${API_ORIGIN}/api/community/posts/${postId}`);
              if (resp.ok) {
                const p = await resp.json();
                const author = p?.user?.profile?.fullName || p?.user?.username || '';
                const thumb = p?.mediaUrl ? resolveMediaUrl(p.mediaUrl) : (p?.user?.profile?.avatar ? resolveMediaUrl(p.user.profile.avatar) : '');
                previews.push({ url, title: p.content?.slice(0, 80) || 'Community post', description: '', image: thumb, siteName: window.location.host, domain: window.location.host, author, thumbnail: thumb });
                continue;
              }
            }
            if (url.startsWith('/')) {
              previews.push({ url, title: 'BLverse Link', description: url, image: '', siteName: window.location.host, domain: window.location.host });
            } else if (/^https?:\/\//i.test(url)) {
              const r = await fetch(`${API_ORIGIN}/api/link/preview?url=${encodeURIComponent(url)}`);
              const data = await r.json();
              previews.push({ ...data });
            }
          } catch {}
        }
        setLinkPreviews((prev) => ({ ...prev, [msg.id]: previews }));
      }
    })();
  }, [messages]);

  const onPickFile = () => fileInputRef.current?.click();
  const onFileChange: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const f = e.target.files?.[0];
    if (!f || !chatId) return;
    try {
      setSending(true);
      const sent = await apiSendMedia(chatId, f);
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
    } catch (err) {
      console.error('Failed to send media', err);
    } finally {
      setSending(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // (camera capture removed per request)

  const renderTextWithLinks = (text: string) => {
    const rx = /(https?:\/\/[^\s]+|\/[\w\-#?=&%.\/]+)/g;
    const out: any[] = [];
    let last = 0;
    let i = 0;
    let m: RegExpExecArray | null;
    while ((m = rx.exec(text)) !== null) {
      if (m.index > last) out.push(text.slice(last, m.index));
      const url = m[0];
      const isHttp = /^https?:\/\//i.test(url);
      const isSameOrigin = isHttp && url.startsWith(window.location.origin);
      const isExternal = isHttp && !isSameOrigin;
      out.push(
        <a
          key={`lnk-${i++}`}
          href={url}
          className="text-purple-600 underline hover:text-purple-700 break-words"
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          onClick={(e) => {
            if (isExternal) return; // let browser open new tab
            e.preventDefault();
            try {
              if (url.startsWith('/')) {
                navigate(url);
              } else if (isSameOrigin) {
                const u = new URL(url);
                navigate(`${u.pathname}${u.search}${u.hash}`);
              }
            } catch {}
          }}
        >
          {url}
        </a>
      );
      last = m.index + url.length;
    }
    if (last < text.length) out.push(text.slice(last));
    return <>{out}</>;
  };

  

  const toggleHeartReaction = async (msg: ChatMessage) => {
    try {
      const mine = (msg.reactions || []).find((r) => r.user === user?._id);
      if (mine && mine.emoji === '❤️') {
        await unreactMessage(msg.id);
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, reactions: (m.reactions || []).filter((r) => r.user !== user?._id) } : m)));
      } else {
        await reactToMessage(msg.id, '❤️');
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, reactions: [...(m.reactions || []).filter((r) => r.user !== user?._id), { user: user!._id, emoji: '❤️' }] } : m)));
      }
    } catch {}
  };

  const toggleRecording = async () => {
    if (isRecording) {
      // stop
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (recordingTimerRef.current) { window.clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
      recordingStartedAtRef.current = null;
      setRecordingSeconds(0);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (blob.size > 0 && chatId) {
          try {
            setSending(true);
            const sent = await apiSendMedia(chatId, blob, 'voice.webm');
            setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]));
          } catch (err) {
            console.error('Failed to send voice note', err);
          } finally {
            setSending(false);
          }
        }
        // stop all tracks
        stream.getTracks().forEach((t) => t.stop());
        if (recordingTimerRef.current) { window.clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
        recordingStartedAtRef.current = null;
        setRecordingSeconds(0);
      };
      mediaRecorderRef.current = mr;
      mr.start();
      recordingStartedAtRef.current = Date.now();
      setRecordingSeconds(0);
      if (recordingTimerRef.current) { window.clearInterval(recordingTimerRef.current); }
      recordingTimerRef.current = window.setInterval(() => {
        if (recordingStartedAtRef.current) {
          const secs = Math.floor((Date.now() - recordingStartedAtRef.current) / 1000);
          setRecordingSeconds(secs);
        }
      }, 500);
      setIsRecording(true);
    } catch (err) {
      console.error('Mic permission or recording failed', err);
      if (recordingTimerRef.current) { window.clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
      recordingStartedAtRef.current = null;
      setRecordingSeconds(0);
    }
  };

  useEffect(() => {
    if (!user) return;
    connectSocket();
    joinUserRoom(user._id);
    const offCreated = onSocket('message_created', (data: any) => {
      if (data.conversationId === conversationId) {
        setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
        if (data.sender !== user._id && conversationId) {
          void apiMarkRead(conversationId);
          void apiMarkDelivered(conversationId);
        }
      }
    });
    const offRead = onSocket('messages_read', (data: any) => {
      if (data.conversationId === conversationId) {
        setMessages((prev) => prev.map((m) => (data.messageIds.includes(m.id) ? { ...m, readBy: Array.from(new Set([...(m.readBy || []), data.reader])) } : m)));
      }
    });
    const offUpdated = onSocket('message_updated', (data: any) => {
      if (data.conversationId === conversationId) {
        setMessages((prev) => prev.map((m) => (m.id === data.id ? { ...m, content: data.content } : m)));
      }
    });
    const offTyping = onSocket('typing', (data: any) => {
      if (data.conversationId === conversationId && data.from === chatId) setIsOtherTyping(!!data.typing);
    });
    const offDeleted = onSocket('message_deleted', (data: any) => {
      if (data.conversationId === conversationId) setMessages((prev) => prev.filter((m) => m.id !== data.messageId));
    });
    return () => { offCreated(); offRead(); offUpdated(); offTyping(); offDeleted(); };
  }, [user, conversationId, chatId]);

  useEffect(() => {
    if (conversationId) joinConversation(conversationId);
  }, [conversationId]);

  // Infinite scroll: load older messages when near top
  const onScroll = async () => {
    const el = listRef.current;
    if (!el || loadingOlder || !hasMore || !conversationId) return;
    if (el.scrollTop < 80) {
      setLoadingOlder(true);
      const oldest = messages[0];
      const before = oldest?.createdAt;
      const prevHeight = el.scrollHeight;
      try {
        const older = await apiFetchMessages(conversationId, 50, before);
        if (older.length === 0) setHasMore(false);
        setMessages((prev) => {
          const combined = [...older, ...prev];
          const seen = new Set<string>();
          return combined.filter((m) => {
            if (seen.has(m.id)) return false;
            seen.add(m.id);
            return true;
          });
        });
        // maintain scroll position
        setTimeout(() => {
          const newHeight = el.scrollHeight;
          el.scrollTop = newHeight - prevHeight;
        }, 0);
      } catch {}
      finally {
        setLoadingOlder(false);
      }
    }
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

  if (!otherUser) {
    return (
      <Layout>
        <div className="text-center py-24 text-gray-600">Conversation not found.</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-3xl mx-auto h-[calc(100vh-7rem)] flex flex-col bg-white rounded-3xl shadow-2xl border border-purple-50 overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-purple-50 via-pink-50 to-amber-50">
          <button
            onClick={() => navigate('/messages')}
            className="p-1.5 rounded-full hover:bg-white/70 transition-colors"
          >
            <ArrowLeft size={18} className="text-gray-700" />
          </button>
          <button
            onClick={() => navigate(`/messages/${chatId}/info`) }
            className="w-9 h-9 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-semibold shadow-md hover:scale-105 transition-transform"
            title="View chat info"
          >
            {(otherUser.profile?.fullName || otherUser.username)[0]?.toUpperCase()}
          </button>
          <button
            onClick={() => navigate(`/messages/${chatId}/info`) }
            className="flex-1 min-w-0 text-left hover:text-purple-700"
            title="View chat info"
          >
            <p className="text-sm font-semibold text-gray-900 truncate">{otherUser.profile?.fullName || otherUser.username}</p>
            <p className="text-[11px] text-gray-500 truncate">@{otherUser.username}</p>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              className="p-1.5 rounded-full hover:bg-white/70 transition-colors"
              title="Search in chat"
            >
              <Search size={18} className="text-gray-700" />
            </button>
          </div>
          {isOtherTyping && (
            <div className="text-xs text-purple-600">typing…</div>
          )}
        {forwardOpen && forwardingMsg && (
          <div className="fixed inset-0 z-50" onClick={() => setForwardOpen(false)}>
            <div className="absolute inset-0 bg-black/30" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-xl shadow-2xl w-[92vw] max-w-md">
              <div className="px-4 py-3 border-b flex items-center justify-between">
                <div className="font-semibold text-sm">Forward message</div>
                <button className="text-gray-500" onClick={() => setForwardOpen(false)}>×</button>
              </div>
              <div className="p-3 max-h-[60vh] overflow-auto">
                {forwardLoading ? (
                  <div className="py-12 text-center text-gray-500 text-sm">Loading chats…</div>
                ) : forwardList.length === 0 ? (
                  <div className="py-12 text-center text-gray-500 text-sm">No conversations yet.</div>
                ) : (
                  <ul className="divide-y">
                    {forwardList.map((c) => (
                      <li key={c.id}>
                        <button
                          className="w-full px-3 py-2 flex items-center gap-3 hover:bg-gray-50"
                          onClick={async () => {
                            try {
                              const to = c.otherUser?._id;
                              if (!to) return;
                              if (forwardingMsg.type === 'text') {
                                await apiSendText(to, forwardingMsg.content);
                              } else if (forwardingMsg.mediaUrl) {
                                const res = await fetch(resolveMediaUrl(forwardingMsg.mediaUrl));
                                const blob = await res.blob();
                                await apiSendMedia(to, blob, forwardingMsg.mediaUrl.split('/').pop());
                              }
                              setForwardOpen(false);
                              setForwardingMsg(null);
                            } catch {}
                          }}
                        >
                          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 text-white text-xs font-semibold flex items-center justify-center">
                            {(c.otherUser?.profile?.fullName || c.otherUser?.username || 'U')[0]?.toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0 text-left">
                            <div className="text-sm font-medium truncate">{c.otherUser?.profile?.fullName || c.otherUser?.username || 'Unknown'}</div>
                            <div className="text-[11px] text-gray-500 truncate">{c.lastMessage}</div>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
        </div>

        {searchOpen && (
          <div className="px-4 py-2 border-b bg-white">
            <div className="relative">
              <input
                value={searchQuery}
                onChange={async (e) => {
                  setSearchQuery(e.target.value);
                  if (conversationId && e.target.value.trim()) {
                    try { const res = await apiSearchMessages(conversationId, e.target.value.trim(), 20); setSearchResults(res); } catch { setSearchResults([]); }
                  } else {
                    setSearchResults([]);
                  }
                }}
                placeholder="Search in chat"
                className="w-full rounded border px-3 py-2 text-sm"
              />
              {searchResults.length > 0 && (
                <div className="absolute z-10 mt-1 bg-white border rounded shadow max-h-60 overflow-auto w-full text-sm">
                  {searchResults.map((m) => (
                    <button key={m.id} onClick={() => { const el = document.getElementById(`msg-${m.id}`); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); setSearchOpen(false); }} className="block w-full text-left px-3 py-2 hover:bg-gray-100 truncate">
                      {m.content || m.type}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div ref={listRef} onScroll={onScroll} className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-3 space-y-3 bg-gradient-to-b from-slate-50 via-white to-purple-50">
          {loadingOlder && (
            <div className="text-center text-xs text-gray-400">Loading earlier messages…</div>
          )}
          {messages.map((msg, idx) => {
            const isMine = msg.sender === user?._id;
            const prev = messages[idx - 1];
            const next = messages[idx + 1];
            const prevSame = prev && prev.sender === msg.sender;
            const nextSame = next && next.sender === msg.sender;
            const topRounded = prevSame ? '' : (isMine ? 'rounded-tr-2xl' : 'rounded-tl-2xl');
            const bottomRounded = nextSame ? '' : (isMine ? 'rounded-br-sm' : 'rounded-bl-sm');
            const bubbleRadius = `${topRounded} ${bottomRounded}`.trim();
            const showDate = (() => {
              const d0 = idx === 0 ? null : new Date(messages[idx - 1].createdAt).toDateString();
              const d1 = new Date(msg.createdAt).toDateString();
              return d0 !== d1;
            })();
            return (
              <div
                key={msg.id}
                id={`msg-${msg.id}`}
                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContextMsg(msg);
                  setContextAt({ x: e.clientX, y: e.clientY });
                  setContextOpen(true);
                }}
                onPointerDown={(e) => {
                  if (longPressTimer.current) window.clearTimeout(longPressTimer.current);
                  const x = (e as any).clientX ?? 0; const y = (e as any).clientY ?? 0;
                  longPressTimer.current = window.setTimeout(() => {
                    setContextMsg(msg);
                    setContextAt({ x, y });
                    setContextOpen(true);
                  }, 500);
                }}
                onPointerUp={() => { if (longPressTimer.current) { window.clearTimeout(longPressTimer.current); longPressTimer.current = null; } }}
                onPointerCancel={() => { if (longPressTimer.current) { window.clearTimeout(longPressTimer.current); longPressTimer.current = null; } }}
                onDoubleClick={() => toggleHeartReaction(msg)}
              >
                {showDate && (
                  <div className="w-full flex justify-center my-2">
                    <span className="px-3 py-1 rounded-full text-[11px] bg-gray-100 text-gray-600">
                      {new Date(msg.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
                <motion.div
                  drag="x"
                  dragConstraints={{ left: -10, right: 90 }}
                  dragSnapToOrigin
                  dragMomentum={false}
                  dragElastic={0.12}
                  onDragEnd={(_, info) => {
                    if (info.offset.x > 60) setReplyTo(msg);
                  }}
                  className={`max-w-[70%] rounded-2xl px-3 py-2 text-sm shadow-sm break-words ${
                    isMine
                      ? `bg-gradient-to-r from-purple-500 to-pink-500 text-white ${bubbleRadius}`
                      : `bg-white text-gray-800 border border-gray-100 ${bubbleRadius}`
                  }`}
                >
                  {msg.replyTo && (
                    <div className={`${isMine ? 'bg-white/10' : 'bg-gray-100'} text-xs rounded px-2 py-1 mb-1 opacity-80`}>Replying to: {msg.replyTo.content || msg.replyTo.type}</div>
                  )}
                  {msg.type === 'text' && <span>{renderTextWithLinks(msg.content)}</span>}
                  {msg.type === 'text' && (linkPreviews[msg.id]?.length || 0) > 0 && (
                    <div className="mt-2 space-y-2">
                      {linkPreviews[msg.id]!.map((pv, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => openLink(pv.url)}
                          className={`w-full text-left rounded-xl overflow-hidden border ${isMine ? 'border-white/20 bg-white/10' : 'border-gray-200 bg-gray-50'}`}
                        >
                          {pv.image ? (
                            <div className="w-full h-40 bg-gray-200 overflow-hidden">
                              <img src={pv.image} alt="" className="w-full h-full object-cover" />
                            </div>
                          ) : null}
                          <div className="p-3">
                            <div className={`text-sm font-semibold truncate ${isMine ? 'text-white' : 'text-gray-900'}`}>{pv.title || pv.url}</div>
                            {pv.description && (
                              <div className={`text-xs mt-1 line-clamp-2 ${isMine ? 'text-white/80' : 'text-gray-600'}`}>{pv.description}</div>
                            )}
                            <div className={`mt-2 text-[11px] flex items-center gap-2 ${isMine ? 'text-white/70' : 'text-gray-500'}`}>
                              <span className="truncate">{pv.domain || pv.siteName || ''}</span>
                              {pv.author && (
                                <span className="truncate">• by {pv.author}</span>
                              )}
                            </div>
                            {pv.author && pv.thumbnail && (
                              <div className="mt-1 flex items-center gap-2">
                                <img src={pv.thumbnail} alt="" className="w-5 h-5 rounded-full object-cover" />
                                <span className={`text-xs ${isMine ? 'text-white/80' : 'text-gray-600'}`}>{pv.author}</span>
                              </div>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {msg.type === 'image' && msg.mediaUrl && (
                    <div className="relative inline-block">
                      <img
                        src={resolveMediaUrl(msg.mediaUrl)}
                        alt="image"
                        className="rounded-lg max-w-full h-auto object-contain"
                      />
                      <a
                        href={mediaDownloadUrl(msg.mediaUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`absolute top-1 right-1 p-1.5 rounded-full shadow ${isMine ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-white text-gray-700 hover:bg-gray-100'}`}
                        title="Download image"
                      >
                        <Download size={14} />
                      </a>
                    </div>
                  )}
                  {msg.type === 'audio' && msg.mediaUrl && (
                    <VoiceNote src={resolveMediaUrl(msg.mediaUrl)} isMine={isMine} />
                  )}
                  {msg.reactions && msg.reactions.length > 0 && (
                    <div className={`mt-1 flex gap-1 flex-wrap ${isMine ? 'text-white/90' : 'text-gray-600'}`}>
                      {Array.from(new Map(msg.reactions.map(r => [r.emoji, msg.reactions!.filter(x => x.emoji === r.emoji).length])).entries()).map(([emoji, count]) => (
                        <span key={emoji as string} className={`px-1.5 py-0.5 rounded-full text-[10px] ${isMine ? 'bg-white/10' : 'bg-gray-100'}`}>{emoji} {count as number}</span>
                      ))}
                    </div>
                  )}
                  <div className={`flex items-center gap-2 mt-1 text-[10px] ${isMine ? 'text-white/80' : 'text-gray-400'}`}>
                    <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    {isMine && msg.id === lastSeenId && (
                      <span className="ml-2">Seen</span>
                    )}
                  </div>
                </motion.div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={handleSend}
          className="border-t border-gray-100 bg-white px-3 py-2 flex flex-col gap-2"
        >
          {replyTo && (
            <div className="text-xs bg-gray-100 rounded px-2 py-1 flex items-center justify-between">
              <span className="truncate">Replying to: {replyTo.content || replyTo.type}</span>
              <button type="button" onClick={() => setReplyTo(null)} className="text-gray-500 px-1">×</button>
            </div>
          )}
          <input ref={fileInputRef} type="file" accept="image/*,audio/*" hidden onChange={onFileChange} />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onPickFile}
              className="p-2 rounded-full hover:bg-purple-50 text-gray-500 hover:text-purple-600 transition-colors"
              title="Attach image or audio"
            >
              <Paperclip size={18} />
            </button>
            {isRecording && (
              <div className="flex items-center gap-2 px-2 py-1 bg-red-50 text-red-600 rounded-full text-xs">
                <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span>
                  {String(Math.floor(recordingSeconds / 60)).padStart(2, '0')}
                  :
                  {String(recordingSeconds % 60).padStart(2, '0')}
                </span>
              </div>
            )}
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              // typing indicator debounce
              if (typingTimer.current) window.clearTimeout(typingTimer.current);
              void sendTyping(chatId!, true);
              typingTimer.current = window.setTimeout(() => { void sendTyping(chatId!, false); }, 1200);
            }}
            placeholder="Send a message..."
            className="flex-1 min-w-0 rounded-full border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent"
          />
          <button
            type="button"
            onClick={toggleRecording}
            className={`p-2 rounded-full ${isRecording ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'hover:bg-purple-50 text-gray-500 hover:text-purple-600'} transition-colors`}
            title={isRecording ? 'Stop recording' : 'Record voice note'}
          >
            {isRecording ? <StopCircle size={18} /> : <Mic size={18} />}
          </button>
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="p-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed transition-all"
          >
            <Send size={18} />
          </button>
          </div>
        </form>

        {contextOpen && contextMsg && contextAt && (
          <div className="fixed inset-0 z-50" onClick={() => setContextOpen(false)} onContextMenu={(e) => e.preventDefault()}>
            <div className="absolute bg-white shadow-lg rounded-md border text-sm" style={{ left: Math.min(contextAt.x, window.innerWidth - 220), top: Math.min(contextAt.y, window.innerHeight - 220), width: 220 }} onClick={(e) => e.stopPropagation()}>
              <div className="px-3 py-2 border-b font-medium">Message options</div>
              <ul className="p-1">
                <li><button className="w-full text-left px-2 py-1 hover:bg-gray-50" onClick={async () => { try { await navigator.clipboard.writeText(contextMsg.type === 'text' ? contextMsg.content : (contextMsg.mediaUrl ? (API_ORIGIN + contextMsg.mediaUrl) : '')); } catch {} finally { setContextOpen(false); } }}>Copy</button></li>
                {contextMsg.mediaUrl && (
                  <li>
                    <a
                      className="block w-full text-left px-2 py-1 hover:bg-gray-50"
                      href={mediaDownloadUrl(contextMsg.mediaUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setContextOpen(false)}
                    >
                      Download
                    </a>
                  </li>
                )}
                <li className="px-2 py-1">
                  <div className="flex gap-2">
                    {reactionEmojis.map((e) => (
                      <button key={e} className="text-base" onClick={async () => { try { const mine = (contextMsg.reactions || []).find(r => r.user === user?._id); if (mine && mine.emoji === e) { await unreactMessage(contextMsg.id); setMessages(prev => prev.map(m => m.id === contextMsg.id ? { ...m, reactions: (m.reactions || []).filter(r => r.user !== user?._id) } : m)); } else { await reactToMessage(contextMsg.id, e); setMessages(prev => prev.map(m => m.id === contextMsg.id ? { ...m, reactions: [...(m.reactions || []).filter(r => r.user !== user?._id), { user: user!._id, emoji: e }] } : m)); } } catch {} finally { setContextOpen(false); } }}>{e}</button>
                    ))}
                  </div>
                </li>
                <li><button className="w-full text-left px-2 py-1 hover:bg-gray-50" onClick={() => { setReplyTo(contextMsg); setContextOpen(false); }}>Reply</button></li>
                <li><button className="w-full text-left px-2 py-1 hover:bg-gray-50" onClick={() => { setForwardingMsg(contextMsg); setForwardOpen(true); setContextOpen(false); }}>Forward</button></li>
                {contextMsg.sender === user?._id && contextMsg.type === 'text' && (
                  <li><button className="w-full text-left px-2 py-1 hover:bg-gray-50" onClick={() => { setEditingMsg(contextMsg); setInput(contextMsg.content); setContextOpen(false); }}>Edit</button></li>
                )}
                {contextMsg.sender === user?._id && (
                  <li><button className="w-full text-left px-2 py-1 hover:bg-gray-50 text-red-600" onClick={async () => { try { await apiDeleteMessage(contextMsg.id); setMessages(prev => prev.filter(m => m.id !== contextMsg.id)); } catch {} finally { setContextOpen(false); } }}>Delete</button></li>
                )}
              </ul>
            </div>
          </div>
        )}
      </motion.div>
    </Layout>
  );
}
