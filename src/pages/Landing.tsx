import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Film,
  Heart,
  MessageCircle,
  Newspaper,
  Sparkles,
} from 'lucide-react';
import { Button } from '../components/ui';

const HERO_PLATES = [
  {
    src: 'https://i.pinimg.com/1200x/e2/08/42/e20842d7baa2547d51d31a16d6a11000.jpg',
    alt: 'Two Boys Love drama leads in evening light',
    label: 'Drama Database',
  },
  {
    src: 'https://i.pinimg.com/736x/40/67/f7/4067f7b8a5ad4e987503473b1bccd4b1.jpg',
    alt: 'Romantic scene from an Asian BL drama',
    label: 'Community & Polls',
  },
  {
    src: 'https://i.pinimg.com/736x/ea/e5/ac/eae5acc2475055e8ea296bfe94e23d81.jpg',
    alt: 'Featured Boys Love series moment',
    label: 'Fanfiction Works',
  },
  {
    src: 'https://i.pinimg.com/1200x/71/2f/2b/712f2b55f376b49c05d005b814df76d7.jpg',
    alt: 'BL series portrait still',
    label: 'Ship Rankings',
  },
];

const SHOWCASE_CARDS = [
  {
    image: 'https://i.pinimg.com/1200x/e7/e4/c8/e7e4c858e93b545565131d027f2aa820.jpg',
    alt: 'Drama database artwork',
    icon: Film,
    title: 'Drama Database & Watchlist',
    description:
      'Search Thai, Korean, Japanese, Taiwanese, and global BL series. Check cast, watch trailers, rate shows, and log watched episodes.',
    tags: ['BLDB', 'Episode Tracker', 'Reviews'],
  },
  {
    image: 'https://i.pinimg.com/736x/14/c7/aa/14c7aa391cee327a1d8f9235c0104d25.jpg',
    alt: 'Fanfiction and reading artwork',
    icon: BookOpen,
    title: 'Fanfiction & Serials',
    description:
      'Write and publish multi-chapter stories with trope tags and warnings. Read in a calm reader with adjustable text size and dark mode.',
    tags: ['Chapters', 'Bookmarks', 'Kudos'],
  },
  {
    image: 'https://i.pinimg.com/1200x/49/48/2a/49482a00bc0f54d770dea4fd8947e19a.jpg',
    alt: 'Community and messaging artwork',
    icon: MessageCircle,
    title: 'Community & Direct Chat',
    description:
      'Post photos, episode takes, and polls with spoiler shields. Discuss in threaded comments or send text, photo, and voice DMs.',
    tags: ['Feed', 'Polls', 'Voice DMs'],
  },
];

const MORE_FEATURES = [
  {
    icon: CalendarDays,
    title: 'Weekly Airing Calendar',
    description:
      'Follow ongoing BL episodes grouped day by day with today highlighted first.',
  },
  {
    icon: Heart,
    title: 'Ships Leaderboard',
    description:
      'Add your favorite on-screen pairings and vote in the community ship rankings.',
  },
  {
    icon: Newspaper,
    title: 'BL Newsroom',
    description:
      'Catch recent casting updates, trailers, and drama announcements in one headline feed.',
  },
  {
    icon: Sparkles,
    title: "Editor's Picks",
    description:
      'Explore curated starter guides, best-of-the-year collections, and trope watch lists.',
  },
];

const TICKER_ITEMS = [
  'Thai BL',
  'Korean BL',
  'Japanese BL',
  'Taiwanese BL',
  'Danmei',
  'Watchlists',
  'Fanfiction',
  'Weekly Calendar',
  'Ship Leaderboard',
  'Community Polls',
  'Direct Messages',
];

const EASE = [0.22, 1, 0.36, 1] as const;

