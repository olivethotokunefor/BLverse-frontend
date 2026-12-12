import { useState, useEffect } from 'react';
import { Star, Play, Search } from 'lucide-react';
import Layout from '../components/Layout';
import { searchBLDramas, type TmdbTvResult } from '../api/tmbd';
import { useNavigate, useSearchParams } from 'react-router-dom';

type DramaCard = {
  id: string;
  title: string;
  country: string;
  year: number;
  poster_url: string | null;
  average_rating: number;
  overview: string;
};

// Strict LGBTQ/BL terms to filter titles/overviews (expanded for non-English terms)
const STRICT_TERMS = [
  "boys' love",
  'boys love',
  'boy love',
  ' bl',
  'bl ',
  'yaoi',
  'shounen ai',
  'shonen ai',
  'shōnen ai',
  'danmei',
  'gay',
  'gay romance',
  'lgbt',
  'lgbtq',
  'lgbtqi',
  'queer',
  'mlm',
  '耽美',
  'ボーイズラブ',
  'วาย',
  '男男',
  '同志',
];

function isStrictBL(item: TmdbTvResult): boolean {
  const text = `${(item.name || '').toLowerCase()}\n${(item.original_name || '').toLowerCase()}\n${(item.overview || '').toLowerCase()}`;
  return STRICT_TERMS.some((t) => text.includes(t));
}

