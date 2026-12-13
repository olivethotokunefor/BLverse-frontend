import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  Tv,
  Users,
  X,
} from 'lucide-react';
import Layout from '../components/Layout';
import {
  createWatchParty,
  getWatchParty,
  listWatchParties,
  sendWatchMessage,
  syncWatchTimer,
  type WatchMessage,
  type WatchPartyRoom,
} from '../api/watchParty';
import { useAuth } from '../contexts/AuthContext';
import { connectSocket, getSocket, onSocket } from '../realtime/socket';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Textarea,
} from '../components/ui';

function formatClock(totalSeconds: number) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function WatchParty() {
  const { partyId } = useParams<{ partyId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Lobby state
  const [rooms, setRooms] = useState<WatchPartyRoom[]>([]);
  const [lobbyLoading, setLobbyLoading] = useState(true);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newDrama, setNewDrama] = useState('');
  const [newEp, setNewEp] = useState('1');
  const [newTitle, setNewTitle] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [creating, setCreating] = useState(false);

  // Active room state
  const [room, setRoom] = useState<WatchPartyRoom | null>(null);
  const [roomLoading, setRoomLoading] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [messages, setMessages] = useState<WatchMessage[]>([]);
  const [msgText, setMsgText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [displaySeconds, setDisplaySeconds] = useState(0);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const loadLobby = async () => {
    try {
      setLobbyLoading(true);
      setLobbyError(null);
      const res = await listWatchParties();
      setRooms(res.items || []);
    } catch (err: any) {
      setLobbyError(err?.message || 'Could not load watch-along rooms.');
    } finally {
      setLobbyLoading(false);
    }
  };

  const loadRoom = async (id: string) => {
    try {
      setRoomLoading(true);
      setRoomError(null);
      const res = await getWatchParty(id);
      setRoom(res.party);
      setMessages(res.party.messages || []);
      setDisplaySeconds(res.party.timerSeconds || 0);
    } catch (err: any) {
      setRoomError(err?.message || 'Could not open this watch-along room.');
      setRoom(null);
    } finally {
      setRoomLoading(false);
    }
  };

  useEffect(() => {
    if (partyId) {
      void loadRoom(partyId);
    } else {
      setRoom(null);
      void loadLobby();
    }
  }, [partyId]);

  // Live Socket.IO room subscription
  useEffect(() => {
    if (!partyId) return;
    const s = connectSocket();
    s.emit('join_watchparty', partyId);

    const offMsg = onSocket('watchparty_message', (payload: any) => {
      if (payload?.partyId !== partyId || !payload?.message) return;
      setMessages((prev) =>
        prev.some((m) => m._id === payload.message._id) ? prev : [...prev, payload.message]
      );
    });

    const offSync = onSocket('watchparty_sync', (payload: any) => {
      if (payload?.partyId !== partyId) return;
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              status: payload.status ?? prev.status,
              timerSeconds: payload.timerSeconds ?? prev.timerSeconds,
              timerRunning: payload.timerRunning ?? prev.timerRunning,
              timerUpdatedAt: payload.timerUpdatedAt ?? prev.timerUpdatedAt,
            }
          : prev
      );
      if (typeof payload.timerSeconds === 'number') {
        setDisplaySeconds(payload.timerSeconds);
      }
    });

    return () => {
      getSocket()?.emit('leave_watchparty', partyId);
      offMsg();
      offSync();
    };
  }, [partyId]);

  // Client tick when host timer is running
  useEffect(() => {
    if (!room) return;
    if (!room.timerRunning) {
      setDisplaySeconds(room.timerSeconds || 0);
      return;
    }
    const tick = window.setInterval(() => {
      setDisplaySeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(tick);
  }, [room?.timerRunning, room?.timerSeconds]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const isHost = useMemo(
    () => Boolean(room && user?._id && room.host?._id === user._id),
    [room, user?._id]
  );

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDrama.trim() || creating) return;
    try {
      setCreating(true);
      const res = await createWatchParty({
        dramaTitle: newDrama.trim(),
        episodeNumber: Math.max(parseInt(newEp, 10) || 1, 1),
        title: newTitle.trim() || undefined,
        notes: newNotes.trim() || undefined,
        status: 'live',
      });
      setShowCreate(false);
      setNewDrama('');
      setNewEp('1');
      setNewTitle('');
      setNewNotes('');
      navigate(`/watchparty/${res.party._id}`);
    } catch (err: any) {
      setLobbyError(err?.message || 'Could not create watch-along.');
    } finally {
      setCreating(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyId || !msgText.trim() || sendingMsg) return;
    const text = msgText.trim();
    setMsgText('');
    try {
      setSendingMsg(true);
      const res = await sendWatchMessage(partyId, text);
      setMessages((prev) =>
        prev.some((m) => m._id === res.message._id) ? prev : [...prev, res.message]
      );
    } catch {
      setMsgText(text);
    } finally {
      setSendingMsg(false);
    }
  };

  const handleSync = async (action: 'play' | 'pause' | 'reset', status?: 'ended') => {
    if (!partyId || !isHost) return;
    try {
      const res = await syncWatchTimer(partyId, {
        action,
        seconds: action === 'reset' ? 0 : displaySeconds,
        status,
      });
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              status: res.status,
              timerSeconds: res.timerSeconds,
              timerRunning: res.timerRunning,
            }
          : prev
      );
      setDisplaySeconds(res.timerSeconds);
    } catch {}
  };

  // ROOM VIEW
  if (partyId) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto space-y-5 pb-10">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate('/watchparty')}
              className="inline-flex items-center gap-2 min-h-[44px] px-2 text-sm font-medium text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft size={16} />
              All Watch-Along Rooms
            </button>

            {isHost && room?.status !== 'ended' && (
              <Button variant="outline" size="sm" onClick={() => void handleSync('pause', 'ended')}>
                End Watch-Along
              </Button>
            )}
          </div>

          {roomLoading ? (
            <LoadingState label="Joining watch-along room..." />
          ) : roomError || !room ? (
            <ErrorState
              message={roomError || 'Room not found.'}
              onRetry={() => void loadRoom(partyId)}
            />
          ) : (
            <div className="space-y-5">
              {/* Episode Sync Bar */}
              <section className="bg-white border border-gray-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                        room.status === 'ended'
                          ? 'bg-gray-100 text-gray-600'
                          : 'bg-rose text-white'
                      }`}
                    >
                      {room.status === 'ended' ? 'Ended' : 'LIVE Watch-Along'}
                    </span>
                    <span className="text-xs text-gray-600 inline-flex items-center gap-1">
                      <Users size={13} /> {room.participantsCount} fans
                    </span>
                    <span className="text-xs text-gray-500">Hosted by @{room.host?.username}</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{room.title}</h1>
                  <p className="text-sm text-gray-600">
                    {room.dramaTitle} · Episode {room.episodeNumber}
                    {room.notes ? ` — ${room.notes}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
                  <div>
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                      Episode Sync Timer
                    </span>
                    <span className="text-2xl font-bold text-gray-900 tabular-nums">
                      {formatClock(displaySeconds)}
                    </span>
                  </div>

                  {isHost && room.status !== 'ended' && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => void handleSync(room.timerRunning ? 'pause' : 'play')}
                      >
                        {room.timerRunning ? <Pause size={15} /> : <Play size={15} />}
                        {room.timerRunning ? 'Pause' : 'Start'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleSync('reset')}
                        title="Reset to 00:00"
                      >
                        <RotateCcw size={15} />
                      </Button>
                    </div>
                  )}
                </div>
              </section>

              {/* Live Watch-Along Chat */}
              <section className="bg-white border border-gray-200 rounded-xl flex flex-col h-[520px]">
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-900">Live Episode Reactions</span>
                  <span className="text-xs text-gray-500">
                    Hit Play on your player at 00:00 to stay synced
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-gray-500">
                      Say hi and count down to press play together!
                    </div>
                  ) : (
                    messages.map((m) => {
                      const mine = user?._id && m.user === user._id;
                      return (
                        <div
                          key={m._id}
                          className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                        >
                          <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                            <span className="font-semibold text-gray-700">@{m.username}</span>
                            <span className="tabular-nums">
                              @{formatClock(m.episodeTimestampSec || 0)}
                            </span>
                          </div>
                          <div
                            className={`max-w-[82%] px-3.5 py-2 rounded-xl text-sm break-words ${
                              mine
                                ? 'bg-gray-900 text-white'
                                : 'bg-gray-100 text-gray-900'
                            }`}
                          >
                            {m.content}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="p-3 border-t border-gray-200 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    disabled={room.status === 'ended'}
                    placeholder={
                      room.status === 'ended'
                        ? 'This watch-along has ended.'
                        : 'React live to the episode...'
                    }
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-gray-300 bg-white text-base text-gray-900 placeholder:text-gray-400 focus:border-rose"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={room.status === 'ended' || sendingMsg || !msgText.trim()}
                  >
                    <Send size={15} />
                    Send
                  </Button>
                </form>
              </section>
            </div>
          )}
        </div>
      </Layout>
    );
  }

  // LOBBY VIEW
  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="Watch-Along Rooms"
          subtitle="Sync up an episode timer with other fans and react together in real time."
          actions={
            <Button variant="primary" size="sm" onClick={() => setShowCreate(true)}>
              <Plus size={16} /> Host Watch-Along
            </Button>
          }
        />

        {lobbyLoading ? (
          <LoadingState label="Loading active watch-along rooms..." />
        ) : lobbyError ? (
          <ErrorState message={lobbyError} onRetry={() => void loadLobby()} />
        ) : rooms.length === 0 ? (
          <EmptyState
            icon={<Tv size={22} />}
            title="No live watch-alongs right now"
            description="Start a synced watch-along room for tonight's new episode or a weekend rewatch."
            actionLabel="Host Watch-Along"
            onAction={() => setShowCreate(true)}
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((r) => (
              <div
                key={r._id}
                className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-rose-tint text-rose text-xs font-semibold uppercase">
                      {r.status}
                    </span>
                    <span className="text-xs text-gray-500 inline-flex items-center gap-1 tabular-nums">
                      <Clock size={12} /> {formatClock(r.timerSeconds)}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-gray-900">{r.title}</h2>
                  <p className="text-sm text-rose font-medium">
                    {r.dramaTitle} · Ep {r.episodeNumber}
                  </p>
                  {r.notes && <p className="text-sm text-gray-600 line-clamp-2">{r.notes}</p>}
                </div>

                <div className="pt-3 border-t border-gray-200 flex items-center justify-between">
                  <span className="text-xs text-gray-600">
                    Host @{r.host?.username} · {r.participantsCount} joined
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/watchparty/${r._id}`)}
                  >
                    Join Room
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Host Watch-Along Modal */}
      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Host Watch-Along"
          className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="bg-white border border-gray-200 rounded-t-2xl sm:rounded-xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h2 className="text-lg font-semibold text-gray-900">Host a Watch-Along</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-4">
              <Input
                label="Drama name"
                required
                value={newDrama}
                onChange={(e) => setNewDrama(e.target.value)}
                placeholder="e.g. ThamePo, Bad Buddy, Semantic Error"
              />
              <Input
                label="Episode number"
                type="number"
                min={1}
                value={newEp}
                onChange={(e) => setNewEp(e.target.value)}
              />
              <Input
                label="Room title (optional)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Friday Night Episode 8 Watch!"
              />
              <Textarea
                label="Streaming platform / countdown note (optional)"
                rows={2}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="e.g. Queue up YouTube / iQIYI uncut version at 00:00"
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={creating || !newDrama.trim()}
                >
                  {creating ? 'Creating...' : 'Start Room'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}

