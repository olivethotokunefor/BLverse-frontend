import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Film, Search, X } from 'lucide-react';
import Layout from '../components/Layout';
import { discoverBLDramas, searchBLDramas, type TmdbTvResult } from '../api/tmbd';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  PosterTile,
  Select,
} from '../components/ui';

type DramaCard = {
  id: string;
  title: string;
  country: string;
  year: number;
  poster_url: string | null;
  average_rating: number;
  overview: string;
};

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

function mapResultToCard(item: TmdbTvResult): DramaCard {
  return {
    id: String(item.id),
    title: item.name || item.original_name || 'Untitled',
    country: (item.origin_country && item.origin_country[0]) || 'Unknown',
    year: item.first_air_date ? new Date(item.first_air_date).getFullYear() : 0,
    poster_url: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null,
    average_rating: item.vote_average || 0,
    overview: item.overview || 'No description available.',
  };
}

const COUNTRY_OPTIONS = [
  { value: 'all', label: 'All regions' },
  { value: 'TH', label: 'Thailand (TH)' },
  { value: 'KR', label: 'South Korea (KR)' },
  { value: 'JP', label: 'Japan (JP)' },
  { value: 'TW', label: 'Taiwan (TW)' },
  { value: 'CN', label: 'China (CN)' },
  { value: 'PH', label: 'Philippines (PH)' },
];

export default function BLDB() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [suggestions, setSuggestions] = useState<TmdbTvResult[]>([]);
  const [dramas, setDramas] = useState<DramaCard[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [countryFilter, setCountryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'newest'>('popular');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Live search suggestions
  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      return;
    }

    let active = true;
    const timeoutId = setTimeout(async () => {
      try {
        setLoadingSuggestions(true);
        const data = await searchBLDramas(trimmed, { fallbackDiscover: false });
        if (!active) return;
        setSuggestions(data.results || []);
      } catch {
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
            setDramas(results.map(mapResultToCard));
            setSuggestions([]);
          }
        } else {
          setDramas(results.map(mapResultToCard));
        }
      } catch {
        if (active) setSuggestions([]);
      }
    })();
    return () => {
      active = false;
    };
  }, [searchParams, navigate]);

  const loadDefaultBL = async () => {
    setLoading(true);
    setError(null);
    try {
      const queries = [
        'boys love',
        'bl drama',
        'gay',
        'lgbt',
        'yaoi',
        'shounen ai',
        'shonen ai',
        'danmei',
        'ボーイズラブ',
        'วาย',
        'gay romance',
      ];
      const seen = new Set<number>();
      const merged: TmdbTvResult[] = [];

      const [discRes, ...searchRes] = await Promise.allSettled([
        discoverBLDramas(),
        ...queries.map((q) => searchBLDramas(q, { fallbackDiscover: false })),
      ]);

      for (const r of searchRes) {
        if (r.status === 'fulfilled') {
          for (const item of r.value.results || []) {
            if (!seen.has(item.id) && isStrictBL(item)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
        }
      }

      if (merged.length === 0 && discRes.status === 'fulfilled') {
        for (const item of discRes.value.results || []) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        }
      }

      if (merged.length === 0) {
        setError('Could not reach TMDB catalog right now. Please try again.');
      }
      setDramas(merged.map(mapResultToCard));
    } catch {
      setError('Failed to load drama catalog. Please try again.');
      setDramas([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDefaultBL();
  }, []);

  const handleSearchSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      void loadDefaultBL();
      return;
    }
    setLoading(true);
    setError(null);
    setSuggestions([]);
    try {
      const data = await searchBLDramas(trimmed, { fallbackDiscover: false });
      const results = data.results || [];
      setDramas(results.map(mapResultToCard));
    } catch {
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSuggestion = (item: TmdbTvResult) => {
    setSuggestions([]);
    navigate(`/bldb/${item.id}`);
  };

  const visibleDramas = useMemo(() => {
    const filtered = dramas.filter(
      (d) => countryFilter === 'all' || d.country.toUpperCase() === countryFilter
    );
    if (sortBy === 'rating') {
      return [...filtered].sort((a, b) => b.average_rating - a.average_rating);
    }
    if (sortBy === 'newest') {
      return [...filtered].sort((a, b) => b.year - a.year);
    }
    return filtered;
  }, [dramas, countryFilter, sortBy]);

  return (
    <Layout>
      <div className="space-y-6 pb-10">
        <PageHeader
          title="Drama Database"
          subtitle="Search BL series, check ratings and cast, and add them to your watchlist."
          actions={
            <Button variant="outline" size="sm" onClick={() => navigate('/watchlist')}>
              My watchlist
            </Button>
          }
        />

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-end">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2 relative">
            <div className="relative flex-1">
              <label htmlFor="bldb-search" className="sr-only">
                Search BL dramas
              </label>
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                size={18}
              />
              <input
                id="bldb-search"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search dramas (e.g. Bad Buddy, Semantic Error)..."
                className="w-full min-h-[44px] pl-10 pr-10 py-2.5 text-base bg-white border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:border-rose"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSuggestions([]);
                    void loadDefaultBL();
                  }}
                  aria-label="Clear search"
                  className="absolute right-0 top-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-gray-500 hover:text-gray-900"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <Button type="submit" variant="primary">
              Search
            </Button>

            {searchTerm.trim().length >= 3 && (suggestions.length > 0 || loadingSuggestions) && (
              <div className="absolute top-full mt-1 left-0 right-0 bg-white rounded-lg border border-gray-200 max-h-64 overflow-y-auto z-20 divide-y divide-gray-100">
                {loadingSuggestions && (
                  <div className="px-4 py-3 text-sm text-gray-500">Searching...</div>
                )}
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-gray-50 transition-colors"
                  >
                    <span className="text-base font-medium text-gray-900 truncate">
                      {item.name || item.original_name}
                    </span>
                    <span className="text-xs text-gray-500 shrink-0">
                      {item.first_air_date?.slice(0, 4) || ''}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </form>

          <div className="grid grid-cols-2 sm:flex gap-2">
            <Select
              label="Region"
              hideLabel
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              containerClassName="sm:w-44"
            >
              {COUNTRY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>

            <Select
              label="Sort by"
              hideLabel
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'popular' | 'rating' | 'newest')}
              containerClassName="sm:w-40"
            >
              <option value="popular">Popular</option>
              <option value="rating">Highest rated</option>
              <option value="newest">Newest</option>
            </Select>
          </div>
        </div>

        {/* Poster Grid */}
        {loading ? (
          <LoadingState label="Loading drama catalog..." />
        ) : error && dramas.length === 0 ? (
          <ErrorState message={error} onRetry={() => void loadDefaultBL()} />
        ) : visibleDramas.length === 0 ? (
          <EmptyState
            icon={<Film size={20} />}
            title="No dramas match these filters"
            description="Try a different search query or clear your region filter."
            actionLabel="Reset filters"
            onAction={() => {
              setSearchTerm('');
              setCountryFilter('all');
              setSortBy('popular');
              void loadDefaultBL();
            }}
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {visibleDramas.map((drama) => (
              <PosterTile
                key={drama.id}
                title={drama.title}
                imageUrl={drama.poster_url}
                badge={drama.country !== 'Unknown' ? drama.country : undefined}
                meta={
                  [
                    drama.year ? String(drama.year) : '',
                    drama.average_rating > 0 ? `TMDB ${drama.average_rating.toFixed(1)}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Series'
                }
                onClick={() => navigate(`/bldb/${drama.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
