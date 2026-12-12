import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  Globe,
  Heart,
  MessageCircle,
  Share2,
  Play,
  Check,
  Tv,
  Users,
  Calendar,
  Sparkles,
  ExternalLink,
  BookmarkCheck,
  Plus,
  Minus,
} from 'lucide-react';
import Layout from '../components/Layout';
import { getTvFullDetails } from '../api/tmdbDetails';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserById, updateCurrentUserProfile } from '../api/users';
import {
  getDramaWatchlistStats,
  upsertWatchlistEntry,
  removeWatchlistEntry,
  type DramaWatchlistStats,
  type WatchlistStatus,
} from '../api/watchlist';

type DramaDetailsType = {
  id: number;
  name?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  vote_count?: number;
  first_air_date?: string;
  origin_country?: string[];
  genres?: { id: number; name: string }[];
  number_of_episodes?: number;
  number_of_seasons?: number;
  homepage?: string | null;
  tagline?: string;
  videos?: { results: Array<{ key: string; site: string; type: string; name: string; official?: boolean }> };
  credits?: { cast: Array<{ id: number; name: string; character?: string; profile_path?: string | null }> };
  content_ratings?: { results: Array<{ iso_3166_1: string; rating: string }> };
  external_ids?: { imdb_id?: string | null };
  recommendations?: { results: Array<any> };
  similar?: { results: Array<any> };
  'watch/providers'?: {
    results: Record<
      string,
      {
        link?: string;
        flatrate?: Array<{ provider_id: number; provider_name: string; logo_path: string }>;
        buy?: Array<any>;
        rent?: Array<any>;
      }
    >;
  };
};

