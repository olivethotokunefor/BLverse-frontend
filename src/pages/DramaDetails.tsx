import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Star, Globe } from 'lucide-react';
import Layout from '../components/Layout';
import { getTvFullDetails } from '../api/tmdbDetails';

type DramaDetailsType = {
  id: number;
  name?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  first_air_date?: string;
  origin_country?: string[];
  genres?: { id: number; name: string }[];
  number_of_episodes?: number;
  number_of_seasons?: number;
  homepage?: string | null;
  videos?: { results: Array<{ key: string; site: string; type: string; name: string; official?: boolean }> };
  credits?: { cast: Array<{ id: number; name: string; character?: string; profile_path?: string | null }>; crew: Array<any> };
  content_ratings?: { results: Array<{ iso_3166_1: string; rating: string }> };
  external_ids?: { imdb_id?: string | null };
  "watch/providers"?: { results: Record<string, { link?: string; flatrate?: Array<{ provider_id: number; provider_name: string; logo_path: string }>; buy?: Array<any>; rent?: Array<any> }> };
  original_language?: string;
  status?: string;
};

export default function DramaDetails() {
  const { tmdbId } = useParams<{ tmdbId: string }>();
  const navigate = useNavigate();
  const [drama, setDrama] = useState<DramaDetailsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAllCast, setShowAllCast] = useState(false);

  useEffect(() => {
    if (!tmdbId) return;

    const loadDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getTvFullDetails(Number(tmdbId));
        setDrama(data);
      } catch (err) {
        console.error('Error loading drama details:', err);
        setError('Failed to load drama details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadDetails();
  }, [tmdbId]);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600" />
        </div>
      </Layout>
    );
  }

  if (error || !drama) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto space-y-4">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors"
          >
            <ArrowLeft size={20} />
            <span>Back</span>
          </button>
          <p className="text-red-600">{error ?? 'Drama not found.'}</p>
        </div>
      </Layout>
    );
  }

  const title = drama.name || drama.original_name || 'Untitled';
  const year = drama.first_air_date ? new Date(drama.first_air_date).getFullYear() : null;
  const posterUrl = drama.poster_path
    ? `https://image.tmdb.org/t/p/w500${drama.poster_path}`
    : null;
  const backdropUrl = drama.backdrop_path
    ? `https://image.tmdb.org/t/p/original${drama.backdrop_path}`
    : null;

  const usRating = drama.content_ratings?.results?.find((r) => r.iso_3166_1 === 'US')?.rating;
  const youtubeTrailer = drama.videos?.results?.find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
  );
  const providersUS = (drama as any)["watch/providers"]?.results?.US;
  const providerNames: string[] = providersUS?.flatrate?.map((p: any) => p.provider_name) ?? [];
  const topCast = drama.credits?.cast?.slice(0, 8) ?? [];
  const fullCast = drama.credits?.cast ?? [];
  const castList = showAllCast ? fullCast : topCast;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-8">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors"
        >
          <ArrowLeft size={20} />
          <span>Back</span>
        </button>

        <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-gradient-to-br from-purple-600 via-pink-500 to-blue-500">
          {backdropUrl && (
            <img
              src={backdropUrl}
              alt={title}
              className="w-full h-64 object-cover opacity-40"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
          <div className="relative z-10 p-6 md:p-10 flex flex-col md:flex-row gap-6">
            {posterUrl && (
              <img
                src={posterUrl}
                alt={title}
                className="w-40 md:w-56 rounded-2xl shadow-xl object-cover"
              />
            )}
            <div className="flex-1 space-y-3 text-white">
              <h1 className="text-3xl md:text-4xl font-bold">{title}</h1>
              <p className="text-sm text-white/80">
                {year && `${year} • `}
                {drama.origin_country?.join(', ')}
              </p>
              <div className="flex items-center gap-2 text-sm">
                <Star size={18} className="text-yellow-300" />
                <span className="font-semibold">
                  {drama.vote_average?.toFixed(1) ?? 'N/A'}
                </span>
              </div>              {(drama.status || drama.original_language) && (
                <div className="text-xs text-white/80">
                  {drama.status && (
                    <span className="mr-3">Status: {drama.status}</span>
                  )}
                  {drama.original_language && (
                    <span>Original: {drama.original_language.toUpperCase()}</span>
                  )}
                </div>
              )}
              {drama.genres && drama.genres.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {drama.genres.map((g) => (
                    <span
                      key={g.id}
                      className="px-3 py-1 rounded-full bg-white/15 text-xs font-semibold"
                    >
                      {g.name}
                    </span>
                  ))}
                </div>
              )}
              <div className="text-xs text-white/80 mt-2">
                {drama.number_of_seasons != null && (
                  <span className="mr-3">
                    Seasons: {drama.number_of_seasons}
                  </span>
                )}
                {drama.number_of_episodes != null && (
                  <span>Episodes: {drama.number_of_episodes}</span>
                )}
              </div>
              {drama.homepage && (
                <a
                  href={drama.homepage}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 mt-3 text-sm underline hover:text-yellow-200"
                >
                  <Globe size={16} />
                  Official site
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-lg p-6 md:p-8 space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">Synopsis</h2>
          <p className="text-gray-700 leading-relaxed">
            {drama.overview || 'No description available.'}
          </p>
        </div>

        {(usRating || youtubeTrailer || providerNames.length > 0 || drama.external_ids?.imdb_id) && (
          <div className="bg-white rounded-3xl shadow-lg p-6 md:p-8 space-y-3">
            <h2 className="text-xl font-semibold text-gray-800">Extras</h2>
            <div className="flex flex-wrap gap-3 text-sm text-gray-700">
              {usRating && (
                <span className="px-3 py-1 rounded-full bg-gray-100">US Rating: {usRating}</span>
              )}
              {youtubeTrailer && (
                <a
                  href={`https://www.youtube.com/watch?v=${youtubeTrailer.key}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 rounded-full bg-purple-100 text-purple-700 hover:bg-purple-200"
                >
                  Watch Trailer
                </a>
              )}
              {providerNames.length > 0 && (
                <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700">
                  Watch on: {providerNames.join(', ')}
                </span>
              )}
              {drama.external_ids?.imdb_id && (
                <a
                  href={`https://www.imdb.com/title/${drama.external_ids.imdb_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                >
                  IMDB Page
                </a>
              )}
            </div>
          </div>
        )}

        {(fullCast.length > 0) && (
          <div className="bg-white rounded-3xl shadow-lg p-6 md:p-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Cast</h2>
              {fullCast.length > topCast.length && (
                <button
                  onClick={() => setShowAllCast((v) => !v)}
                  className="text-sm text-purple-700 hover:underline"
                >
                  {showAllCast ? 'Show less' : `View all (${fullCast.length})`}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {castList.map((c) => {
                const headshot = c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : null;
                return (
                  <div key={c.id} className="flex items-center gap-5 p-5 md:p-6 rounded-2xl bg-gray-50 border border-gray-200">
                    {headshot && (
                      <img src={headshot} alt={c.name} className="w-48 h-48 md:w-56 md:h-56 rounded-full object-cover" />
                    )}
                    <div className="flex-1">
                      <div className="text-xl md:text-2xl font-semibold text-gray-800">{c.name}</div>
                      {c.character && (
                        <div className="text-base md:text-lg text-gray-600">as {c.character}</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}