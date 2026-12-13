import { Fragment, type FormEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Download,
  Info,
  Mic,
  Paperclip,
  Pause,
  Play,
  Search,
  Send,
  StopCircle,
  X,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserById, type UserProfile } from '../api/users';
import {
  deleteMessage as apiDeleteMessage,
  editMessage as apiEditMessage,
  fetchConversations,
  fetchMessages as apiFetchMessages,
  getOrCreateConversation,
  markDelivered as apiMarkDelivered,
  markRead as apiMarkRead,
  reactToMessage,
  searchMessages as apiSearchMessages,
  sendMedia as apiSendMedia,
  sendText as apiSendText,
  sendTyping,
  unreactMessage,
  type ChatMessage,
  type Conversation,
} from '../api/messages';
import { connectSocket, joinConversation, joinUserRoom, onSocket } from '../realtime/socket';
import { API_ORIGIN } from '../api/client';
import { Button, EmptyState, ErrorState, LoadingState } from '../components/ui';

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
  const [error, setError] = useState<string | null>(null);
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
  type LinkPreview = {
    url: string;
    title: string;
    description: string;
    image: string;
    siteName: string;
    domain: string;
    author?: string;
    thumbnail?: string;
  };
  const [linkPreviews, setLinkPreviews] = useState<Record<string, LinkPreview[]>>({});

  const resolveMediaUrl = (u?: string) => {
    if (!u) return '';
    return /^https?:\/\//i.test(u) ? u : `${API_ORIGIN}${u}`;
  };

  const lastSeenId = useMemo(() => {
    const mine = messages.filter(
      (m) => m.sender === user?._id && (m.readBy || []).includes(chatId || '')
    );
    return mine.length ? mine[mine.length - 1].id : null;
  }, [messages, user, chatId]);

  const mediaDownloadUrl = (u?: string) => {
    const url = resolveMediaUrl(u);
    if (!url) return '';
    try {
      const parsed = new URL(url);
      if (/res\.cloudinary\.com/i.test(parsed.hostname)) {
        if (!parsed.searchParams.has('fl_attachment')) {
          parsed.searchParams.set('fl_attachment', '1');
        }
        return parsed.toString();
      }
    } catch {}
    return `${url}?download=1`;
  };

  const VoiceNote = ({ src, isMine }: { src: string; isMine: boolean }) => {
    const aRef = useRef<HTMLAudioElement | null>(null);
    const [playing, setPlaying] = useState(false);
    const [cur, setCur] = useState(0);
    const [dur, setDur] = useState(0);
    useEffect(() => {
      const a = aRef.current;
      if (!a) return;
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
      const a = aRef.current;
      if (!a) return;
      if (a.paused) {
        a.play()
          .then(() => setPlaying(true))
          .catch(() => {});
      } else {
        a.pause();
        setPlaying(false);
      }
    };
    const seek = (v: number) => {
      const a = aRef.current;
      if (!a) return;
      a.currentTime = Math.min(Math.max(0, v), dur || 0);
    };
    const fmt = (s: number) => {
      const m = Math.floor(s / 60);
      const ss = Math.floor(s % 60);
      return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    };

    return (
      <div
        className={`flex items-center gap-2 px-1 py-1 rounded-lg max-w-full overflow-hidden ${
          isMine ? 'text-white' : 'text-gray-900'
        }`}
      >
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? 'Pause voice note' : 'Play voice note'}
          className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center shrink-0 ${
            isMine ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
          }`}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <input
          type="range"
          min={0}
          max={dur || 0}
          step={0.1}
          value={Math.min(cur, dur || 0)}
          onChange={(e) => seek(parseFloat(e.target.value))}
          aria-label="Seek audio"
          className="flex-1 min-w-[90px] accent-rose"
        />
        <span className="text-xs tabular-nums opacity-85 shrink-0">
          {fmt(cur)} / {fmt(dur || 0)}
        </span>
        <a
          href={`${src}?download=1`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Download voice note"
          className={`min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-full shrink-0 ${
            isMine ? 'hover:bg-white/20 text-white' : 'hover:bg-gray-100 text-gray-700'
          }`}
        >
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
    return () => {
      mounted = false;
    };
  }, [forwardOpen]);

  const loadChat = async () => {
    if (!chatId || !user) return;
    setLoading(true);
    setError(null);
    try {
      const other = await fetchUserById(chatId);
      setOtherUser(other);
      const convo = await getOrCreateConversation(chatId);
      setConversationId(convo.id);
      const msgs = await apiFetchMessages(convo.id, 50);
      setMessages(msgs);
      if (msgs.length) {
        try {
          await apiMarkRead(convo.id);
        } catch {}
        try {
          await apiMarkDelivered(convo.id);
        } catch {}
      }
    } catch (err) {
      console.error('Error loading chat', err);
      setError('Could not load conversation.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadChat();
  }, [chatId, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!chatId || !user || !input.trim()) return;
    try {
      setSending(true);
      if (editingMsg) {
        const updated = await apiEditMessage(editingMsg.id, input.trim());
        setMessages((prev) =>
          prev.map((m) => (m.id === updated.id ? { ...m, content: updated.content } : m))
        );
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
        if (u.origin === window.location.origin) {
          return navigate(`${u.pathname}${u.search}${u.hash}`);
        }
        window.open(url, '_blank');
      }
    } catch {}
  };

  useEffect(() => {
    const rx = /(https?:\/\/[^\s]+|\/[\w\-#?=&%.\/]+(?:#[^\s]*)?)/g;
    const isSameOrigin = (u: string) => {
      try {
        const x = new URL(u);
        return x.origin === window.location.origin;
      } catch {
        return false;
      }
    };
    const parseCommunityPostId = (u: string) => {
      try {
        if (u.startsWith('/')) {
          const hash = u.split('#')[1] || '';
          if (hash.startsWith('post-')) return hash.replace('post-', '');
          return null;
        }
        if (/^https?:\/\//i.test(u) && isSameOrigin(u)) {
          const url = new URL(u);
          const h = (url.hash || '').replace('#', '');
          if (h.startsWith('post-')) return h.replace('post-', '');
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
                const thumb = p?.mediaUrl
                  ? resolveMediaUrl(p.mediaUrl)
                  : p?.user?.profile?.avatar
                  ? resolveMediaUrl(p.user.profile.avatar)
                  : '';
                previews.push({
                  url,
                  title: p.content?.slice(0, 80) || 'Community post',
                  description: '',
                  image: thumb,
                  siteName: window.location.host,
                  domain: window.location.host,
                  author,
                  thumbnail: thumb,
                });
                continue;
              }
            }
            if (url.startsWith('/')) {
              previews.push({
                url,
                title: 'BLverse Link',
                description: url,
                image: '',
                siteName: window.location.host,
                domain: window.location.host,
              });
            } else if (/^https?:\/\//i.test(url)) {
              const r = await fetch(
                `${API_ORIGIN}/api/link/preview?url=${encodeURIComponent(url)}`
              );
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

  const renderTextWithLinks = (text: string, isMine: boolean) => {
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
          className={`underline break-words ${isMine ? 'text-white' : 'text-rose'}`}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          onClick={(e) => {
            if (isExternal) return;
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
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msg.id
              ? { ...m, reactions: (m.reactions || []).filter((r) => r.user !== user?._id) }
              : m
          )
        );
      } else {
        await reactToMessage(msg.id, '❤️');
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msg.id
              ? {
                  ...m,
                  reactions: [
                    ...(m.reactions || []).filter((r) => r.user !== user?._id),
                    { user: user!._id, emoji: '❤️' },
                  ],
                }
              : m
          )
        );
      }
    } catch {}
  };

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (recordingTimerRef.current) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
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
        stream.getTracks().forEach((t) => t.stop());
        if (recordingTimerRef.current) {
          window.clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        recordingStartedAtRef.current = null;
        setRecordingSeconds(0);
      };
      mediaRecorderRef.current = mr;
      mr.start();
      recordingStartedAtRef.current = Date.now();
      setRecordingSeconds(0);
      if (recordingTimerRef.current) window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = window.setInterval(() => {
        if (recordingStartedAtRef.current) {
          const secs = Math.floor((Date.now() - recordingStartedAtRef.current) / 1000);
          setRecordingSeconds(secs);
        }
      }, 500);
      setIsRecording(true);
    } catch (err) {
      console.error('Mic permission or recording failed', err);
      if (recordingTimerRef.current) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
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
        setMessages((prev) =>
          prev.map((m) =>
            data.messageIds.includes(m.id)
              ? { ...m, readBy: Array.from(new Set([...(m.readBy || []), data.reader])) }
              : m
          )
        );
      }
    });
    const offUpdated = onSocket('message_updated', (data: any) => {
      if (data.conversationId === conversationId) {
        setMessages((prev) =>
          prev.map((m) => (m.id === data.id ? { ...m, content: data.content } : m))
        );
      }
    });
    const offTyping = onSocket('typing', (data: any) => {
      if (data.conversationId === conversationId && data.from === chatId) {
        setIsOtherTyping(!!data.typing);
      }
    });
    const offDeleted = onSocket('message_deleted', (data: any) => {
      if (data.conversationId === conversationId) {
        setMessages((prev) => prev.filter((m) => m.id !== data.messageId));
      }
    });
    return () => {
      offCreated();
      offRead();
      offUpdated();
      offTyping();
      offDeleted();
    };
  }, [user, conversationId, chatId]);

  useEffect(() => {
    if (conversationId) joinConversation(conversationId);
  }, [conversationId]);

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
        setTimeout(() => {
          const newHeight = el.scrollHeight;
          el.scrollTop = newHeight - prevHeight;
        }, 0);
      } catch {
      } finally {
        setLoadingOlder(false);
      }
    }
  };

  if (loading) {
    return (
      <Layout>
        <LoadingState label="Opening conversation..." />
      </Layout>
    );
  }

  if (error || !otherUser) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto py-8 space-y-4">
          <ErrorState
            message={error || 'Conversation not found.'}
            onRetry={() => void loadChat()}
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
      <div className="max-w-3xl mx-auto h-[calc(100dvh-9rem)] md:h-[calc(100dvh-4.5rem)] flex flex-col bg-white border border-gray-200 rounded-xl overflow-hidden">
        {/* Top Chat Header */}
        <header className="flex items-center gap-2 px-3 py-2.5 border-b border-gray-200 bg-white shrink-0">
          <button
            type="button"
            onClick={() => navigate('/messages')}
            aria-label="Back to messages"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
          >
            <ArrowLeft size={20} />
          </button>

          <button
            type="button"
            onClick={() => navigate(`/messages/${chatId}/info`)}
            className="flex-1 min-w-0 flex items-center gap-3 text-left min-h-[44px] rounded-lg px-1 hover:bg-gray-50"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-10 h-10 rounded-full object-cover border border-gray-200 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-semibold shrink-0">
                {displayName[0]?.toUpperCase() || 'U'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-gray-900 truncate leading-tight">
                {displayName}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {isOtherTyping ? (
                  <span className="text-rose font-medium">typing...</span>
                ) : (
                  `@${otherUser.username}`
                )}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search in chat"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
          >
            <Search size={19} />
          </button>

          <button
            type="button"
            onClick={() => navigate(`/messages/${chatId}/info`)}
            aria-label="Chat info"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
          >
            <Info size={19} />
          </button>
        </header>

        {/* Search In Chat Bar */}
        {searchOpen && (
          <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 shrink-0">
            <div className="relative flex items-center gap-2">
              <label htmlFor="chat-search-input" className="sr-only">
                Search messages
              </label>
              <input
                id="chat-search-input"
                value={searchQuery}
                onChange={async (e) => {
                  setSearchQuery(e.target.value);
                  if (conversationId && e.target.value.trim()) {
                    try {
                      const res = await apiSearchMessages(
                        conversationId,
                        e.target.value.trim(),
                        20
                      );
                      setSearchResults(res);
                    } catch {
                      setSearchResults([]);
                    }
                  } else {
                    setSearchResults([]);
                  }
                }}
                placeholder="Search in conversation..."
                className="flex-1 min-h-[44px] rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                aria-label="Close search"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-200"
              >
                <X size={17} />
              </button>

              {searchResults.length > 0 && (
                <div className="absolute left-0 right-12 top-full z-20 mt-1 bg-white border border-gray-200 rounded-lg max-h-60 overflow-auto divide-y divide-gray-100">
                  {searchResults.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        const el = document.getElementById(`msg-${m.id}`);
                        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        setSearchOpen(false);
                      }}
                      className="w-full min-h-[44px] text-left px-3.5 py-2 text-sm text-gray-800 hover:bg-gray-50 truncate"
                    >
                      {m.content || m.type}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Messages Stream */}
        <div
          ref={listRef}
          onScroll={onScroll}
          className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-4 py-4 space-y-2 bg-gray-50"
        >
          {loadingOlder && (
            <div className="text-center text-xs text-gray-500 py-1">
              Loading earlier messages...
            </div>
          )}

          {messages.length === 0 ? (
            <div className="py-12">
              <EmptyState
                title={`Start chatting with ${displayName}`}
                description="Send a message, photo, or voice note below."
              />
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isMine = msg.sender === user?._id;
              const prev = messages[idx - 1];
              const next = messages[idx + 1];
              const prevSame = prev && prev.sender === msg.sender;
              const nextSame = next && next.sender === msg.sender;
              const topRounded = prevSame ? '' : isMine ? 'rounded-tr-2xl' : 'rounded-tl-2xl';
              const bottomRounded = nextSame ? '' : isMine ? 'rounded-br-sm' : 'rounded-bl-sm';
              const bubbleRadius = `${topRounded} ${bottomRounded}`.trim();

              const showDate = (() => {
                const d0 = idx === 0 ? null : new Date(messages[idx - 1].createdAt).toDateString();
                const d1 = new Date(msg.createdAt).toDateString();
                return d0 !== d1;
              })();

              return (
                <Fragment key={msg.id}>
                  {showDate && (
                    <div className="flex justify-center my-3">
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-white border border-gray-200 text-gray-600">
                        {new Date(msg.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  )}

                  <div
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
                      const x = (e as any).clientX ?? 0;
                      const y = (e as any).clientY ?? 0;
                      longPressTimer.current = window.setTimeout(() => {
                        setContextMsg(msg);
                        setContextAt({ x, y });
                        setContextOpen(true);
                      }, 500);
                    }}
                    onPointerUp={() => {
                      if (longPressTimer.current) {
                        window.clearTimeout(longPressTimer.current);
                        longPressTimer.current = null;
                      }
                    }}
                    onPointerCancel={() => {
                      if (longPressTimer.current) {
                        window.clearTimeout(longPressTimer.current);
                        longPressTimer.current = null;
                      }
                    }}
                    onDoubleClick={() => toggleHeartReaction(msg)}
                  >
                    <motion.div
                      drag="x"
                      dragConstraints={{ left: -10, right: 80 }}
                      dragSnapToOrigin
                      dragMomentum={false}
                      dragElastic={0.12}
                      onDragEnd={(_, info) => {
                        if (info.offset.x > 60) setReplyTo(msg);
                      }}
                      className={`max-w-[78%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 text-base break-words ${
                        isMine
                          ? `bg-rose text-white ${bubbleRadius}`
                          : `bg-white text-gray-900 border border-gray-200 ${bubbleRadius}`
                      }`}
                    >
                      {msg.replyTo && (
                        <div
                          className={`text-xs rounded-md px-2.5 py-1 mb-1.5 ${
                            isMine ? 'bg-black/15 text-white/95' : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          Replying to: {msg.replyTo.content || msg.replyTo.type}
                        </div>
                      )}

                      {msg.type === 'text' && <span>{renderTextWithLinks(msg.content, isMine)}</span>}

                      {msg.type === 'text' && (linkPreviews[msg.id]?.length || 0) > 0 && (
                        <div className="mt-2 space-y-2">
                          {linkPreviews[msg.id]!.map((pv, pvIdx) => (
                            <button
                              key={pvIdx}
                              type="button"
                              onClick={() => openLink(pv.url)}
                              className={`w-full text-left rounded-lg overflow-hidden border ${
                                isMine
                                  ? 'border-white/25 bg-black/10'
                                  : 'border-gray-200 bg-gray-50'
                              }`}
                            >
                              {pv.image ? (
                                <div className="w-full h-36 bg-gray-200 overflow-hidden">
                                  <img
                                    src={pv.image}
                                    alt={pv.title || 'Link preview'}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ) : null}
                              <div className="p-2.5">
                                <div
                                  className={`text-sm font-semibold truncate ${
                                    isMine ? 'text-white' : 'text-gray-900'
                                  }`}
                                >
                                  {pv.title || pv.url}
                                </div>
                                {pv.description && (
                                  <div
                                    className={`text-xs mt-1 line-clamp-2 ${
                                      isMine ? 'text-white/85' : 'text-gray-600'
                                    }`}
                                  >
                                    {pv.description}
                                  </div>
                                )}
                                <div
                                  className={`mt-1.5 text-xs flex items-center gap-2 ${
                                    isMine ? 'text-white/75' : 'text-gray-500'
                                  }`}
                                >
                                  <span className="truncate">{pv.domain || pv.siteName || ''}</span>
                                  {pv.author && <span className="truncate">· {pv.author}</span>}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      {msg.type === 'image' && msg.mediaUrl && (
                        <div className="relative inline-block">
                          <img
                            src={resolveMediaUrl(msg.mediaUrl)}
                            alt="Chat attachment"
                            className="rounded-lg max-w-full h-auto object-contain"
                          />
                          <a
                            href={mediaDownloadUrl(msg.mediaUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Download image"
                            className="absolute top-1.5 right-1.5 w-9 h-9 rounded-full bg-white/90 text-gray-800 hover:bg-white flex items-center justify-center border border-gray-200"
                          >
                            <Download size={14} />
                          </a>
                        </div>
                      )}

                      {msg.type === 'audio' && msg.mediaUrl && (
                        <VoiceNote src={resolveMediaUrl(msg.mediaUrl)} isMine={isMine} />
                      )}

                      {msg.reactions && msg.reactions.length > 0 && (
                        <div className="mt-1.5 flex gap-1 flex-wrap">
                          {Array.from(
                            new Map(
                              msg.reactions.map((r) => [
                                r.emoji,
                                msg.reactions!.filter((x) => x.emoji === r.emoji).length,
                              ])
                            ).entries()
                          ).map(([emoji, count]) => (
                            <span
                              key={emoji as string}
                              className={`px-1.5 py-0.5 rounded-full text-xs ${
                                isMine ? 'bg-black/20 text-white' : 'bg-gray-100 text-gray-800'
                              }`}
                            >
                              {emoji} {count as number}
                            </span>
                          ))}
                        </div>
                      )}

                      <div
                        className={`flex items-center justify-end gap-2 mt-1 text-[11px] ${
                          isMine ? 'text-white/80' : 'text-gray-500'
                        }`}
                      >
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {isMine && msg.id === lastSeenId && <span>· Seen</span>}
                      </div>
                    </motion.div>
                  </div>
                </Fragment>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Fixed Bottom Input Bar */}
        <form
          onSubmit={handleSend}
          className="border-t border-gray-200 bg-white px-3 py-2.5 flex flex-col gap-2 shrink-0"
        >
          {replyTo && (
            <div className="text-xs bg-gray-100 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2 text-gray-700">
              <span className="truncate">Replying to: {replyTo.content || replyTo.type}</span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                aria-label="Cancel reply"
                className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center text-gray-600 hover:text-gray-900"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {editingMsg && (
            <div className="text-xs bg-rose-tint text-rose rounded-lg px-3 py-1.5 flex items-center justify-between gap-2">
              <span className="truncate font-medium">Editing message</span>
              <button
                type="button"
                onClick={() => {
                  setEditingMsg(null);
                  setInput('');
                }}
                aria-label="Cancel editing"
                className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,audio/*"
            hidden
            onChange={onFileChange}
          />

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onPickFile}
              aria-label="Attach photo or audio"
              className="min-w-[44px] min-h-[44px] rounded-lg inline-flex items-center justify-center text-gray-600 hover:bg-gray-100 hover:text-gray-900 shrink-0"
            >
              <Paperclip size={19} />
            </button>

            {isRecording && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-rose-tint text-rose rounded-md text-xs font-semibold shrink-0 tabular-nums">
                <span className="inline-block w-2 h-2 rounded-full bg-rose animate-pulse" />
                <span>
                  {String(Math.floor(recordingSeconds / 60)).padStart(2, '0')}:
                  {String(recordingSeconds % 60).padStart(2, '0')}
                </span>
              </div>
            )}

            <label htmlFor="chat-message-input" className="sr-only">
              Message
            </label>
            <input
              id="chat-message-input"
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (typingTimer.current) window.clearTimeout(typingTimer.current);
                void sendTyping(chatId!, true);
                typingTimer.current = window.setTimeout(() => {
                  void sendTyping(chatId!, false);
                }, 1200);
              }}
              placeholder="Message..."
              className="flex-1 min-w-0 min-h-[44px] rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-base text-gray-900 placeholder:text-gray-400 focus:border-rose"
            />

            <button
              type="button"
              onClick={toggleRecording}
              aria-label={isRecording ? 'Stop recording' : 'Record voice note'}
              className={`min-w-[44px] min-h-[44px] rounded-lg inline-flex items-center justify-center shrink-0 transition-colors ${
                isRecording
                  ? 'bg-rose text-white'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              {isRecording ? <StopCircle size={19} /> : <Mic size={19} />}
            </button>

            <Button
              type="submit"
              variant="primary"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="px-3.5"
            >
              <Send size={18} />
            </Button>
          </div>
        </form>
      </div>

      {/* Forward Modal */}
      {forwardOpen && forwardingMsg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Forward message"
          className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setForwardOpen(false)}
        >
          <div
            className="bg-white border border-gray-200 rounded-t-2xl sm:rounded-xl w-full sm:max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-semibold text-base text-gray-900">Forward message</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setForwardOpen(false)}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-3 max-h-[60vh] overflow-auto">
              {forwardLoading ? (
                <div className="py-10 text-center text-gray-500 text-sm">Loading chats...</div>
              ) : forwardList.length === 0 ? (
                <div className="py-10 text-center text-gray-500 text-sm">
                  No conversations yet.
                </div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {forwardList.map((c) => {
                    const name =
                      c.otherUser?.profile?.fullName || c.otherUser?.username || 'Reader';
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          className="w-full min-h-[44px] px-3 py-2.5 flex items-center gap-3 hover:bg-gray-50 rounded-lg"
                          onClick={async () => {
                            try {
                              const to = c.otherUser?._id;
                              if (!to) return;
                              if (forwardingMsg.type === 'text') {
                                await apiSendText(to, forwardingMsg.content);
                              } else if (forwardingMsg.mediaUrl) {
                                const res = await fetch(resolveMediaUrl(forwardingMsg.mediaUrl));
                                const blob = await res.blob();
                                await apiSendMedia(
                                  to,
                                  blob,
                                  forwardingMsg.mediaUrl.split('/').pop()
                                );
                              }
                              setForwardOpen(false);
                              setForwardingMsg(null);
                            } catch {}
                          }}
                        >
                          <div className="w-9 h-9 rounded-full bg-gray-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                            {name[0]?.toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0 text-left">
                            <div className="text-sm font-medium text-gray-900 truncate">
                              {name}
                            </div>
                            <div className="text-xs text-gray-500 truncate">{c.lastMessage}</div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Context Menu */}
      {contextOpen && contextMsg && contextAt && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => setContextOpen(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div
            className="absolute bg-white rounded-xl border border-gray-200 text-sm overflow-hidden"
            style={{
              left: Math.min(contextAt.x, window.innerWidth - 230),
              top: Math.min(contextAt.y, window.innerHeight - 280),
              width: 224,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-2 border-b border-gray-200 font-semibold text-gray-900">
              Message options
            </div>
            <ul className="p-1 divide-y divide-gray-100">
              <li className="px-2 py-1.5">
                <div className="flex justify-between gap-1">
                  {reactionEmojis.map((em) => (
                    <button
                      key={em}
                      type="button"
                      className="min-w-[32px] min-h-[32px] text-base rounded hover:bg-gray-100"
                      onClick={async () => {
                        try {
                          const mine = (contextMsg.reactions || []).find(
                            (r) => r.user === user?._id
                          );
                          if (mine && mine.emoji === em) {
                            await unreactMessage(contextMsg.id);
                            setMessages((prev) =>
                              prev.map((m) =>
                                m.id === contextMsg.id
                                  ? {
                                      ...m,
                                      reactions: (m.reactions || []).filter(
                                        (r) => r.user !== user?._id
                                      ),
                                    }
                                  : m
                              )
                            );
                          } else {
                            await reactToMessage(contextMsg.id, em);
                            setMessages((prev) =>
                              prev.map((m) =>
                                m.id === contextMsg.id
                                  ? {
                                      ...m,
                                      reactions: [
                                        ...(m.reactions || []).filter(
                                          (r) => r.user !== user?._id
                                        ),
                                        { user: user!._id, emoji: em },
                                      ],
                                    }
                                  : m
                              )
                            );
                          }
                        } catch {
                        } finally {
                          setContextOpen(false);
                        }
                      }}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </li>
              <li>
                <button
                  type="button"
                  className="w-full min-h-[40px] text-left px-3 py-1.5 text-gray-800 hover:bg-gray-50"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        contextMsg.type === 'text'
                          ? contextMsg.content
                          : contextMsg.mediaUrl
                          ? API_ORIGIN + contextMsg.mediaUrl
                          : ''
                      );
                    } catch {
                    } finally {
                      setContextOpen(false);
                    }
                  }}
                >
                  Copy
                </button>
              </li>
              {contextMsg.mediaUrl && (
                <li>
                  <a
                    className="min-h-[40px] flex items-center w-full text-left px-3 py-1.5 text-gray-800 hover:bg-gray-50"
                    href={mediaDownloadUrl(contextMsg.mediaUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setContextOpen(false)}
                  >
                    Download
                  </a>
                </li>
              )}
              <li>
                <button
                  type="button"
                  className="w-full min-h-[40px] text-left px-3 py-1.5 text-gray-800 hover:bg-gray-50"
                  onClick={() => {
                    setReplyTo(contextMsg);
                    setContextOpen(false);
                  }}
                >
                  Reply
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="w-full min-h-[40px] text-left px-3 py-1.5 text-gray-800 hover:bg-gray-50"
                  onClick={() => {
                    setForwardingMsg(contextMsg);
                    setForwardOpen(true);
                    setContextOpen(false);
                  }}
                >
                  Forward
                </button>
              </li>
              {contextMsg.sender === user?._id && contextMsg.type === 'text' && (
                <li>
                  <button
                    type="button"
                    className="w-full min-h-[40px] text-left px-3 py-1.5 text-gray-800 hover:bg-gray-50"
                    onClick={() => {
                      setEditingMsg(contextMsg);
                      setInput(contextMsg.content);
                      setContextOpen(false);
                    }}
                  >
                    Edit
                  </button>
                </li>
              )}
              {contextMsg.sender === user?._id && (
                <li>
                  <button
                    type="button"
                    className="w-full min-h-[40px] text-left px-3 py-1.5 text-rose hover:bg-rose-tint"
                    onClick={async () => {
                      try {
                        await apiDeleteMessage(contextMsg.id);
                        setMessages((prev) => prev.filter((m) => m.id !== contextMsg.id));
                      } catch {
                      } finally {
                        setContextOpen(false);
                      }
                    }}
                  >
                    Delete
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </Layout>
  );
}