export default function Landing() {
  const navigate = useNavigate();
  const [featuredIdx, setFeaturedIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const interval = setInterval(() => {
      setFeaturedIdx((i) => (i + 1) % HERO_PLATES.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [paused]);

  const idx1 = (featuredIdx + 1) % HERO_PLATES.length;
  const idx2 = (featuredIdx + 2) % HERO_PLATES.length;
  const mainPlate = HERO_PLATES[featuredIdx];
  const sidePlateOne = HERO_PLATES[idx1];
  const sidePlateTwo = HERO_PLATES[idx2];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white text-gray-900 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-gray-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xl font-bold tracking-tight text-gray-900">BLverse</span>
              <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-rose-tint text-rose text-xs font-semibold">
                BL Fandom App
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                Log in
              </Button>
              <Button variant="primary" size="sm" onClick={() => navigate('/signup')}>
                Sign up
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1">
          {/* Visual Hero */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-16">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="lg:col-span-6 space-y-6"
              >
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.06, ease: EASE }}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-tint text-rose text-xs font-semibold"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose animate-pulse" aria-hidden="true" />
                  Dramas · Fanfiction · Calendar · Ships · Chat
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.12, ease: EASE }}
                  className="text-4xl sm:text-5xl font-bold text-gray-900 leading-[1.1] tracking-tight"
                >
                  Track every BL drama. Read every story. Connect with fans.
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.18, ease: EASE }}
                  className="text-base sm:text-lg text-gray-600 leading-relaxed max-w-xl"
                >
                  BLverse brings together your drama watchlist, weekly episode schedule, fanfiction
                  reader, ship rankings, community polls, and private chats in one simple app.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.24, ease: EASE }}
                  className="flex flex-col sm:flex-row gap-3 pt-1"
                >
                  <Button variant="primary" size="lg" onClick={() => navigate('/signup')}>
                    <span>Sign up free</span>
                    <ArrowRight size={18} />
                  </Button>
                  <Button variant="outline" size="lg" onClick={() => navigate('/login')}>
                    Log in
                  </Button>
                </motion.div>
              </motion.div>

              {/* Animated 3-Photo Artwork Collage */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.15, ease: EASE }}
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
                className="lg:col-span-6 space-y-3"
              >
                <div className="grid grid-cols-12 gap-3 items-stretch">
                  <div className="col-span-7 relative border border-gray-200 rounded-xl overflow-hidden bg-gray-100 aspect-[3/4]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={mainPlate.src}
                        initial={{ opacity: 0, scale: 1.04 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.45, ease: EASE }}
                        className="w-full h-full relative"
                      >
                        <img
                          src={mainPlate.src}
                          alt={mainPlate.alt}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-white/95 border border-gray-200 text-xs font-semibold text-gray-900">
                          {mainPlate.label}
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <div className="col-span-5 grid grid-rows-2 gap-3">
                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setFeaturedIdx(idx1)}
                      aria-label={`Spotlight ${sidePlateOne.label}`}
                      className="group border border-gray-200 rounded-xl overflow-hidden bg-gray-100 relative text-left"
                    >
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={sidePlateOne.src}
                          src={sidePlateOne.src}
                          alt={sidePlateOne.alt}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.35 }}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </AnimatePresence>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setFeaturedIdx(idx2)}
                      aria-label={`Spotlight ${sidePlateTwo.label}`}
                      className="group border border-gray-200 rounded-xl overflow-hidden bg-gray-100 relative text-left"
                    >
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={sidePlateTwo.src}
                          src={sidePlateTwo.src}
                          alt={sidePlateTwo.alt}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.35 }}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </AnimatePresence>
                    </motion.button>
                  </div>
                </div>

                {/* Interactive Switcher with Animated Progress Line */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Featured sections">
                  {HERO_PLATES.map((plate, i) => {
                    const active = i === featuredIdx;
                    return (
                      <button
                        key={plate.src}
                        type="button"
                        onClick={() => setFeaturedIdx(i)}
                        aria-pressed={active}
                        className={`relative overflow-hidden min-h-[44px] px-2.5 py-2 rounded-lg border text-xs font-medium text-center transition-colors truncate ${
                          active
                            ? 'bg-rose-tint text-rose border-rose font-semibold'
                            : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <span className="relative z-10">{plate.label}</span>
                        {active && !paused && (
                          <motion.span
                            key={`bar-${featuredIdx}`}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 5.5, ease: 'linear' }}
                            style={{ originX: 0 }}
                            className="absolute inset-x-0 bottom-0 h-0.5 bg-rose"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </div>
          </section>

          {/* Moving Ticker Strip */}
          <div className="border-y border-gray-200 bg-white overflow-hidden py-3" aria-hidden="true">
            <motion.div
              className="flex whitespace-nowrap gap-8 w-max"
              animate={{ x: ['0%', '-50%'] }}
              transition={{ repeat: Infinity, duration: 28, ease: 'linear' }}
            >
              {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
                <div key={`${item}-${idx}`} className="flex items-center gap-8 text-sm font-medium text-gray-600">
                  <span>{item}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-rose shrink-0" />
                </div>
              ))}
            </motion.div>
          </div>

          {/* Visual Showcase of Core Sections */}
          <section
            aria-labelledby="showcase-heading"
            className="bg-gray-50 border-b border-gray-200 py-12 md:py-16"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="max-w-2xl space-y-2"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-rose">
                  Inside BLverse
                </p>
                <h2 id="showcase-heading" className="text-2xl sm:text-3xl font-bold text-gray-900">
                  Built around how BL fans actually watch, read, and talk
                </h2>
              </motion.div>

              <div className="grid md:grid-cols-3 gap-6">
                {SHOWCASE_CARDS.map((card, i) => {
                  const Icon = card.icon;
                  return (
                    <motion.div
                      key={card.title}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.45, delay: i * 0.08, ease: EASE }}
                      whileHover={{ y: -4 }}
                      className="group bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col transition-colors hover:border-gray-300"
                    >
                      <div className="aspect-[16/10] w-full bg-gray-100 border-b border-gray-200 overflow-hidden">
                        <img
                          src={card.image}
                          alt={card.alt}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-5 space-y-3 flex-1 flex flex-col">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-lg bg-rose-tint text-rose inline-flex items-center justify-center shrink-0">
                            <Icon size={17} />
                          </span>
                          <h3 className="text-lg font-semibold text-gray-900">{card.title}</h3>
                        </div>
                        <p className="text-base text-gray-600 leading-relaxed flex-1">
                          {card.description}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {card.tags.map((t) => (
                            <span
                              key={t}
                              className="px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Secondary Tools Strip */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-4 border-t border-gray-200">
                {MORE_FEATURES.map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.4, delay: i * 0.06, ease: EASE }}
                      whileHover={{ y: -3 }}
                      className="bg-white border border-gray-200 rounded-xl p-4 space-y-2 hover:border-gray-300 transition-colors"
                    >
                      <div className="flex items-center gap-2 text-gray-900">
                        <Icon size={18} className="text-rose shrink-0" />
                        <h3 className="text-base font-semibold">{item.title}</h3>
                      </div>
                      <p className="text-sm text-gray-600 leading-relaxed">{item.description}</p>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Bottom Signup Strip */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="max-w-6xl mx-auto px-4 sm:px-6 py-12"
          >
            <div className="border border-gray-200 rounded-xl bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1 max-w-xl">
                <h2 className="text-2xl font-bold text-gray-900">Ready to jump in?</h2>
                <p className="text-base text-gray-600">
                  Set up your watchlist, customize your favorite regions and tropes, and join the feed.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <Button variant="primary" size="lg" onClick={() => navigate('/signup')}>
                  Create free account
                </Button>
                <Button variant="outline" size="lg" onClick={() => navigate('/login')}>
                  Log in
                </Button>
              </div>
            </div>
          </motion.section>
        </main>
      </div>
    </MotionConfig>
  );
}
