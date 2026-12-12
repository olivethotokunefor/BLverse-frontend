// src/api/tmdb.ts
// Uses backend proxy by default to keep keys secure, with client-side fallback if backend is unavailable.
import { apiRequest } from './client';

export type TmdbTvResult = {
  id: number;
  name?: string;
  original_name?: string;
  origin_country?: string[];
  first_air_date?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  overview?: string;
};

export type TmdbSearchResponse = {
  results: TmdbTvResult[];
};

const CLIENT_TMDB_KEY = import.meta.env.VITE_TMDB_KEY || '';

async function fallbackDirectSearch(query: string): Promise<TmdbSearchResponse> {
  if (!CLIENT_TMDB_KEY) return { results: [] };
  const url = `https://api.themoviedb.org/3/search/tv?api_key=${CLIENT_TMDB_KEY}&query=${encodeURIComponent(query)}&language=en-US&page=1`;
  const res = await fetch(url);
  if (!res.ok) return { results: [] };
  const json = await res.json();
  return { results: json.results || [] };
}

async function fallbackDirectDiscover(): Promise<TmdbSearchResponse> {
  if (!CLIENT_TMDB_KEY) return { results: [] };
  const url = `https://api.themoviedb.org/3/discover/tv?api_key=${CLIENT_TMDB_KEY}&with_genres=18,10749&with_original_language=th|ko|ja|zh|tl&sort_by=popularity.desc`;
  const res = await fetch(url);
  if (!res.ok) return { results: [] };
  const json = await res.json();
  return { results: json.results || [] };
}

async function fallbackDirectDetails(id: number): Promise<any> {
  if (!CLIENT_TMDB_KEY) throw new Error('TMDB key not found');
  const url = `https://api.themoviedb.org/3/tv/${id}?api_key=${CLIENT_TMDB_KEY}&language=en-US`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch drama details');
  return res.json();
}

export async function searchBLDramas(
  query?: string,
  opts?: { fallbackDiscover?: boolean }
): Promise<TmdbSearchResponse> {
  const trimmed = query?.trim() ?? '';
  const fallbackDiscover = opts?.fallbackDiscover !== false;

  if (trimmed.length === 0) {
    if (fallbackDiscover) return await discoverBLDramas();
    return { results: [] };
  }

  try {
    const data = await apiRequest<TmdbSearchResponse>(`/tmdb/search?query=${encodeURIComponent(trimmed)}`);
    if ((!data.results || data.results.length === 0) && fallbackDiscover) {
      return await discoverBLDramas();
    }
    return data;
  } catch (err) {
    console.warn('Backend TMDB proxy failed, using fallback:', err);
    const fallback = await fallbackDirectSearch(trimmed);
    if ((!fallback.results || fallback.results.length === 0) && fallbackDiscover) {
      return await fallbackDirectDiscover();
    }
    return fallback;
  }
}

export async function discoverBLDramas(): Promise<TmdbSearchResponse> {
  try {
    return await apiRequest<TmdbSearchResponse>('/tmdb/discover');
  } catch (err) {
    console.warn('Backend TMDB discover failed, using fallback:', err);
    return await fallbackDirectDiscover();
  }
}

export async function getDramaDetails(
  id: number
): Promise<TmdbTvResult & { genres?: { id: number; name: string }[]; number_of_episodes?: number; number_of_seasons?: number; homepage?: string | null }> {
  try {
    return await apiRequest(`/tmdb/details/${id}`);
  } catch (err) {
    console.warn('Backend TMDB details failed, using fallback:', err);
    return await fallbackDirectDetails(id);
  }
}
