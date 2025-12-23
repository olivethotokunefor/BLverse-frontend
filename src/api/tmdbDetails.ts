// src/api/tmdbDetails.ts
const TMDB_KEY = import.meta.env.VITE_TMDB_KEY;

export async function getTvFullDetails(id: number): Promise<any> {
  if (!TMDB_KEY) throw new Error('Missing TMDB API key');

  const url = `https://api.themoviedb.org/3/tv/${id}?api_key=${TMDB_KEY}&language=en-US&append_to_response=aggregate_credits,credits,images,videos,recommendations,similar,external_ids,content_ratings,reviews,watch/providers&include_image_language=en,null`;

  const res = await fetch(url);
  if (!res.ok) {
    console.error('TMDB → full details FAILED:', res.status, res.statusText);
    throw new Error('Failed to fetch TMDB full details');
  }

  const data = await res.json();
  return data;
}