export default function BLDB() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [suggestions, setSuggestions] = useState<TmdbTvResult[]>([]);
  const [dramas, setDramas] = useState<DramaCard[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [selectedDrama, setSelectedDrama] = useState<DramaCard | null>(null);

  useEffect(() => {
  const trimmed = searchTerm.trim();
  if (trimmed.length < 3) {
    setSuggestions([]);
    return;
  }

    let active = true;
    const timeoutId = setTimeout(async () => {
      try {
        console.log('BLDB: fetching suggestions for', searchTerm.trim());
        setLoadingSuggestions(true);
        const data = await searchBLDramas(searchTerm.trim());
        if (!active) return;
        setSuggestions(data.results || []);
      } catch (error) {
        console.error('Error fetching BL suggestions from TMDB:', error);
        if (active) setSuggestions([]);
      } finally {
        if (active) setLoadingSuggestions(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [searchTerm]);

  const stripParens = (s: string) => s.replace(/\(.*?\)/g, '').trim();
  const normalize = (s: string) =>
    stripParens(s)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const detectRegionCode = (s: string): string | null => {
    const t = s.toLowerCase();
    if (t.includes('thailand') || t.includes('thai')) return 'TH';
    if (t.includes('korea') || t.includes('korean')) return 'KR';
    if (t.includes('japan') || t.includes('japanese')) return 'JP';
    if (t.includes('taiwan') || t.includes('taiwanese')) return 'TW';
    if (t.includes('china') || t.includes('chinese')) return 'CN';
    if (t.includes('philippines') || t.includes('filipino') || t.includes('pinoy')) return 'PH';
    return null;
  };
  const extractYear = (s: string): number | null => {
    const m = s.match(/(19|20)\d{2}/);
    return m ? parseInt(m[0], 10) : null;
  };
  const scoreResult = (item: TmdbTvResult, rawTitle: string): number => {
    const want = normalize(rawTitle);
    const n1 = item.name ? normalize(item.name) : '';
    const n2 = item.original_name ? normalize(item.original_name) : '';
    let score = 0;
    if (n1 === want || n2 === want) score += 100;
    else if (n1.startsWith(want) || n2.startsWith(want)) score += 40;
    else {
      if (n1.includes(want)) score += 25;
      if (n2.includes(want)) score += 25;
    }
    const region = detectRegionCode(rawTitle);
    if (region && Array.isArray(item.origin_country) && item.origin_country.includes(region)) score += 20;
    const yq = extractYear(rawTitle);
    if (yq && item.first_air_date) {
      const yi = parseInt(item.first_air_date.slice(0, 4), 10);
      if (!Number.isNaN(yi) && yi === yq) score += 10;
    }
    if (typeof item.vote_average === 'number') score += item.vote_average / 2;
    if (isStrictBL(item)) score += 5;
    return score;
  };
  const selectBest = (items: TmdbTvResult[], rawTitle: string): TmdbTvResult | undefined => {
    if (!items || items.length === 0) return undefined;
    let best = items[0];
    let bestScore = scoreResult(best, rawTitle);
    for (let i = 1; i < items.length; i++) {
      const s = scoreResult(items[i], rawTitle);
      if (s > bestScore) {
        best = items[i];
        bestScore = s;
      }
    }
    return best;
  };

  // Support deep-linking: /bldb?q=Title[&auto=1][&goto=tmdbId]
  useEffect(() => {
    const q = (searchParams.get('q') || '').trim();
    if (!q) return;
    let active = true;
    (async () => {
      try {
        setSearchTerm(q);
        const auto = searchParams.get('auto') === '1';
        const goto = searchParams.get('goto');
        if (auto && goto) {
          // Directly open a specific TMDB id but keep BLDB in history
          navigate(`/bldb/${goto}`);
          return;
        }
        const data = await searchBLDramas(q);
        if (!active) return;
        const results = data.results || [];
        const first = selectBest(results, q);
        if (auto && first) {
          const want = normalize(q);
          const n1 = first.name ? normalize(first.name) : '';
          const n2 = first.original_name ? normalize(first.original_name) : '';
          const exact = n1 === want || n2 === want;
          const score = scoreResult(first, q);
          if (exact || score >= 60) {
            navigate(`/bldb/${first.id}`);
          } else {
            setSuggestions(results);
          }
        } else {
          setSuggestions(results);
        }
      } catch (e) {
        if (active) setSuggestions([]);
      }
    })();
    return () => { active = false; };
  }, [searchParams, navigate]);
    // Load some recent/popular BL dramas by default on first load
  useEffect(() => {
    let active = true;

    const loadDefaultBL = async () => {
      try {
        const queries = ['boys love', 'bl drama', 'gay', 'lgbt', 'yaoi', 'shounen ai', 'shonen ai', 'danmei', 'ボーイズラブ', 'วาย', 'gay romance'];
        const seen = new Set<number>();
        const merged: TmdbTvResult[] = [];
        for (const q of queries) {
          try {
            const data = await searchBLDramas(q);
            for (const r of data.results || []) {
              if (!seen.has(r.id) && isStrictBL(r)) {
                seen.add(r.id);
                merged.push(r);
              }
            }
          } catch {}
        }
        if (!active) return;
        const mapped = merged.map((item) => ({
          id: String(item.id),
          title: item.name || item.original_name || 'Untitled',
          country: (item.origin_country && item.origin_country[0]) || 'Unknown',
          year: item.first_air_date ? new Date(item.first_air_date).getFullYear() : 0,
          poster_url: item.poster_path
            ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
            : null,
          average_rating: item.vote_average || 0,
          overview: item.overview || 'No description available.',
        }));
        setDramas(mapped);
      } catch (error) {
        console.error('Error loading default BL dramas:', error);
      }
    };

    loadDefaultBL();

    return () => {
      active = false;
    };
  }, []);

  const mapResultToCard = (item: TmdbTvResult): DramaCard => ({
    id: String(item.id),
    title: item.name || item.original_name || 'Untitled',
    country: (item.origin_country && item.origin_country[0]) || 'Unknown',
    year: item.first_air_date ? new Date(item.first_air_date).getFullYear() : 0,
    poster_url: item.poster_path
      ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
      : null,
    average_rating: item.vote_average || 0,
    overview: item.overview || 'No description available.',
  });

  const handleSelectSuggestion = (item: TmdbTvResult) => {
    const mapped = mapResultToCard(item);

    setSelectedDrama(mapped);
    setDramas([mapped]);
    setSearchTerm(mapped.title);
    setSuggestions([]);
  };

  const handleSearchClick = () => {
    console.log('BLDB: search button clicked', {
      searchTerm,
      suggestionsCount: suggestions.length,
    });

    if (!searchTerm.trim()) return;
    if (suggestions.length === 0) return;

    handleSelectSuggestion(suggestions[0]);
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
            Drama Database
          </h1>
          <p className="text-gray-600 text-lg">
            Discover and explore dramas from around the world
          </p>

          <div className="max-w-xl mx-auto relative">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  size={20}
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search for a show..."
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-full focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none shadow-lg"
                />
              </div>
              <button
                type="button"
                onClick={handleSearchClick}
                className="px-5 py-3 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200"
              >
                Search
              </button>
            </div>
            {searchTerm && (suggestions.length > 0 || loadingSuggestions) && (
              <div className="absolute mt-2 left-0 right-0 bg-white rounded-2xl shadow-xl border border-gray-100 max-h-64 overflow-y-auto z-20 text-left">
                {loadingSuggestions && (
                  <div className="px-4 py-3 text-sm text-gray-500">
                    Searching...
                  </div>
                )}
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full px-4 py-2 flex flex-col items-start hover:bg-purple-50 transition-colors"
                  >
                    <span className="font-medium text-gray-800">
                      {item.name || item.original_name}
                    </span>
                    <span className="text-xs text-gray-500">
                      {item.first_air_date?.slice(0, 4) || ''}
                    </span>
                  </button>
                ))}
                {!loadingSuggestions && searchTerm.trim().length >= 3 && suggestions.length === 0 && (
  <p className="mt-2 text-sm text-gray-500">
    No results found for “{searchTerm.trim()}”.
  </p>
)}
              </div>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {dramas.map((drama, index) => (
            <div
              key={drama.id}
              className="group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 hover:rotate-1"
              style={{
                animationDelay: `${index * 50}ms`,
                transform: `rotate(${Math.random() * 4 - 2}deg)`,
              }}
              onClick={(e) => {
                // Mobile: navigate to details when tapping the card
                if (typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches) {
                  e.stopPropagation();
                  navigate(`/bldb/${drama.id}`);
                }
              }}
            >
              <div className="relative h-64 bg-gradient-to-br from-purple-200 to-pink-200 overflow-hidden">
                {drama.poster_url ? (
                  <img
                    src={drama.poster_url}
                    alt={drama.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-4xl font-bold text-white">
                    {drama.title[0]}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-4">
              <button
  onClick={() => navigate(`/bldb/${drama.id}`)}
  className="flex items-center gap-2 px-4 py-2 bg-white/90 rounded-full font-semibold text-sm hover:bg-white transition-colors"
>
  <Play size={16} fill="currentColor" />
  View Details
</button>
                </div>
              </div>

              <div className="p-4 space-y-2">
                <h3 className="font-bold text-lg text-gray-800 line-clamp-2 group-hover:text-purple-600 transition-colors">
                  {drama.title}
                </h3>
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <span>{drama.country}</span>
                  <span>{drama.year}</span>
                </div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={16}
                      className={
                        i < Math.floor(drama.average_rating)
                          ? 'text-yellow-400 fill-yellow-400'
                          : 'text-gray-300'
                      }
                    />
                  ))}
                  <span className="text-sm text-gray-600 ml-1">
                    ({drama.average_rating.toFixed(1)})
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {!selectedDrama && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">
              Search for a show and choose one from the suggestions to view details.
            </p>
          </div>
        )}

          
        
      </div>
    </Layout>
  );
}
