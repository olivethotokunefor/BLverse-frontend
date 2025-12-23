// src/api/tmdb.ts
const TMDB_KEY = import.meta.env.VITE_TMDB_KEY;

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

// BL fallback: Filter by romance/drama + Asian languages
async function fetchBLDiscover(): Promise<TmdbSearchResponse> {
  const url = `https://api.themoviedb.org/3/discover/tv?api_key=${TMDB_KEY}&with_genres=18,10749&with_original_language=th|ko|ja|zh|tl&sort_by=popularity.desc`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("TMDB discover failed");

  const json = await res.json();
  return { results: json.results ?? [] };
}

export async function searchBLDramas(query?: string, opts?: { fallbackDiscover?: boolean }): Promise<TmdbSearchResponse> {
  if (!TMDB_KEY) throw new Error("Missing TMDB API key");

  const trimmed = query?.trim() ?? "";
  const fallbackDiscover = opts?.fallbackDiscover !== false;

  // If no search input → return BL discover
  if (trimmed.length === 0) {
    console.log("TMDB → Using BL DISCOVER fallback");
    return await fetchBLDiscover();
  }

  // Normal TMDB search (title-based)
  const encoded = encodeURIComponent(trimmed);

  const url = `https://api.themoviedb.org/3/search/tv?api_key=${TMDB_KEY}&query=${encoded}&language=en-US&page=1`;

  console.log("TMDB → calling search:", url);

  const res = await fetch(url);
  if (!res.ok) {
    console.error("TMDB → search FAILED:", res.status, res.statusText);
    throw new Error("Failed to fetch TMDB search");
  }

  const data = await res.json();

  console.log("TMDB → search result:", {
    query: trimmed,
    count: data.results?.length ?? 0,
  });

  // If search returned nothing → fallback to BL discover
  if (!data.results || data.results.length === 0) {
    if (fallbackDiscover) {
      console.log("TMDB → No results, using BL DISCOVER fallback");
      return await fetchBLDiscover();
    }
    return { results: [] };
  }

  return { results: data.results };
}

export async function getDramaDetails(id: number): Promise<TmdbTvResult & { genres?: { id: number; name: string }[]; number_of_episodes?: number; number_of_seasons?: number; homepage?: string | null; }> {
  if (!TMDB_KEY) throw new Error("Missing TMDB API key");

  const url = `https://api.themoviedb.org/3/tv/${id}?api_key=${TMDB_KEY}&language=en-US`;

  console.log("TMDB → calling details:", url);

  const res = await fetch(url);
  if (!res.ok) {
    console.error("TMDB → details FAILED:", res.status, res.statusText);
    throw new Error("Failed to fetch TMDB details");
  }

  const data = await res.json();
  console.log("TMDB → details result for", id, data);
  return data;
}