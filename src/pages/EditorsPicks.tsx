import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Sparkles, Award } from 'lucide-react';
import Layout from '../components/Layout';

type CuratedList = {
  id: string;
  title: string;
  description: string;
  tags?: string[];
  items: { title: string; description?: string; tmdbId?: string; dramaId?: string; image?: string; url?: string }[];
  banner_url: string | null;
  created_at: string;
};

export default function EditorsPicks() {
  const [lists, setLists] = useState<CuratedList[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTag, setActiveTag] = useState<string>('all');
  const navigate = useNavigate();

  useEffect(() => {
    fetchLists();
  }, []);

  const fetchLists = async () => {
    try {
      // Temporary: local curated picks. We can swap to an API/Firestore later.
      const curated: CuratedList[] = [
        {
          id: 'beginners-2025',
          title: "BL for Beginners (2025)",
          description: "Perfect starter dramas if you're new to BL — wholesome, engaging, and easy to love.",
          tags: ['vibe:beginner'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Semantic Error' },
            { title: 'Cherry Magic! (Japan)' },
            { title: 'Light On Me' },
            { title: 'Our Dating Sim' },
            { title: 'Bad Buddy' },
            { title: 'My Tooth Your Love' },
          ],
        },
        {
          id: 'top-2025',
          title: 'Top 10 Must-Watch BLs (2025)',
          description: 'Our handpicked list of standouts — buzzed-about, beautifully made, and unforgettable.',
          tags: ['vibe:top10'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'The Eighth Sense' },
            { title: 'To My Star (Series)' },
            { title: 'Cherry Magic! (Thailand)' },
            { title: 'Old Fashion Cupcake' },
            { title: 'My School President' },
            { title: 'HIStory: Trapped' },
            { title: 'La Pluie' },
            { title: 'Moonlight Chicken' },
            { title: 'SOTUS' },
            { title: 'KinnPorsche' },
          ],
        },
        {
          id: 'cozy-slice-of-life',
          title: 'Cozy Slice-of-Life BL',
          description: 'Soft, warm, low-stakes vibes — pair with tea and a comfy blanket ♡',
          tags: ['vibe:sliceoflife'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Ossan’s Love' },
            { title: 'The Tasty Florida' },
            { title: 'Our Dining Table' },
            { title: 'Cherry Magic! (Japan)' },
            { title: 'Jun & Jun' },
            { title: 'A Shoulder to Cry On' },
          ],
        },
        {
          id: 'enemies-to-lovers',
          title: 'Enemies to Lovers',
          description: 'Spicy tension, bickering, and that sweet slow-burn payoff.',
          tags: ['trope:enemies'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'KinnPorsche' },
            { title: 'HIStory: Trapped' },
            { title: 'Not Me' },
            { title: 'Manner of Death' },
            { title: 'Until We Meet Again' },
            { title: 'Bad Buddy' },
          ],
        },
        {
          id: 'historical-period',
          title: 'Historical & Period',
          description: 'Epic vibes, flowing robes, and timeless bonds.',
          tags: ['genre:historical'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Word of Honor' },
            { title: 'The Untamed' },
            { title: 'Till We Meet Again (Special Scenes)' },
            { title: 'Nobleman Ryu’s Wedding' },
            { title: 'A Tale of Thousand Stars' },
            { title: 'Love in Spring' },
          ],
        },
        {
          id: 'school-youth',
          title: 'School & Youth',
          description: 'First loves, awkward confessions, and hallway butterflies.',
          tags: ['genre:school','vibe:youth'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'My School President' },
            { title: 'Light On Me' },
            { title: 'Semantic Error' },
            { title: 'A Shoulder to Cry On' },
            { title: 'Blueming' },
            { title: 'Takara-kun to Amagi-kun' },
          ],
        },
        {
          id: 'workplace-office',
          title: 'Workplace & Office Romance',
          description: 'Desk neighbors to soulmates — staplers, copy rooms, and destiny.',
          tags: ['genre:workplace'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Cherry Magic! (Japan)' },
            { title: 'Old Fashion Cupcake' },
            { title: 'Ossan’s Love' },
            { title: 'Jun & Jun' },
            { title: 'Our Dating Sim' },
            { title: 'To My Star' },
          ],
        },
        {
          id: 'fantasy-supernatural',
          title: 'Fantasy & Supernatural',
          description: 'Ghosts, magic, and a dash of destiny ♡',
          tags: ['genre:fantasy'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Cherry Magic! (Japan)' },
            { title: 'He’s Coming to Me' },
            { title: 'Dear Doctor, I’m Coming for Your Soul' },
            { title: 'Ghost Host, Ghost House' },
            { title: 'Love in the Air' },
            { title: 'Kiseki: Dear to Me' },
          ],
        },
        {
          id: 'mystery-thriller',
          title: 'Mystery & Thriller',
          description: 'High stakes, darker vibes, and sharp twists.',
          tags: ['genre:thriller'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Manner of Death' },
            { title: 'Not Me' },
            { title: 'HIStory: Trapped' },
            { title: 'KinnPorsche' },
            { title: 'Triage' },
            { title: 'KinnPorsche: The Series – La Forte' },
          ],
        },
        {
          id: 'sports-music',
          title: 'Sports & Music',
          description: 'On the stage or on the track — talent meets heart.',
          tags: ['genre:sports','genre:music'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'My School President' },
            { title: 'Mr. Heart' },
            { title: 'You Make Me Dance' },
            { title: 'Check Out (music ver.)' },
            { title: 'Sing My Crush' },
            { title: 'Stay By My Side' },
          ],
        },
        {
          id: 'thai-bl',
          title: 'Thai BL Highlights',
          description: 'Iconic Thai titles that defined the genre and new darlings you can’t miss.',
          tags: ['region:thai'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Bad Buddy' },
            { title: 'My School President' },
            { title: 'KinnPorsche' },
            { title: 'Moonlight Chicken' },
            { title: 'A Tale of Thousand Stars' },
            { title: 'He’s Coming to Me' },
          ],
        },
        {
          id: 'korean-bl',
          title: 'Korean BL Highlights',
          description: 'Polished, heartfelt, and bingeable K-BL gems.',
          tags: ['region:korean'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Semantic Error' },
            { title: 'The Eighth Sense' },
            { title: 'Light On Me' },
            { title: 'Our Dating Sim' },
            { title: 'To My Star' },
            { title: 'Blueming' },
          ],
        },
        {
          id: 'japanese-bl',
          title: 'Japanese BL Highlights',
          description: 'Soft magic, delicate feelings, and office romances we adore.',
          tags: ['region:japanese'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Cherry Magic! (Japan)' },
            { title: 'Old Fashion Cupcake' },
            { title: 'Our Dining Table' },
            { title: 'Ossan’s Love' },
            { title: 'Utsukushii Kare (My Beautiful Man)' },
            { title: 'Mr. Unlucky Has No Choice but to Kiss!' },
          ],
        },
        {
          id: 'taiwanese-bl',
          title: 'Taiwanese BL Highlights',
          description: 'HIStory favorites and tender new romances from Taiwan.',
          tags: ['region:taiwanese'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'HIStory: Trapped' },
            { title: 'HIStory3: Make Our Days Count' },
            { title: 'My Tooth Your Love' },
            { title: 'Plus & Minus' },
            { title: 'We Best Love' },
            { title: 'Be Loved in House: I' },
          ],
        },
        {
          id: 'slow-burn',
          title: 'Slow Burn',
          description: 'Lingering glances, gradual heartbeats, and the sweetest payoff.',
          tags: ['vibe:slowburn'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'The Eighth Sense' },
            { title: 'Old Fashion Cupcake' },
            { title: 'A Tale of Thousand Stars' },
            { title: 'Light On Me' },
            { title: 'Word of Honor' },
            { title: 'Our Dining Table' },
          ],
        },
        {
          id: 'friends-to-lovers',
          title: 'Friends to Lovers',
          description: 'Besties catching feelings — adorable chaos guaranteed.',
          tags: ['trope:friends'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Bad Buddy' },
            { title: 'Our Dating Sim' },
            { title: 'Light On Me' },
            { title: 'My School President' },
            { title: 'Jun & Jun' },
            { title: 'Cherry Magic! (Japan)' },
          ],
        },
        {
          id: 'found-family',
          title: 'Found Family',
          description: 'Warm, supportive crews that make our hearts full.',
          tags: ['trope:foundfamily'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'Cherry Magic! (Japan)' },
            { title: 'Ossan’s Love' },
            { title: 'My School President' },
            { title: 'Moonlight Chicken' },
            { title: 'Our Dining Table' },
            { title: 'We Best Love' },
          ],
        },
        {
          id: 'angst-healing',
          title: 'Angst & Healing',
          description: 'Tears, hugs, and cathartic endings we think about for days.',
          tags: ['vibe:angst'],
          banner_url: null,
          created_at: new Date().toISOString(),
          items: [
            { title: 'The Eighth Sense' },
            { title: 'A Tale of Thousand Stars' },
            { title: 'Moonlight Chicken' },
            { title: 'HIStory3: Make Our Days Count' },
            { title: 'Until We Meet Again' },
            { title: 'Manner of Death' },
          ],
        },
      ];
      setLists(curated);
    } catch (error) {
      console.error('Error fetching curated lists:', error);
      setLists([]);
    } finally {
      setLoading(false);
    }
  };

  const ribbonColors = [
    'from-amber-400 to-orange-500',
    'from-purple-400 to-pink-500',
    'from-blue-400 to-teal-500',
    'from-green-400 to-emerald-500',
    'from-red-400 to-pink-500',
    'from-indigo-400 to-purple-500',
  ];

  const filterChips = [
    { id: 'all', label: 'All' },
    { id: 'region:thai', label: 'Thai' },
    { id: 'region:korean', label: 'Korean' },
    { id: 'region:japanese', label: 'Japanese' },
    { id: 'region:taiwanese', label: 'Taiwanese' },
    { id: 'trope:enemies', label: 'Enemies → Lovers' },
    { id: 'trope:friends', label: 'Friends → Lovers' },
    { id: 'trope:foundfamily', label: 'Found Family' },
    { id: 'vibe:slowburn', label: 'Slow Burn' },
    { id: 'vibe:sliceoflife', label: 'Slice of Life' },
    { id: 'vibe:angst', label: 'Angst & Healing' },
    { id: 'genre:fantasy', label: 'Fantasy' },
    { id: 'genre:thriller', label: 'Thriller' },
    { id: 'genre:school', label: 'School' },
    { id: 'genre:workplace', label: 'Workplace' },
    { id: 'genre:sports', label: 'Sports/Music' },
  ];

  const filtered = useMemo(() => {
    return lists
      .filter((l) => activeTag === 'all' || (l.tags || []).includes(activeTag))
      .filter((l) => l.items.length > 0);
  }, [lists, activeTag]);

  const openItem = (it: CuratedList['items'][number]) => {
    if (it.tmdbId) {
      const q = encodeURIComponent(it.title);
      return navigate(`/bldb?q=${q}&auto=1&goto=${it.tmdbId}`);
    }
    if (it.url) {
      try { window.open(it.url, '_blank'); } catch {}
      return;
    }
    const q = encodeURIComponent(it.title);
    navigate(`/bldb?q=${q}&auto=1`);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="relative text-center space-y-4 py-12">
          <div className="absolute inset-0 bg-gradient-to-r from-amber-100 via-orange-100 to-pink-100 rounded-3xl opacity-50" />
          <div className="relative z-10">
            <div className="flex justify-center mb-4">
              <div className="flex items-center gap-2">
                <Star size={32} className="text-amber-500" fill="currentColor" />
                <Star size={40} className="text-amber-400" fill="currentColor" />
                <Star size={32} className="text-amber-500" fill="currentColor" />
              </div>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-amber-600 via-orange-500 to-pink-500 bg-clip-text text-transparent">
              Editors' Picks
            </h1>
            <p className="text-gray-700 text-lg mt-2">Handpicked recommendations and curated lists for every BL fan</p>
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur rounded-3xl p-6 shadow-md">
          <div className="flex flex-wrap gap-2">
            {filterChips.map((chip) => (
              <button
                key={chip.id}
                onClick={() => setActiveTag(chip.id)}
                className={`px-3 py-1.5 rounded-full text-sm border transition-all ${
                  activeTag === chip.id
                    ? 'bg-amber-500 text-white border-amber-500 shadow'
                    : 'bg-white text-gray-700 border-amber-200 hover:border-amber-400'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-8">
          {filtered.map((list, index) => (
            <div
              key={list.id}
              className="relative bg-white rounded-3xl shadow-2xl overflow-hidden hover:shadow-3xl transition-all duration-300 hover:-translate-y-1"
              style={{
                animationDelay: `${index * 100}ms`,
              }}
            >
              <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${ribbonColors[index % ribbonColors.length]} opacity-10 blur-3xl`} />

              <div className="relative p-8 md:p-12 space-y-6">
                {list.banner_url && (
                  <div className="overflow-hidden rounded-2xl border border-amber-100">
                    <img src={list.banner_url} alt="List banner" className="w-full h-40 md:h-56 object-cover" />
                  </div>
                )}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-2xl bg-gradient-to-br ${ribbonColors[index % ribbonColors.length]} text-white`}>
                        {index === 0 ? <Award size={28} /> : <Sparkles size={28} />}
                      </div>
                      <h2 className="text-3xl md:text-4xl font-bold text-gray-800">
                        {list.title}
                      </h2>
                    </div>
                    <p className="text-gray-600 text-lg">
                      {list.description}
                    </p>
                    {!!list.tags?.length && (
                      <div className="flex flex-wrap gap-2">
                        {list.tags.map((t) => (
                          <span key={t} className="px-2 py-1 rounded-full text-xs bg-amber-50 text-amber-700 border border-amber-200">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {list.items.map((item, i) => (
                    <div
                      key={i}
                      role="button"
                      tabIndex={0}
                      onClick={() => openItem(item)}
                      onKeyDown={(e) => e.key === 'Enter' && openItem(item)}
                      className="group p-5 cursor-pointer bg-gradient-to-br from-gray-50 to-white rounded-2xl border-2 border-gray-100 hover:border-amber-300 hover:shadow-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-amber-400"
                      aria-label={`Open ${item.title}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br ${ribbonColors[index % ribbonColors.length]} flex items-center justify-center text-white font-bold text-sm`}>
                          {i + 1}
                        </div>
                        <div className="flex-1 space-y-1 min-w-0">
                          <h3 className="font-bold text-gray-800 group-hover:text-amber-600 transition-colors truncate">
                            {item.title}
                          </h3>
                          {item.description && (
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`absolute top-0 left-0 w-2 h-full bg-gradient-to-b ${ribbonColors[index % ribbonColors.length]}`} />
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-12">
            <Star size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 text-lg">No results — try a different filter or search</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
