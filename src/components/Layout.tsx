import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Menu, X, Search, Home, Users, Film, BookOpen, CalendarDays, Newspaper, MessageCircle, Star, LogOut, Bell, Heart, Bot, BookmarkCheck } from 'lucide-react';
import { fetchConversations } from '../api/messages';
import { connectSocket, onSocket, joinUserRoom } from '../realtime/socket';
import { fetchNotifications, fetchUnreadNotificationsCount, markAllNotificationsRead, markNotificationsRead, type NotificationItem } from '../api/notifications';
import OnboardingModal from './OnboardingModal';
type LayoutProps = {
  children: ReactNode;
  hideHeader?: boolean;
};

export default function Layout({ children, hideHeader = false }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();
  const { user, signOut, refreshProfile } = useAuth();
  const [unread, setUnread] = useState(0);
  const [notifUnread, setNotifUnread] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifItems, setNotifItems] = useState<NotificationItem[]>([]);

  const navItems = [
    { icon: Home, label: 'Home', path: '/home' },
    { icon: Users, label: 'Community', path: '/community' },
    { icon: Film, label: 'BLDB', path: '/bldb' },
    { icon: BookmarkCheck, label: 'My Watchlist', path: '/watchlist' },
    { icon: Heart, label: 'Ships', path: '/ships' },
    { icon: Bot, label: 'BL AI', path: '/recommender' },
    { icon: BookOpen, label: 'Fanfiction', path: '/fanfiction' },
    { icon: BookOpen, label: 'Currently Reading', path: '/currently-reading' },
    { icon: CalendarDays, label: 'BL Calendar', path: '/calendar' },
    { icon: Newspaper, label: 'BL News', path: '/news' },
    { icon: MessageCircle, label: 'Messages', path: '/messages' },
    { icon: Star, label: "Editors' Picks", path: '/editors-picks' },
  ];

  useEffect(() => {
    if (!user) return;
    connectSocket();
    joinUserRoom(user._id);
    // Ask for browser notification permission once
    if ('Notification' in window && Notification.permission === 'default') {
      try { void Notification.requestPermission(); } catch {}
    }
    const refresh = async () => {
      try {
        const convos = await fetchConversations();
        const total = convos.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
        setUnread(total);
      } catch {
        setUnread(0);
      }
    };
    void refresh();
    const offCreated = onSocket('message_created', async (data: any) => {
      if (data.sender !== user._id) {
        try {
          const convos = await fetchConversations();
          const total = convos.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
          setUnread(total);
          // Show browser notification for new messages if permitted
          const convo = convos.find((c) => c.id === data.conversationId);
          if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
            const name = convo?.otherUser?.profile?.fullName || convo?.otherUser?.username || 'New message';
            const body = data.type === 'text' ? data.content : data.type === 'image' ? 'Photo' : 'Voice note';
            const n = new Notification(`New message from ${name}`, { body });
            n.onclick = () => {
              window.focus();
              if (convo?.otherUser?._id) navigate(`/messages/${convo.otherUser._id}`);
              n.close();
            };
          }
        } catch {}
      }
    });
    const offRead = onSocket('messages_read', (data: any) => {
      if (data.reader === user._id) void refresh();
    });
    return () => { offCreated(); offRead(); };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const refreshNotifCount = async () => {
      try {
        const { unread } = await fetchUnreadNotificationsCount();
        if (!cancelled) setNotifUnread(unread || 0);
      } catch {
        if (!cancelled) setNotifUnread(0);
      }
    };
    void refreshNotifCount();
    const t = window.setInterval(refreshNotifCount, 30000);
    return () => {
      cancelled = true;
      window.clearInterval(t);
    };
  }, [user]);

  const openNotifications = async () => {
    setNotifOpen(true);
    setNotifLoading(true);
    try {
      const data = await fetchNotifications({ limit: 30 });
      setNotifItems(data.items || []);
      try {
        const { unread } = await fetchUnreadNotificationsCount();
        setNotifUnread(unread || 0);
      } catch {}
    } catch {
      setNotifItems([]);
    } finally {
      setNotifLoading(false);
    }
  };

  const formatNotifText = (n: NotificationItem) => {
    const name = n.actor?.profile?.fullName || n.actor?.username || 'Someone';
    if (n.type === 'like') return `${name} liked your post`;
    if (n.type === 'comment') return `${name} commented on your post`;
    if (n.type === 'reply') return `${name} replied to your comment`;
    if (n.type === 'mention') return `${name} mentioned you`;
    if (n.type === 'kudos') return `${name} gave kudos to your work`;
    if (n.type === 'profile_view') return `${name} viewed your profile`;
    if (n.type === 'follow') return `${name} started following you`;
    return `${name} interacted with you`;
  };

  const handleNotifClick = async (n: NotificationItem) => {
    if (!n.readAt) {
      try {
        await markNotificationsRead([n.id]);
        setNotifItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, readAt: new Date().toISOString() } : x)));
        setNotifUnread((c) => Math.max(0, (c || 0) - 1));
      } catch {}
    }
    setNotifOpen(false);
    // Prefer strong deep link to a single community post when available
    if (n.entityType === 'community_post' && n.entityId) {
      navigate(`/community?post=${encodeURIComponent(n.entityId)}`);
      return;
    }
    // Fallback to provided URL
    if (n.url) navigate(n.url);
  };

  const handleNotifMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifItems((prev) => prev.map((x) => (x.readAt ? x : { ...x, readAt: new Date().toISOString() })));
      setNotifUnread(0);
    } catch {}
  };

 const handleSignOut = async () => {
  try {
    await signOut();
    navigate('/', { replace: true });
  } catch (error) {
    console.error('Sign out failed:', error);
  }
};


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50">
      {!hideHeader && (
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-gray-200 shadow-sm">
          <div className="container mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
                {unread > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-semibold rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </button>
              <button
                onClick={() => navigate('/home')}
                className="text-2xl font-bold bg-gradient-to-r from-purple-600 via-pink-500 to-blue-500 bg-clip-text text-transparent"
              >
                BLVerse
              </button>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/search/users')}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Search size={20} />
              </button>
              <button
                onClick={() => (notifOpen ? setNotifOpen(false) : void openNotifications())}
                className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Notifications"
              >
                <Bell size={20} />
                {notifUnread > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-semibold rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                    {notifUnread > 99 ? '99+' : notifUnread}
                  </span>
                )}
              </button>
              <button
                onClick={() => {
                  if (user) {
                    navigate(`/profile/${user.username}`);
                  } else {
                    navigate('/settings/profile');
                  }
                }}
                className="flex items-center gap-2"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-semibold">
                  {user?.username?.[0]?.toUpperCase() || 'U'}
                </div>
                <span className="hidden sm:block text-sm font-medium text-gray-700">
                  {user?.username}
                </span>
              </button>
            </div>
          </div>
        </header>
      )}

      {!hideHeader && (
        <div
          className={`fixed inset-0 bg-black/50 z-30 transition-opacity duration-300 ${
            sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {!hideHeader && (
        <div
          className={`fixed inset-0 bg-black/50 z-40 transition-opacity duration-300 ${
            notifOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={() => setNotifOpen(false)}
        />
      )}

      {!hideHeader && (
        <aside
          className={`fixed top-0 left-0 h-full w-72 bg-white shadow-2xl z-40 transform transition-transform duration-300 ease-in-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="p-6 border-b border-gray-200">
            <button
              onClick={() => navigate('/home')}
              className="text-3xl font-bold bg-gradient-to-r from-purple-600 via-pink-500 to-blue-500 bg-clip-text text-transparent"
            >
              BLVerse
            </button>
          </div>

          <nav className="p-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 transition-all duration-200 text-gray-700 hover:text-purple-600 group"
              >
                <div className="relative">
                  <item.icon size={20} className="group-hover:scale-110 transition-transform" />
                  {item.label === 'Messages' && unread > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-semibold rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </div>
                <span className="font-medium">{item.label}</span>
                {item.label === 'BL AI' && (
                  <span className="ml-auto text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-bold uppercase">
                    Soon
                  </span>
                )}
                {item.label === 'Messages' && unread > 0 && (
                  <span className="ml-auto text-[11px] bg-red-500 text-white px-2 py-0.5 rounded-full font-semibold">
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-red-50 transition-all duration-200 text-gray-700 hover:text-red-600 group"
            >
              <LogOut size={20} className="group-hover:scale-110 transition-transform" />
              <span className="font-medium">Sign Out</span>
            </button>
          </div>
        </aside>
      )}

      {!hideHeader && (
        <aside
          className={`fixed top-0 right-0 h-full w-[380px] max-w-[90vw] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${
            notifOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <div className="font-semibold text-gray-800">Notifications</div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleNotifMarkAllRead}
                className="text-sm px-3 py-1 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Mark all read
              </button>
              <button
                onClick={() => setNotifOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Close notifications"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="h-full overflow-y-auto p-2">
            {notifLoading ? (
              <div className="p-4 text-sm text-gray-600">Loading…</div>
            ) : notifItems.length === 0 ? (
              <div className="p-4 text-sm text-gray-600">No notifications yet.</div>
            ) : (
              <div className="space-y-2 pb-24">
                {notifItems.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => void handleNotifClick(n)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      n.readAt ? 'bg-white border-gray-200 hover:bg-gray-50' : 'bg-purple-50 border-purple-200 hover:bg-purple-100'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-semibold">
                        {n.actor?.username?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <div className="flex-1">
                        <div className="text-sm text-gray-800">{formatNotifText(n)}</div>
                        <div className="text-xs text-gray-500 mt-1">
                          {new Date(n.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      )}

      <main className="container mx-auto px-4 py-8">
        {children}
      </main>

      {user && user.onboardingCompleted === false && (
        <OnboardingModal username={user.username} onCompleted={refreshProfile} />
      )}
    </div>
  );
}