export default function DramaDetails() {
  const { tmdbId } = useParams<{ tmdbId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [drama, setDrama] = useState<DramaDetailsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAllCast, setShowAllCast] = useState(false);

  // Favorites / Watchlist state
  const [isFavorite, setIsFavorite] = useState(false);
  const [savingFav, setSavingFav] = useState(false);
  const [copied, setCopied] = useState(false);

  // Trailer modal state
  const [showTrailer, setShowTrailer] = useState(false);

  // Watchlist & community stats state
  const [watchlistStats, setWatchlistStats] = useState<DramaWatchlistStats | null>(null);
  const [savingWatchlist, setSavingWatchlist] = useState(false);

  useEffect(() => {
    if (!tmdbId) return;

    let mounted = true;
    const loadDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getTvFullDetails(Number(tmdbId));
        if (!mounted) return;
        setDrama(data);

        // Check if drama is in user's favorites
        if (user?._id) {
          try {
            const userProfile = await fetchUserById(user._id);
            const favs = userProfile?.profile?.favoriteDramas || [];
            const title = data.name || data.original_name || '';
            setIsFavorite(favs.some((f: string) => f.toLowerCase() === title.toLowerCase() || f === String(tmdbId)));
          } catch {}
        }

        // Load BLVerse community watchlist stats + user's entry
        try {
          const stats = await getDramaWatchlistStats(Number(tmdbId));
          if (mounted) setWatchlistStats(stats);
        } catch {}
      } catch (err) {
        console.error('Error loading drama details:', err);
        if (mounted) setError('Failed to load drama details. Please try again.');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadDetails();
    return () => {
      mounted = false;
    };
  }, [tmdbId, user?._id]);

  const title = drama?.name || drama?.original_name || 'Untitled';
  const year = drama?.first_air_date ? new Date(drama.first_air_date).getFullYear() : null;
  const posterUrl = drama?.poster_path ? `https://image.tmdb.org/t/p/w500${drama.poster_path}` : null;
  const backdropUrl = drama?.backdrop_path ? `https://image.tmdb.org/t/p/original${drama.backdrop_path}` : null;

  const usRating = drama?.content_ratings?.results?.find((r) => r.iso_3166_1 === 'US')?.rating;
  const trailer = drama?.videos?.results?.find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
  );

  const providers = (drama as any)?.['watch/providers']?.results;
  const providerList = providers?.US?.flatrate || providers?.TH?.flatrate || providers?.GB?.flatrate || [];

  const topCast = drama?.credits?.cast?.slice(0, 8) ?? [];
  const fullCast = drama?.credits?.cast ?? [];
  const castList = showAllCast ? fullCast : topCast;

  const recommendations = useMemo(() => {
    const list = drama?.recommendations?.results || drama?.similar?.results || [];
    return list.slice(0, 6);
  }, [drama]);

  const hashtag = useMemo(() => {
    return title.replace(/[^a-zA-Z0-9]/g, '');
  }, [title]);

  const handleToggleFavorite = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      setSavingFav(true);
      const userProfile = await fetchUserById(user._id);
      const current = userProfile?.profile?.favoriteDramas || [];
      let updated: string[];

      if (isFavorite) {
        updated = current.filter((t: string) => t.toLowerCase() !== title.toLowerCase() && t !== String(tmdbId));
        setIsFavorite(false);
      } else {
        updated = Array.from(new Set([...current, title]));
        setIsFavorite(true);
      }

      await updateCurrentUserProfile({ favoriteDramas: updated });
    } catch (err) {
      console.error('Failed to update favorites:', err);
    } finally {
      setSavingFav(false);
    }
  };

  const handleSaveWatchlist = async (patch: {
    status?: WatchlistStatus;
    rating?: number;
    episodesWatched?: number;
  }) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!drama) return;
    const current = watchlistStats?.myEntry;
    const nextStatus = patch.status || current?.status || 'want_to_watch';
    const nextRating = patch.rating !== undefined ? patch.rating : current?.rating || 0;
    const nextEp =
      patch.episodesWatched !== undefined ? patch.episodesWatched : current?.episodesWatched || 0;

    try {
      setSavingWatchlist(true);
      await upsertWatchlistEntry(drama.id, {
        title,
        posterPath: drama.poster_path || '',
        status: nextStatus,
        rating: nextRating,
        episodesWatched: nextEp,
        totalEpisodes: drama.number_of_episodes || 0,
      });
      const updatedStats = await getDramaWatchlistStats(drama.id);
      setWatchlistStats(updatedStats);
    } catch (err) {
      console.error('Failed to update watchlist:', err);
    } finally {
      setSavingWatchlist(false);
    }
  };

  const handleRemoveWatchlist = async () => {
    if (!drama) return;
    try {
      setSavingWatchlist(true);
      await removeWatchlistEntry(drama.id);
      const updatedStats = await getDramaWatchlistStats(drama.id);
      setWatchlistStats(updatedStats);
    } finally {
      setSavingWatchlist(false);
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${title} - BLVerse`,
          text: `Check out ${title} on BLVerse!`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {}
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-96 space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
          <p className="text-gray-500 text-sm">Loading drama universe...</p>
        </div>
      </Layout>
    );
  }

  if (error || !drama) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto py-12 text-center space-y-4">
          <p className="text-gray-700 text-lg font-medium">{error || 'Drama not found.'}</p>
          <button
            onClick={() => navigate('/bldb')}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-purple-600 text-white font-semibold text-sm shadow hover:bg-purple-700"
          >
            <ArrowLeft size={16} /> Back to BLDB Catalog
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-8 pb-12">
        {/* Navigation & Action Bar */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-gray-700 hover:text-purple-700 bg-white shadow-sm border border-gray-100 text-sm font-medium transition"
          >
            <ArrowLeft size={16} /> Back
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-gray-100 text-gray-700 hover:text-purple-600 text-xs font-semibold shadow-sm transition"
            >
              {copied ? <Check size={14} className="text-emerald-500" /> : <Share2 size={14} />}
              {copied ? 'Link Copied!' : 'Share'}
            </button>

            <button
              onClick={handleToggleFavorite}
              disabled={savingFav}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold shadow-md transition-all ${
                isFavorite
                  ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-rose-200'
                  : 'bg-white border border-rose-200 text-rose-600 hover:bg-rose-50'
              }`}
            >
              <Heart size={14} fill={isFavorite ? 'currentColor' : 'none'} />
              {isFavorite ? 'In Favorites' : 'Add to Favorites'}
            </button>
          </div>
        </div>

        {/* Hero Section */}
        <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-gray-900 text-white">
          {backdropUrl && (
            <img
              src={backdropUrl}
              alt={title}
              className="absolute inset-0 w-full h-full object-cover opacity-35 filter blur-xs"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-black/90 via-black/60 to-transparent" />

          <div className="relative z-10 p-6 md:p-10 flex flex-col md:flex-row gap-8 items-start">
            {/* Poster Card */}
            {posterUrl ? (
              <div className="w-48 sm:w-56 rounded-2xl overflow-hidden shadow-2xl shrink-0 mx-auto md:mx-0 border-2 border-white/20">
                <img src={posterUrl} alt={title} className="w-full h-auto object-cover" />
              </div>
            ) : (
              <div className="w-48 h-72 rounded-2xl bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
                <Tv size={48} className="opacity-40" />
              </div>
            )}

            {/* Info details */}
            <div className="flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {drama.origin_country?.[0] && (
                  <span className="px-2.5 py-0.5 rounded-md bg-purple-500/80 text-[11px] font-bold uppercase tracking-wider">
                    {drama.origin_country[0]}
                  </span>
                )}
                {year && (
                  <span className="flex items-center gap-1 text-xs text-white/80">
                    <Calendar size={13} /> {year}
                  </span>
                )}
                {usRating && (
                  <span className="px-2 py-0.5 rounded bg-white/20 text-[10px] font-semibold">
                    {usRating}
                  </span>
                )}
              </div>

              <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight">
                {title}
              </h1>

              {drama.original_name && drama.original_name !== title && (
                <p className="text-sm md:text-base text-white/70 italic">
                  Original Title: {drama.original_name}
                </p>
              )}

              {drama.tagline && (
                <p className="text-sm text-pink-300 font-medium">"{drama.tagline}"</p>
              )}

              {/* Rating & Stats */}
              <div className="flex flex-wrap items-center gap-4 text-sm pt-1">
                {typeof drama.vote_average === 'number' && drama.vote_average > 0 && (
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-gray-950 font-bold text-xs shadow">
                    <Star size={14} fill="currentColor" />
                    <span>{drama.vote_average.toFixed(1)} / 10</span>
                    {drama.vote_count ? (
                      <span className="font-normal opacity-75">({drama.vote_count})</span>
                    ) : null}
                  </div>
                )}

                {drama.number_of_episodes != null && (
                  <div className="text-xs text-white/80 font-medium">
                    {drama.number_of_seasons ? `${drama.number_of_seasons} Season${drama.number_of_seasons > 1 ? 's' : ''} • ` : ''}
                    {drama.number_of_episodes} Episodes
                  </div>
                )}
              </div>

              {/* Genres */}
              {drama.genres && drama.genres.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {drama.genres.map((g) => (
                    <span
                      key={g.id}
                      className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium text-white/90"
                    >
                      {g.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Quick Action CTA Row */}
              <div className="flex flex-wrap items-center gap-3 pt-3">
                {trailer && (
                  <button
                    onClick={() => setShowTrailer(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-red-600 to-pink-600 text-white text-xs font-bold shadow-lg hover:scale-105 active:scale-95 transition"
                  >
                    <Play size={14} fill="currentColor" />
                    Watch Trailer
                  </button>
                )}

                <button
                  onClick={() => navigate(`/community?tag=${encodeURIComponent(hashtag || title)}`)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white text-xs font-bold border border-white/30 transition"
                >
                  <MessageCircle size={14} />
                  Discuss with Fans
                </button>

                {drama.homepage && (
                  <a
                    href={drama.homepage}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white/90 text-xs font-medium transition"
                  >
                    <Globe size={13} /> Official Site
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Watchlist & BLVerse Tracker Card */}
        <div className="bg-white rounded-3xl p-5 md:p-6 shadow-sm border border-purple-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-800 uppercase tracking-wider">
                <BookmarkCheck size={15} className="text-purple-600" /> Track Your Progress
              </span>
              {watchlistStats && (
                <span className="text-xs text-gray-500">
                  • {watchlistStats.counts.watching} watching • {watchlistStats.counts.completed} completed
                  {watchlistStats.ratingsCount > 0 && (
                    <span className="ml-1 font-semibold text-amber-600">
                      • ★ {watchlistStats.averageRating}/10 ({watchlistStats.ratingsCount})
                    </span>
                  )}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'want_to_watch', label: 'Want to Watch' },
                  { id: 'watching', label: 'Watching' },
                  { id: 'completed', label: 'Completed' },
                  { id: 'dropped', label: 'Dropped' },
                ] as const
              ).map((opt) => {
                const active = watchlistStats?.myEntry?.status === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={savingWatchlist}
                    onClick={() => void handleSaveWatchlist({ status: opt.id })}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                      active
                        ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white border-transparent shadow-sm'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-purple-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}

              {watchlistStats?.myEntry && (
                <button
                  type="button"
                  disabled={savingWatchlist}
                  onClick={() => void handleRemoveWatchlist()}
                  className="px-3 py-1.5 rounded-full text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Episode stepper */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-50 border border-purple-100 text-xs font-semibold text-purple-900">
              <button
                type="button"
                disabled={savingWatchlist || (watchlistStats?.myEntry?.episodesWatched || 0) <= 0}
                onClick={() =>
                  void handleSaveWatchlist({
                    episodesWatched: Math.max(0, (watchlistStats?.myEntry?.episodesWatched || 0) - 1),
                  })
                }
                className="p-0.5 rounded-full hover:bg-purple-200 disabled:opacity-40"
              >
                <Minus size={13} />
              </button>
              <span>
                Ep {watchlistStats?.myEntry?.episodesWatched || 0}
                {drama.number_of_episodes ? ` / ${drama.number_of_episodes}` : ''}
              </span>
              <button
                type="button"
                disabled={savingWatchlist}
                onClick={() => {
                  const cur = watchlistStats?.myEntry?.episodesWatched || 0;
                  const max = drama.number_of_episodes || 0;
                  const next = max > 0 ? Math.min(max, cur + 1) : cur + 1;
                  void handleSaveWatchlist({
                    episodesWatched: next,
                    status: max > 0 && next >= max ? 'completed' : watchlistStats?.myEntry?.status || 'watching',
                  });
                }}
                className="p-0.5 rounded-full hover:bg-purple-200"
              >
                <Plus size={13} />
              </button>
            </div>

            {/* Personal Rating */}
            <select
              value={watchlistStats?.myEntry?.rating || 0}
              disabled={savingWatchlist}
              onChange={(e) => void handleSaveWatchlist({ rating: Number(e.target.value) })}
              className="px-3.5 py-1.5 rounded-full border border-amber-200 bg-amber-50 text-amber-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value={0}>Rate (★)</option>
              {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  ★ {n}/10
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Trailer Modal */}
        {showTrailer && trailer && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-gray-900 rounded-3xl overflow-hidden max-w-3xl w-full shadow-2xl relative">
              <div className="flex items-center justify-between p-4 border-b border-gray-800 text-white">
                <span className="font-bold text-sm truncate">{trailer.name || `${title} Trailer`}</span>
                <button
                  onClick={() => setShowTrailer(false)}
                  className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <div className="aspect-video w-full">
                <iframe
                  src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1`}
                  title={trailer.name}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        )}

        {/* Main Grid: Synopsis + Watch Providers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Synopsis */}
          <div className="md:col-span-2 bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-purple-50 space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Synopsis</h2>
            <p className="text-gray-700 leading-relaxed text-sm md:text-base whitespace-pre-line">
              {drama.overview || 'No synopsis available for this drama yet.'}
            </p>

            {/* Fandom Links */}
            <div className="pt-4 border-t border-gray-100 flex flex-wrap gap-2 items-center text-xs text-gray-500">
              <span className="font-semibold text-gray-700">Explore Fandom:</span>
              <button
                onClick={() => navigate(`/fanfiction?fandom=${encodeURIComponent(title)}`)}
                className="px-3 py-1 rounded-full bg-purple-50 text-purple-700 font-semibold hover:bg-purple-100 transition"
              >
                Read Fanfiction for this drama
              </button>
              <button
                onClick={() => navigate(`/ships?q=${encodeURIComponent(title)}`)}
                className="px-3 py-1 rounded-full bg-pink-50 text-pink-700 font-semibold hover:bg-pink-100 transition"
              >
                View Ships & Couples
              </button>
            </div>
          </div>

          {/* Watch Providers & Info Card */}
          <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-purple-50 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Tv size={18} className="text-purple-600" />
                Where to Watch
              </h2>
              {providerList && providerList.length > 0 ? (
                <div className="space-y-2">
                  {providerList.map((p: any) => (
                    <div
                      key={p.provider_id}
                      className="flex items-center gap-3 p-2 rounded-xl bg-purple-50/50 border border-purple-100"
                    >
                      {p.logo_path && (
                        <img
                          src={`https://image.tmdb.org/t/p/w92${p.logo_path}`}
                          alt={p.provider_name}
                          className="w-8 h-8 rounded-lg object-cover"
                        />
                      )}
                      <span className="text-xs font-semibold text-gray-800">{p.provider_name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 leading-relaxed">
                  Streaming availability varies by country. Look for official broadcasts on Viki, iQIYI, GagaOOLala, or YouTube.
                </p>
              )}
            </div>

            {drama.external_ids?.imdb_id && (
              <div className="pt-4 border-t border-gray-100">
                <a
                  href={`https://www.imdb.com/title/${drama.external_ids.imdb_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-between w-full p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition"
                >
                  <span>View on IMDb</span>
                  <ExternalLink size={14} />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Cast Section */}
        {fullCast.length > 0 && (
          <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-purple-50 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Users size={20} className="text-purple-600" />
                Cast & Characters
              </h2>
              {fullCast.length > topCast.length && (
                <button
                  onClick={() => setShowAllCast(!showAllCast)}
                  className="text-xs font-semibold text-purple-700 hover:text-purple-900"
                >
                  {showAllCast ? 'Show Less' : `View All (${fullCast.length})`}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {castList.map((actor) => {
                const headshot = actor.profile_path
                  ? `https://image.tmdb.org/t/p/w185${actor.profile_path}`
                  : null;
                return (
                  <div
                    key={actor.id}
                    className="flex flex-col items-center text-center p-3 rounded-2xl bg-gray-50 hover:bg-purple-50/50 transition border border-gray-100"
                  >
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden mb-2 bg-gray-200 border-2 border-white shadow-sm">
                      {headshot ? (
                        <img
                          src={headshot}
                          alt={actor.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold text-lg">
                          {actor.name[0]}
                        </div>
                      )}
                    </div>
                    <div className="font-semibold text-xs text-gray-900 truncate w-full">
                      {actor.name}
                    </div>
                    {actor.character && (
                      <div className="text-[11px] text-gray-500 truncate w-full mt-0.5">
                        as {actor.character}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recommendations / You May Also Like */}
        {recommendations.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="text-purple-600" size={20} />
              <h2 className="text-xl font-bold text-gray-900">You May Also Like</h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
              {recommendations.map((rec: any) => {
                const recPoster = rec.poster_path
                  ? `https://image.tmdb.org/t/p/w342${rec.poster_path}`
                  : null;
                return (
                  <button
                    key={rec.id}
                    onClick={() => {
                      navigate(`/bldb/${rec.id}`);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 text-left flex flex-col"
                  >
                    <div className="aspect-[2/3] w-full bg-gray-100 overflow-hidden relative">
                      {recPoster ? (
                        <img
                          src={recPoster}
                          alt={rec.name || rec.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                          No poster
                        </div>
                      )}
                      {rec.vote_average > 0 && (
                        <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-bold flex items-center gap-0.5 backdrop-blur-sm">
                          <Star size={10} className="text-amber-400" fill="currentColor" />
                          {rec.vote_average.toFixed(1)}
                        </div>
                      )}
                    </div>
                    <div className="p-2.5">
                      <div className="font-semibold text-xs text-gray-800 line-clamp-1 group-hover:text-purple-600 transition">
                        {rec.name || rec.title}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
