import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  CornerDownRight,
  ExternalLink,
  Eye,
  Heart,
  MessageCircle,
  Minus,
  Play,
  Plus,
  Share2,
  Star,
  Trash2,
  Tv,
  X,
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
import { fetchFeed, type CommunityPost } from '../api/community';
import {
  createDramaComment,
  deleteDramaComment,
  listDramaComments,
  toggleDramaCommentLike,
  type DramaComment,
} from '../api/dramas';
import { resolveMediaUrl } from '../utils/media';
import {
  Button,
  EmptyState,
  ErrorState,
  ListRow,
  LoadingState,
  PosterTile,
  Select,
  Textarea,
} from '../components/ui';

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

  const [isFavorite, setIsFavorite] = useState(false);
  const [savingFav, setSavingFav] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);

  const [watchlistStats, setWatchlistStats] = useState<DramaWatchlistStats | null>(null);
  const [savingWatchlist, setSavingWatchlist] = useState(false);
  const [taggedPosts, setTaggedPosts] = useState<CommunityPost[]>([]);

  // Native per-drama comments state
  const [comments, setComments] = useState<DramaComment[]>([]);
  const [commentsTotal, setCommentsTotal] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [commentEpisode, setCommentEpisode] = useState('');
  const [commentSpoiler, setCommentSpoiler] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});

  const loadDetails = async () => {
    if (!tmdbId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await getTvFullDetails(Number(tmdbId));
      setDrama(data);

      const resolvedTitle = data.name || data.original_name || '';
      const resolvedTag = resolvedTitle.replace(/[^a-zA-Z0-9]/g, '');

      if (user?._id) {
        try {
          const userProfile = await fetchUserById(user._id);
          const favs = userProfile?.profile?.favoriteDramas || [];
          setIsFavorite(
            favs.some(
              (f: string) =>
                f.toLowerCase() === resolvedTitle.toLowerCase() || f === String(tmdbId)
            )
          );
        } catch { }
      }

      try {
        const stats = await getDramaWatchlistStats(Number(tmdbId));
        setWatchlistStats(stats);
      } catch { }

      try {
        const commentsRes = await listDramaComments(Number(tmdbId));
        setComments(commentsRes.items || []);
        setCommentsTotal(commentsRes.total || 0);
      } catch {
        setComments([]);
        setCommentsTotal(0);
      }

      if (resolvedTag) {
        try {
          const feedRes = await fetchFeed({ tag: resolvedTag, limit: 5, scope: 'explore' });
          setTaggedPosts(feedRes.items || []);
        } catch {
          setTaggedPosts([]);
        }
      }
    } catch (err) {
      console.error('Error loading drama details:', err);
      setError('Failed to load drama details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDetails();
  }, [tmdbId, user?._id]);

  const title = drama?.name || drama?.original_name || 'Untitled';
  const year = drama?.first_air_date ? new Date(drama.first_air_date).getFullYear() : null;
  const posterUrl = drama?.poster_path ? `https://image.tmdb.org/t/p/w500${drama.poster_path}` : null;

  const usRating = drama?.content_ratings?.results?.find((r) => r.iso_3166_1 === 'US')?.rating;
  const trailer = drama?.videos?.results?.find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
  );

  const providers = (drama as any)?.['watch/providers']?.results;
  const providerList =
    providers?.US?.flatrate || providers?.TH?.flatrate || providers?.GB?.flatrate || [];

  const topCast = drama?.credits?.cast?.slice(0, 8) ?? [];
  const fullCast = drama?.credits?.cast ?? [];
  const castList = showAllCast ? fullCast : topCast;

  const recommendations = useMemo(() => {
    const list = drama?.recommendations?.results || drama?.similar?.results || [];
    return list.slice(0, 6);
  }, [drama]);

  const hashtag = useMemo(() => title.replace(/[^a-zA-Z0-9]/g, ''), [title]);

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
        updated = current.filter(
          (t: string) => t.toLowerCase() !== title.toLowerCase() && t !== String(tmdbId)
        );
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
    } catch { }
  };

  if (loading) {
    return (
      <Layout>
        <LoadingState label="Loading drama details..." />
      </Layout>
    );
  }

  if (error || !drama) {
    return (
      <Layout>
        <div className="max-w-2xl mx-auto py-8 space-y-4">
          <ErrorState
            message={error || 'Drama not found.'}
            onRetry={() => void loadDetails()}
          />
          <div className="text-center">
            <Button variant="outline" onClick={() => navigate('/bldb')}>
              <ArrowLeft size={16} /> Back to Drama Database
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-8 pb-12">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} /> Back
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleShare}>
              {copied ? <Check size={15} className="text-rose" /> : <Share2 size={15} />}
              {copied ? 'Copied' : 'Share'}
            </Button>

            <Button
              variant={isFavorite ? 'primary' : 'outline'}
              size="sm"
              onClick={handleToggleFavorite}
              disabled={savingFav}
            >
              <Heart size={15} fill={isFavorite ? 'currentColor' : 'none'} />
              {isFavorite ? 'Favorited' : 'Favorite'}
            </Button>
          </div>
        </div>

        {/* Poster, Title, Key Facts */}
        <section className="border border-gray-200 rounded-xl bg-white p-5 sm:p-8">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
            <div className="w-44 sm:w-52 aspect-[2/3] rounded-lg overflow-hidden border border-gray-200 bg-gray-100 shrink-0 mx-auto md:mx-0">
              {posterUrl ? (
                <img src={posterUrl} alt={title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <Tv size={42} />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-gray-600">
                {drama.origin_country?.[0] && (
                  <span className="px-2.5 py-0.5 rounded-md bg-rose-tint text-rose uppercase">
                    {drama.origin_country[0]}
                  </span>
                )}
                {year && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={13} /> {year}
                  </span>
                )}
                {usRating && (
                  <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700">{usRating}</span>
                )}
                {drama.number_of_episodes != null && (
                  <span>
                    {drama.number_of_seasons
                      ? `${drama.number_of_seasons} Season${drama.number_of_seasons > 1 ? 's' : ''} · `
                      : ''}
                    {drama.number_of_episodes} Episodes
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <h1 className="text-2xl sm:text-4xl font-bold text-gray-900 leading-tight">
                  {title}
                </h1>
                {drama.original_name && drama.original_name !== title && (
                  <p className="text-sm text-gray-600">Original title: {drama.original_name}</p>
                )}
                {drama.tagline && (
                  <p className="text-base text-gray-700">&ldquo;{drama.tagline}&rdquo;</p>
                )}
              </div>

              {/* Ratings */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-700">
                {typeof drama.vote_average === 'number' && drama.vote_average > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-gray-900">
                    <Star size={16} className="text-rose" fill="currentColor" />
                    TMDB {drama.vote_average.toFixed(1)} / 10
                    {drama.vote_count ? (
                      <span className="font-normal text-gray-500">({drama.vote_count})</span>
                    ) : null}
                  </span>
                )}
                {watchlistStats && watchlistStats.ratingsCount > 0 && (
                  <span className="text-gray-700">
                    Community rating:{' '}
                    <strong className="text-gray-900">{watchlistStats.averageRating}/10</strong> (
                    {watchlistStats.ratingsCount})
                  </span>
                )}
              </div>

              {/* Genres */}
              {drama.genres && drama.genres.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {drama.genres.map((g) => (
                    <span
                      key={g.id}
                      className="px-2.5 py-1 rounded-md bg-gray-100 text-gray-700 text-xs font-medium"
                    >
                      {g.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Quick Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {trailer && (
                  <Button variant="primary" size="sm" onClick={() => setShowTrailer(true)}>
                    <Play size={15} fill="currentColor" />
                    Watch trailer
                  </Button>
                )}
                <Button
                  variant={trailer ? 'outline' : 'primary'}
                  size="sm"
                  onClick={() =>
                    navigate(`/community?tag=${encodeURIComponent(hashtag || title)}`)
                  }
                >
                  <MessageCircle size={15} />
                  Discuss with fans
                </Button>
                {drama.homepage && (
                  <a
                    href={drama.homepage}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-800 hover:bg-gray-50"
                  >
                    <ExternalLink size={15} /> Official site
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Watchlist & Episode Tracker */}
        <section className="border border-gray-200 rounded-xl bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <h2 className="text-lg font-semibold text-gray-900">Your Watchlist Status</h2>
            {watchlistStats && (
              <span className="text-sm text-gray-600">
                {watchlistStats.counts.watching} watching · {watchlistStats.counts.completed} completed
              </span>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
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
                    aria-pressed={active}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${active
                        ? 'bg-rose text-white border-rose font-semibold'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                  >
                    {opt.label}
                  </button>
                );
              })}

              {watchlistStats?.myEntry && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={savingWatchlist}
                  onClick={() => void handleRemoveWatchlist()}
                  className="text-rose"
                >
                  Remove
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 border border-gray-200 rounded-lg bg-gray-50 px-2">
                <button
                  type="button"
                  disabled={savingWatchlist || (watchlistStats?.myEntry?.episodesWatched || 0) <= 0}
                  onClick={() =>
                    void handleSaveWatchlist({
                      episodesWatched: Math.max(
                        0,
                        (watchlistStats?.myEntry?.episodesWatched || 0) - 1
                      ),
                    })
                  }
                  aria-label="Decrease watched episodes"
                  className="min-w-[40px] min-h-[44px] inline-flex items-center justify-center text-gray-700 hover:text-gray-900 disabled:opacity-40"
                >
                  <Minus size={16} />
                </button>
                <span className="text-sm font-semibold text-gray-900 tabular-nums px-1">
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
                      status:
                        max > 0 && next >= max
                          ? 'completed'
                          : watchlistStats?.myEntry?.status || 'watching',
                    });
                  }}
                  aria-label="Increase watched episodes"
                  className="min-w-[40px] min-h-[44px] inline-flex items-center justify-center text-gray-700 hover:text-gray-900"
                >
                  <Plus size={16} />
                </button>
              </div>

              <Select
                label="Your rating"
                hideLabel
                value={watchlistStats?.myEntry?.rating || 0}
                disabled={savingWatchlist}
                onChange={(e) => void handleSaveWatchlist({ rating: Number(e.target.value) })}
                containerClassName="w-36"
              >
                <option value={0}>Rate drama</option>
                {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} / 10
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </section>

        {/* Synopsis & Where to Watch */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <section className="md:col-span-2 border border-gray-200 rounded-xl bg-white p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
              Synopsis
            </h2>
            <p className="text-base text-gray-700 leading-relaxed whitespace-pre-line">
              {drama.overview || 'No synopsis available for this drama yet.'}
            </p>

            <div className="pt-4 border-t border-gray-200 flex flex-wrap gap-2 items-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/works?fandom=${encodeURIComponent(title)}`)}
              >
                Read fanfiction for this drama
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/ships?q=${encodeURIComponent(title)}`)}
              >
                View ships &amp; couples
              </Button>
            </div>
          </section>

          <section className="border border-gray-200 rounded-xl bg-white p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2 flex items-center gap-2">
              <Tv size={18} className="text-rose" />
              Where to Watch
            </h2>
            {providerList && providerList.length > 0 ? (
              <div className="space-y-2">
                {providerList.map((p: any) => (
                  <div
                    key={p.provider_id}
                    className="flex items-center gap-3 p-2.5 rounded-lg border border-gray-200 bg-gray-50"
                  >
                    {p.logo_path && (
                      <img
                        src={`https://image.tmdb.org/t/p/w92${p.logo_path}`}
                        alt={p.provider_name}
                        className="w-8 h-8 rounded object-cover"
                      />
                    )}
                    <span className="text-sm font-medium text-gray-900">{p.provider_name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-600 leading-relaxed">
                Streaming availability varies by country. Check Viki, iQIYI, GagaOOLala, or official YouTube channels.
              </p>
            )}

            {drama.external_ids?.imdb_id && (
              <div className="pt-3 border-t border-gray-200">
                <a
                  href={`https://www.imdb.com/title/${drama.external_ids.imdb_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-between w-full px-3.5 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm font-semibold text-gray-900"
                >
                  <span>View on IMDb</span>
                  <ExternalLink size={15} />
                </a>
              </div>
            )}
          </section>
        </div>

        {/* Cast */}
        {fullCast.length > 0 && (
          <section className="border border-gray-200 rounded-xl bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
              <h2 className="text-lg font-semibold text-gray-900">Cast</h2>
              {fullCast.length > topCast.length && (
                <button
                  type="button"
                  onClick={() => setShowAllCast(!showAllCast)}
                  className="min-h-[44px] px-2 text-sm font-semibold text-rose hover:underline"
                >
                  {showAllCast ? 'Show less' : `View all (${fullCast.length})`}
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
                    className="flex flex-col items-center text-center p-3 rounded-lg border border-gray-200 bg-gray-50"
                  >
                    <div className="w-20 h-20 rounded-full overflow-hidden mb-2 bg-gray-200 border border-gray-200">
                      {headshot ? (
                        <img
                          src={headshot}
                          alt={actor.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-500 font-semibold text-lg">
                          {actor.name[0]}
                        </div>
                      )}
                    </div>
                    <div className="font-semibold text-sm text-gray-900 truncate w-full">
                      {actor.name}
                    </div>
                    {actor.character && (
                      <div className="text-xs text-gray-600 truncate w-full mt-0.5">
                        as {actor.character}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Native Drama Comments */}
        <section className="border border-gray-200 rounded-xl bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Drama Comments ({commentsTotal})
              </h2>
              <p className="text-sm text-gray-600">
                Share reviews, episode reactions, and thoughts directly on {title}.
              </p>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!drama || !commentText.trim() || postingComment) return;
              try {
                setPostingComment(true);
                setCommentError(null);
                const epNum = commentEpisode.trim() ? parseInt(commentEpisode.trim(), 10) : undefined;
                await createDramaComment(drama.id, {
                  content: commentText.trim(),
                  episodeNumber: epNum && epNum > 0 ? epNum : undefined,
                  hasSpoiler: commentSpoiler,
                  dramaTitle: title,
                });
                setCommentText('');
                setCommentEpisode('');
                setCommentSpoiler(false);
                const fresh = await listDramaComments(drama.id);
                setComments(fresh.items || []);
                setCommentsTotal(fresh.total || 0);
              } catch (err: any) {
                setCommentError(err?.message || 'Failed to post comment.');
              } finally {
                setPostingComment(false);
              }
            }}
            className="space-y-3 bg-gray-50 border border-gray-200 rounded-xl p-4"
          >
            <Textarea
              label="Add a comment"
              rows={3}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={`What did you think of ${title}?`}
              maxLength={2000}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                  <span>Episode (optional):</span>
                  <input
                    type="number"
                    min={1}
                    max={drama.number_of_episodes || 500}
                    value={commentEpisode}
                    onChange={(e) => setCommentEpisode(e.target.value)}
                    placeholder="#"
                    className="w-20 min-h-[38px] px-2.5 py-1 text-sm rounded-lg border border-gray-300 bg-white text-gray-900 focus:border-rose"
                  />
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none min-h-[38px]">
                  <input
                    type="checkbox"
                    checked={commentSpoiler}
                    onChange={(e) => setCommentSpoiler(e.target.checked)}
                    className="w-4 h-4 accent-[#C2255C] rounded border-gray-300"
                  />
                  Mark as spoiler
                </label>
              </div>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={postingComment || !commentText.trim()}
              >
                {postingComment ? 'Posting...' : 'Post Comment'}
              </Button>
            </div>
            {commentError && (
              <p className="text-sm text-red-600">{commentError}</p>
            )}
          </form>

          {comments.length === 0 ? (
            <EmptyState
              icon={<MessageCircle size={20} />}
              title="No comments yet"
              description={`Be the first fan to drop a comment or episode reaction for ${title}.`}
            />
          ) : (
            <div className="divide-y divide-gray-200">
              {comments.map((c) => {
                const renderItem = (item: DramaComment, isReply = false) => {
                  const name = item.user?.profile?.fullName || item.user?.username || 'Reader';
                  const avatarUrl = item.user?.profile?.avatar
                    ? resolveMediaUrl(item.user.profile.avatar)
                    : null;
                  const isOwner = user?._id && item.user?._id === user._id;
                  const spoilerHidden = item.hasSpoiler && !revealedSpoilers[item._id];

                  return (
                    <div
                      key={item._id}
                      className={isReply ? 'ml-6 sm:ml-10 pl-4 border-l-2 border-gray-200 pt-3 mt-3' : 'py-4'}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => item.user?.username && navigate(`/profile/${item.user.username}`)}
                          className="w-9 h-9 rounded-full bg-gray-100 border border-gray-200 overflow-hidden flex-shrink-0 flex items-center justify-center text-xs font-semibold text-gray-700"
                        >
                          {avatarUrl ? (
                            <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
                          ) : (
                            name.charAt(0).toUpperCase()
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => item.user?.username && navigate(`/profile/${item.user.username}`)}
                              className="text-sm font-semibold text-gray-900 hover:text-rose"
                            >
                              {name}
                            </button>
                            {item.episodeNumber && (
                              <span className="px-2 py-0.5 text-xs font-medium rounded bg-rose-tint text-rose">
                                Ep {item.episodeNumber}
                              </span>
                            )}
                            {item.hasSpoiler && (
                              <span className="px-2 py-0.5 text-xs font-medium rounded bg-amber-50 text-amber-800 border border-amber-200">
                                Spoiler
                              </span>
                            )}
                            <span className="text-xs text-gray-500">
                              {new Date(item.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          {spoilerHidden ? (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedSpoilers((prev) => ({ ...prev, [item._id]: true }))
                              }
                              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-sm hover:bg-gray-200"
                            >
                              <Eye size={14} />
                              Spoiler hidden — click to reveal
                            </button>
                          ) : (
                            <p className="mt-1.5 text-base text-gray-800 whitespace-pre-line break-words">
                              {item.content}
                            </p>
                          )}

                          <div className="mt-2 flex items-center gap-4 text-xs text-gray-600">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await toggleDramaCommentLike(item._id);
                                  const updateList = (arr: DramaComment[]): DramaComment[] =>
                                    arr.map((row) =>
                                      row._id === item._id
                                        ? { ...row, likedByMe: res.likedByMe, likesCount: res.likesCount }
                                        : { ...row, replies: row.replies ? updateList(row.replies) : [] }
                                    );
                                  setComments((prev) => updateList(prev));
                                } catch {}
                              }}
                              className={`inline-flex items-center gap-1 min-h-[36px] px-1.5 rounded hover:bg-gray-100 ${
                                item.likedByMe ? 'text-rose font-semibold' : 'text-gray-600'
                              }`}
                            >
                              <Heart size={14} fill={item.likedByMe ? 'currentColor' : 'none'} />
                              <span>{item.likesCount}</span>
                            </button>

                            {!isReply && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyToId((cur) => (cur === item._id ? null : item._id));
                                  setReplyText('');
                                }}
                                className="inline-flex items-center gap-1 min-h-[36px] px-1.5 rounded hover:bg-gray-100 text-gray-600"
                              >
                                <CornerDownRight size={14} />
                                Reply
                              </button>
                            )}

                            {isOwner && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await deleteDramaComment(item._id);
                                    const fresh = await listDramaComments(drama.id);
                                    setComments(fresh.items || []);
                                    setCommentsTotal(fresh.total || 0);
                                  } catch {}
                                }}
                                className="inline-flex items-center gap-1 min-h-[36px] px-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600"
                              >
                                <Trash2 size={14} />
                                Delete
                              </button>
                            )}
                          </div>

                          {replyToId === item._id && (
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                if (!replyText.trim() || postingComment) return;
                                try {
                                  setPostingComment(true);
                                  await createDramaComment(drama.id, {
                                    content: replyText.trim(),
                                    parentId: item._id,
                                    dramaTitle: title,
                                  });
                                  setReplyToId(null);
                                  setReplyText('');
                                  const fresh = await listDramaComments(drama.id);
                                  setComments(fresh.items || []);
                                  setCommentsTotal(fresh.total || 0);
                                } catch {}
                                finally {
                                  setPostingComment(false);
                                }
                              }}
                              className="mt-3 flex gap-2"
                            >
                              <input
                                type="text"
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder={`Reply to ${name}...`}
                                className="flex-1 min-h-[40px] px-3 py-1.5 text-sm rounded-lg border border-gray-300 bg-white text-gray-900 focus:border-rose"
                              />
                              <Button type="submit" variant="primary" size="sm" disabled={!replyText.trim() || postingComment}>
                                Reply
                              </Button>
                            </form>
                          )}

                          {item.replies && item.replies.length > 0 && (
                            <div>{item.replies.map((rep) => renderItem(rep, true))}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                };

                return renderItem(c, false);
              })}
            </div>
          )}
        </section>

        {/* Community Comments / Discussions for this drama (#hashtag) */}
        <section className="border border-gray-200 rounded-xl bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-2">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Community Posts (#{hashtag})
              </h2>
              <p className="text-sm text-gray-600">
                Feed posts tagged #{hashtag} in Community
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/community?tag=${encodeURIComponent(hashtag || title)}`)}
            >
              Post in Community
            </Button>
          </div>

          {taggedPosts.length === 0 ? (
            <EmptyState
              icon={<MessageCircle size={20} />}
              title={`No comments tagged #${hashtag} yet`}
              description="Start a thread in Community to discuss episodes or share a review."
              actionLabel="Write a post"
              onAction={() => navigate(`/community?tag=${encodeURIComponent(hashtag || title)}`)}
            />
          ) : (
            <div>
              {taggedPosts.map((post) => {
                const author = post.user?.profile?.fullName || post.user?.username || 'Reader';
                return (
                  <ListRow
                    key={post._id}
                    onClick={() => navigate(`/community?post=${post._id}`)}
                    meta={`${author} · ${new Date(post.createdAt).toLocaleDateString()}`}
                    title={
                      post.hasSpoiler
                        ? `[Spoiler] ${post.spoilerLabel || 'Open post to read'}`
                        : post.content
                    }
                    trailing={
                      <span className="text-xs text-gray-500">
                        {post.commentsCount ?? 0} comments
                      </span>
                    }
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Similar / Recommended Dramas */}
        {recommendations.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-gray-900 border-b border-gray-200 pb-2">
              You May Also Like
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
              {recommendations.map((rec: any) => {
                const recPoster = rec.poster_path
                  ? `https://image.tmdb.org/t/p/w342${rec.poster_path}`
                  : null;
                return (
                  <PosterTile
                    key={rec.id}
                    title={rec.name || rec.title}
                    imageUrl={recPoster}
                    badge={rec.vote_average > 0 ? `${rec.vote_average.toFixed(1)}` : undefined}
                    onClick={() => {
                      navigate(`/bldb/${rec.id}`);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Trailer Modal */}
      {showTrailer && trailer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={trailer.name || `${title} trailer`}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setShowTrailer(false)}
        >
          <div
            className="bg-white border border-gray-200 rounded-xl overflow-hidden max-w-3xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <span className="font-semibold text-base text-gray-900 truncate">
                {trailer.name || `${title} Trailer`}
              </span>
              <button
                type="button"
                onClick={() => setShowTrailer(false)}
                aria-label="Close trailer"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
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
    </Layout>
  );
}
