// src/api/tmdbDetails.ts
import { apiRequest } from './client';

const TMDB_KEY = import.meta.env.VITE_TMDB_KEY;

export async function getTvFullDetails(id: number): Promise<any> {
  // 1. Try secure backend proxy
  try {
    const data = await apiRequest(`/tmdb/details/${id}`);
    if (data && (data.id || data.name)) {
      return data;
    }
  } catch (err) {
    console.warn('Backend TMDB details proxy failed, falling back to direct request:', err);
  }

  // 2. Direct client fallback
  if (!TMDB_KEY) throw new Error('Missing TMDB API key');

  const url = `https://api.themoviedb.org/3/tv/${id}?api_key=${TMDB_KEY}&language=en-US&append_to_response=aggregate_credits,credits,images,videos,recommendations,similar,external_ids,content_ratings,reviews,watch/providers&include_image_language=en,null`;

  const res = await fetch(url);
  if (!res.ok) {
    console.error('TMDB direct full details failed:', res.status, res.statusText);
    throw new Error('Failed to fetch TMDB full details');
  }

  return await res.json();
}
