import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Bot,
  CalendarDays,
  Film,
  Grid3X3,
  Heart,
  MessageCircle,
  Newspaper,
  Search,
  Star,
  Tv,
  Users,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { Button, PageHeader } from '../components/ui';

const ARTWORK_SLIDES = [
  {
    src: 'https://i.pinimg.com/1200x/e7/e4/c8/e7e4c858e93b545565131d027f2aa820.jpg',
    alt: 'Boys Love artwork still in evening lighting',
  },
  {
    src: 'https://i.pinimg.com/1200x/71/2f/2b/712f2b55f376b49c05d005b814df76d7.jpg',
    alt: 'Portrait illustration of two BL characters',
  },
  {
    src: 'https://i.pinimg.com/736x/14/c7/aa/14c7aa391cee327a1d8f9235c0104d25.jpg',
    alt: 'Featured romance scene artwork',
  },
  {
    src: 'https://i.pinimg.com/1200x/49/48/2a/49482a00bc0f54d770dea4fd8947e19a.jpg',
    alt: 'Editorial fan art composition',
  },
];

const FEATURE_PAGES = [
  {
    icon: Users,
    title: 'Community',
    description:
      'Read posts from the fandom, share photos, run polls, hide spoilers, and reply in comment threads.',
    actionLabel: 'Open Community',
    path: '/community',
  },
  {
    icon: BookOpen,
    title: 'Fanfiction & Works',
    description:
      'Browse multi-chapter stories by fandom or trope, bookmark favorites, leave kudos, or publish your own chapters.',
    actionLabel: 'Browse Works',
    path: '/works',
  },
  {
    icon: BookMarked,
    title: 'Currently Reading',
    description:
      'Pick up right where you left off across every fanfiction chapter you are reading.',
    actionLabel: 'Open Reading List',
    path: '/currently-reading',
  },
  {
    icon: CalendarDays,
    title: 'Weekly Airing Calendar',
    description:
      'Check ongoing series grouped day by day with today shown first so you never miss an episode.',
    actionLabel: 'View Calendar',
    path: '/calendar',
  },
  {
    icon: Heart,
    title: 'Ships Leaderboard',
    description:
      'Vote for your favorite pairings, browse fan-nominated couples, and see how rankings move.',
    actionLabel: 'Open Ships',
    path: '/ships',
  },
  {
    icon: Newspaper,
    title: 'BL News',
    description:
      'Catch recent drama announcements, trailers, and industry headlines collected in one feed.',
    actionLabel: 'Read News',
    path: '/news',
  },
  {
    icon: Star,
    title: "Editor's Picks",
    description:
      'Explore starter guides, regional highlights, and trope watch lists grouped by theme.',
    actionLabel: "View Editor's Picks",
    path: '/editors-picks',
  },
  {
    icon: MessageCircle,
    title: 'Messages',
    description:
      'Chat one-on-one with other fans using text, shared posts, images, and voice notes.',
    actionLabel: 'Open Messages',
    path: '/messages',
  },
  {
    icon: Search,
    title: 'Find Friends',
    description:
      'Search BLverse members by username or display name, follow fans, and visit their profiles.',
    actionLabel: 'Search People',
    path: '/search/users',
  },
  {
    icon: Tv,
    title: 'Watch-Along Rooms',
    description:
      'Sync up an episode timer with other fans and react live together during new releases.',
    actionLabel: 'Join Watch-Along',
    path: '/watchparty',
  },
  {
    icon: Grid3X3,
    title: 'BL Trope Bingo',
    description:
      'Generate randomized 5x5 trope cards for any drama and check squares off as you watch.',
    actionLabel: 'Play BL Bingo',
    path: '/bingo',
  },
  {
    icon: Film,
    title: 'Drama Database & Watchlist',
    description:
      'Head to the BLDB page whenever you want to search for dramas, view details, or update your Watchlist.',
    actionLabel: 'Go to BLDB',
    path: '/bldb',
    secondaryLabel: 'My Watchlist',
    secondaryPath: '/watchlist',
  },
  {
    icon: Bot,
    title: 'AI Chat Recommender',
    description:
      'Smart drama recommendations based on your mood and tropes.',
    actionLabel: 'Preview',
    path: '/recommender',
    badge: 'Coming soon',
  },
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % ARTWORK_SLIDES.length);
    }, 6000);
    return () => clearInterval(id);
  }, []);

  const currentArt = ARTWORK_SLIDES[slideIdx];

  return (
    <MotionConfig reducedMotion="user">
      <Layout>
        <div className="space-y-10 pb-10">
          <PageHeader
            title={user?.username ? `Welcome, @${user.username}` : 'Welcome to BLverse'}
            subtitle="Choose any section below to start reading, posting, voting, or chatting with fans."
          />

          {/* Featured Overview + Artwork */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="border border-gray-200 rounded-xl bg-white p-5 sm:p-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-block px-2.5 py-1 rounded-full bg-rose-tint text-rose text-xs font-semibold">
                  Everything in BLverse
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-snug">
                  Your community, fanfiction library, weekly schedule, and ship rankings in one place.
                </h2>
                <p className="text-base text-gray-600 leading-relaxed">
                  Jump into Community conversations, read stories in Works, check what airs today on
                  the Calendar, or open the BLDB page whenever you want to search for a drama.
                </p>

                <div className="flex flex-wrap gap-3 pt-1">
                  <Button variant="primary" onClick={() => navigate('/community')}>
                    Go to Community
                    <ArrowRight size={17} />
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/works')}>
                    Read Fanfiction
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/bldb')}>
                    Search on BLDB
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2">
                <div className="aspect-[16/10] w-full rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={currentArt.src}
                      src={currentArt.src}
                      alt={currentArt.alt}
                      initial={{ opacity: 0.3, scale: 1.03 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.3 }}
                      transition={{ duration: 0.45 }}
                      className="w-full h-full object-cover"
                    />
                  </AnimatePresence>
                </div>
                <div className="flex items-center justify-center gap-1" role="group" aria-label="Switch homepage image">
                  {ARTWORK_SLIDES.map((s, idx) => (
                    <button
                      key={s.src}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`Show image ${idx + 1}`}
                      aria-pressed={idx === slideIdx}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center"
                    >
                      <span
                        className={`block h-2 rounded-full transition-all ${
                          idx === slideIdx ? 'w-6 bg-rose' : 'w-2 bg-gray-300 hover:bg-gray-400'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.section>

          {/* All Pages & Features */}
          <section aria-labelledby="all-pages-heading" className="space-y-4">
            <div className="border-b border-gray-200 pb-2.5">
              <h2 id="all-pages-heading" className="text-xl font-bold text-gray-900">
                Explore BLverse Features
              </h2>
              <p className="text-sm text-gray-600">
                Every tool and page included in your account
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {FEATURE_PAGES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.path}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.03 }}
                    className="border border-gray-200 rounded-xl bg-white p-5 flex flex-col justify-between gap-4 hover:border-gray-300 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-9 h-9 rounded-lg bg-rose-tint text-rose inline-flex items-center justify-center shrink-0">
                            <Icon size={18} />
                          </span>
                          <h3 className="text-base font-semibold text-gray-900">{item.title}</h3>
                        </div>
                        {item.badge && (
                          <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-xs font-medium shrink-0">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(item.path)}
                      >
                        <span>{item.actionLabel}</span>
                        <ArrowRight size={14} />
                      </Button>

                      {item.secondaryPath && item.secondaryLabel && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(item.secondaryPath!)}
                        >
                          {item.secondaryLabel}
                        </Button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>
        </div>
      </Layout>
    </MotionConfig>
  );
}
