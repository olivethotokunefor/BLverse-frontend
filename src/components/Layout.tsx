import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  X,
  Search,
  Home,
  Users,
  Film,
  BookOpen,
  CalendarDays,
  Newspaper,
  MessageCircle,
  Star,
  LogOut,
  Bell,
  Heart,
  Bot,
  BookmarkCheck,
  BookMarked,
  Menu,
  User as UserIcon,
  Settings,
  Grid3X3,
  Tv,
} from 'lucide-react';
import { fetchConversations } from '../api/messages';
import { connectSocket, onSocket, joinUserRoom } from '../realtime/socket';
import {
  fetchNotifications,
  fetchUnreadNotificationsCount,
  markAllNotificationsRead,
  markNotificationsRead,
  type NotificationItem,
} from '../api/notifications';
import OnboardingModal from './OnboardingModal';

type LayoutProps = {
  children: ReactNode;
  hideHeader?: boolean;
};

export default function Layout({ children, hideHeader = false }: LayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut, refreshProfile } = useAuth();
  const [unread, setUnread] = useState(0);
  const [notifUnread, setNotifUnread] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifItems, setNotifItems] = useState<NotificationItem[]>([]);

  const profilePath = user ? `/profile/${user.username}` : '/settings/profile';

  const isActive = (path: string) => {
    if (path === '/works') {
      return (
        location.pathname === '/works' ||
        location.pathname.startsWith('/works/') ||
        location.pathname === '/fanfiction'
      );
    }
    if (path === '/bldb') {
      return location.pathname === '/bldb' || location.pathname.startsWith('/bldb/');
    }
    if (path.startsWith('/profile/')) {
      return location.pathname === path;
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  // Mobile bottom bar: exact 5 core items
  const mobileBottomItems = [
    { icon: Home, label: 'Home', path: '/home', badge: 0 },
    { icon: Film, label: 'Dramas', path: '/bldb', badge: 0 },
    { icon: Users, label: 'Community', path: '/community', badge: 0 },
    { icon: MessageCircle, label: 'Messages', path: '/messages', badge: unread },
    { icon: UserIcon, label: 'Profile', path: profilePath, badge: 0 },
  ];

  // Desktop left sidebar sections (all sections)
  const sidebarSections = [
    {
      heading: 'Main',
      items: [
        { icon: Home, label: 'Home', path: '/home' },
        { icon: Users, label: 'Community', path: '/community' },
        { icon: MessageCircle, label: 'Messages', path: '/messages', badge: unread },
        { icon: UserIcon, label: 'Profile', path: profilePath },
      ],
    },
    {
      heading: 'Browse',
      items: [
        { icon: Film, label: 'Drama Database', path: '/bldb' },
        { icon: BookmarkCheck, label: 'Watchlist', path: '/watchlist' },
        { icon: Star, label: "Editor's Picks", path: '/editors-picks' },
        { icon: CalendarDays, label: 'Calendar', path: '/calendar' },
        { icon: Newspaper, label: 'News', path: '/news' },
        { icon: Heart, label: 'Ships', path: '/ships' },
        { icon: Tv, label: 'Watch-Along', path: '/watchparty' },
        { icon: Grid3X3, label: 'BL Bingo', path: '/bingo' },
      ],
    },
    {
      heading: 'Reading & People',
      items: [
        { icon: BookOpen, label: 'Works & Stories', path: '/works' },
        { icon: BookMarked, label: 'Currently Reading', path: '/currently-reading' },
        { icon: Search, label: 'Find Friends', path: '/search/users' },
        { icon: Settings, label: 'Edit Profile', path: '/settings/profile' },
        { icon: Bot, label: 'AI Chat', path: '/recommender', tag: 'Soon' },
      ],
    },
  ];

  // Mobile menu drawer sections ("Everything else goes in a menu")
  const mobileMenuSections = [
    {
      heading: 'Browse',
      items: [
        { icon: BookmarkCheck, label: 'Watchlist', path: '/watchlist' },
        { icon: Star, label: "Editor's Picks", path: '/editors-picks' },
        { icon: CalendarDays, label: 'Calendar', path: '/calendar' },
        { icon: Newspaper, label: 'News', path: '/news' },
        { icon: Heart, label: 'Ships', path: '/ships' },
        { icon: Tv, label: 'Watch-Along', path: '/watchparty' },
        { icon: Grid3X3, label: 'BL Bingo', path: '/bingo' },
      ],
    },
    {
      heading: 'Works & Account',
      items: [
        { icon: BookOpen, label: 'Works & Stories', path: '/works' },
        { icon: BookMarked, label: 'Currently Reading', path: '/currently-reading' },
        { icon: Search, label: 'Find Friends', path: '/search/users' },
        { icon: Settings, label: 'Edit Profile', path: '/settings/profile' },
        { icon: Bot, label: 'AI Chat', path: '/recommender', tag: 'Soon' },
      ],
    },
  ];

  useEffect(() => {
    if (!user) return;
    connectSocket();
    joinUserRoom(user._id);
    if ('Notification' in window && Notification.permission === 'default') {
      try {
        void Notification.requestPermission();
      } catch {}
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
          const convo = convos.find((c) => c.id === data.conversationId);
          if (
            'Notification' in window &&
            Notification.permission === 'granted' &&
            document.visibilityState !== 'visible'
          ) {
            const name =
              convo?.otherUser?.profile?.fullName || convo?.otherUser?.username || 'New message';
            const body =
              data.type === 'text' ? data.content : data.type === 'image' ? 'Photo' : 'Voice note';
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
    return () => {
      offCreated();
      offRead();
    };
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
    setMenuOpen(false);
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
        setNotifItems((prev) =>
          prev.map((x) => (x.id === n.id ? { ...x, readAt: new Date().toISOString() } : x))
        );
        setNotifUnread((c) => Math.max(0, (c || 0) - 1));
      } catch {}
    }
    setNotifOpen(false);
    if (n.entityType === 'community_post' && n.entityId) {
      navigate(`/community?post=${encodeURIComponent(n.entityId)}`);
      return;
    }
    if (n.url) navigate(n.url);
  };

  const handleNotifMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifItems((prev) =>
        prev.map((x) => (x.readAt ? x : { ...x, readAt: new Date().toISOString() }))
      );
      setNotifUnread(0);
    } catch {}
  };

  const handleSignOut = async () => {
    try {
      setMenuOpen(false);
      await signOut();
      navigate('/', { replace: true });
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  };

  const go = (path: string) => {
    navigate(path);
    setMenuOpen(false);
    setNotifOpen(false);
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      {/* Desktop Left Sidebar */}
      {!hideHeader && (
        <aside
          aria-label="Primary navigation"
          className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 md:left-0 bg-white border-r border-gray-200 z-30"
        >
          <div className="h-16 px-5 border-b border-gray-200 flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => go('/home')}
              className="text-xl font-bold tracking-tight text-gray-900 hover:text-rose transition-colors min-h-[44px] flex items-center"
            >
              BLverse
            </button>
            <button
              type="button"
              onClick={() => (notifOpen ? setNotifOpen(false) : void openNotifications())}
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
              aria-label={`Notifications${notifUnread > 0 ? `, ${notifUnread} unread` : ''}`}
              title="Notifications"
            >
              <Bell size={20} />
              {notifUnread > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-rose text-white text-[10px] font-bold rounded-full px-1 min-w-[16px] h-4 flex items-center justify-center leading-none">
                  {notifUnread > 99 ? '99+' : notifUnread}
                </span>
              )}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
            {sidebarSections.map((section) => (
              <div key={section.heading} className="space-y-1">
                <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {section.heading}
                </p>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => go(item.path)}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-rose-tint text-rose font-semibold'
                          : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                    >
                      <Icon size={19} className="shrink-0" />
                      <span className="flex-1 text-left truncate">{item.label}</span>
                      {'badge' in item && typeof item.badge === 'number' && item.badge > 0 && (
                        <span className="px-2 py-0.5 text-xs font-semibold bg-rose text-white rounded-full tabular-nums">
                          {item.badge > 99 ? '99+' : item.badge}
                        </span>
                      )}
                      {'tag' in item && item.tag && (
                        <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 rounded-md">
                          {item.tag}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="p-3 border-t border-gray-200 space-y-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => go(profilePath)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg hover:bg-gray-100 flex items-center gap-3 text-left transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-rose text-white flex items-center justify-center text-sm font-semibold shrink-0">
                  {user.username?.[0]?.toUpperCase() || 'U'}
                </div>
                <span className="text-sm font-semibold text-gray-900 truncate">
                  @{user.username}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg text-gray-700 hover:bg-rose-tint hover:text-rose flex items-center gap-3 text-sm font-medium transition-colors"
            >
              <LogOut size={18} />
              <span>Sign out</span>
            </button>
          </div>
        </aside>
      )}

      {/* Mobile Top Bar */}
      {!hideHeader && (
        <header className="md:hidden sticky top-0 z-40 h-14 bg-white border-b border-gray-200 px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => go('/home')}
            className="text-xl font-bold tracking-tight text-gray-900 min-h-[44px] flex items-center"
          >
            BLverse
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => (notifOpen ? setNotifOpen(false) : void openNotifications())}
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
              aria-label={`Notifications${notifUnread > 0 ? `, ${notifUnread} unread` : ''}`}
            >
              <Bell size={20} />
              {notifUnread > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-rose text-white text-[10px] font-bold rounded-full px-1 min-w-[16px] h-4 flex items-center justify-center leading-none">
                  {notifUnread > 99 ? '99+' : notifUnread}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen((v) => !v);
                setNotifOpen(false);
              }}
              aria-expanded={menuOpen}
              aria-label="Open menu"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
            >
              <Menu size={22} />
            </button>
          </div>
        </header>
      )}

      {/* Main Content */}
      <div className={`flex-1 flex flex-col ${!hideHeader ? 'md:pl-64' : ''}`}>
        <main
          className={`flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 md:py-8 ${
            !hideHeader ? 'pb-24 md:pb-10' : ''
          }`}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar: Home, Dramas, Community, Messages, Profile */}
      {!hideHeader && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 grid grid-cols-5"
        >
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => go(item.path)}
                className={`relative min-h-[56px] py-1.5 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-rose font-semibold' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon size={20} />
                <span className="truncate max-w-full">{item.label}</span>
                {item.badge > 0 && (
                  <span className="absolute top-1.5 right-3 bg-rose text-white text-[10px] font-bold rounded-full px-1 min-w-[16px] h-4 flex items-center justify-center leading-none">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Drawer Backdrop */}
      {!hideHeader && (menuOpen || notifOpen) && (
        <div
          className="fixed inset-0 bg-black/40 z-40"
          onClick={() => {
            setMenuOpen(false);
            setNotifOpen(false);
          }}
          aria-hidden="true"
        />
      )}

      {/* Mobile Menu Drawer */}
      {!hideHeader && (
        <aside
          aria-label="All sections menu"
          className={`md:hidden fixed top-0 right-0 h-full w-80 max-w-[88vw] bg-white border-l border-gray-200 z-50 flex flex-col transition-transform duration-200 ${
            menuOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
          }`}
        >
          <div className="px-4 h-14 border-b border-gray-200 flex items-center justify-between shrink-0">
            <span className="text-lg font-bold text-gray-900">Menu</span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-700"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {mobileMenuSections.map((sec) => (
              <div key={sec.heading} className="space-y-1">
                <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-gray-500 border-b border-gray-200">
                  {sec.heading}
                </p>
                <div className="pt-1 space-y-1">
                  {sec.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.path);
                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => go(item.path)}
                        className={`w-full min-h-[44px] px-3 py-2 rounded-lg flex items-center gap-3 text-base font-medium transition-colors ${
                          active
                            ? 'bg-rose-tint text-rose font-semibold'
                            : 'text-gray-800 hover:bg-gray-100'
                        }`}
                      >
                        <Icon size={18} className="shrink-0" />
                        <span className="flex-1 text-left truncate">{item.label}</span>
                        {'tag' in item && item.tag && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 rounded-md text-gray-600">
                            {item.tag}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 border-t border-gray-200 shrink-0">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-gray-300 text-rose hover:bg-rose-tint flex items-center justify-center gap-2 text-base font-semibold transition-colors"
            >
              <LogOut size={18} />
              <span>Sign out</span>
            </button>
          </div>
        </aside>
      )}

      {/* Notifications Drawer */}
      {!hideHeader && (
        <aside
          aria-label="Notifications"
          className={`fixed top-0 right-0 h-full w-[380px] max-w-[92vw] bg-white border-l border-gray-200 z-50 flex flex-col transition-transform duration-200 ${
            notifOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
          }`}
        >
          <div className="px-4 h-16 border-b border-gray-200 flex items-center justify-between gap-2 shrink-0">
            <span className="text-lg font-bold text-gray-900">Notifications</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleNotifMarkAllRead}
                className="min-h-[44px] px-3 text-sm font-semibold text-rose hover:bg-rose-tint rounded-lg transition-colors"
              >
                Mark all read
              </button>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-gray-100 rounded-lg text-gray-700"
                aria-label="Close notifications"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {notifLoading ? (
              <div className="py-10 text-center text-base text-gray-500">
                Loading notifications...
              </div>
            ) : notifItems.length === 0 ? (
              <div className="py-10 text-center text-base text-gray-500">
                No notifications yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {notifItems.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => void handleNotifClick(n)}
                    className={`w-full min-h-[44px] text-left p-3 transition-colors ${
                      n.readAt ? 'bg-white hover:bg-gray-50' : 'bg-rose-tint/50 hover:bg-rose-tint'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-semibold shrink-0">
                        {n.actor?.username?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-base text-gray-900 font-medium">
                          {formatNotifText(n)}
                        </div>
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

      {user && user.onboardingCompleted === false && (
        <OnboardingModal username={user.username} onCompleted={refreshProfile} />
      )}
    </div>
  );
}
