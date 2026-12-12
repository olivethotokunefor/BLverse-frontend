import { apiRequest } from './client';

export type WatchlistStatus = 'watching' | 'want_to_watch' | 'completed' | 'dropped';

export type WatchlistEntry = {
  _id: string;
  user: string;
  tmdbId: number;
  title: string;
  posterPath: string;
  status: WatchlistStatus;
  rating: number;
  episodesWatched: number;
  totalEpisodes: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type DramaWatchlistStats = {
  tmdbId: number;
  counts: Record<WatchlistStatus, number>;
  averageRating: number;
  ratingsCount: number;
  myEntry: WatchlistEntry | null;
};

export async function getMyWatchlist(status?: WatchlistStatus) {
  const q = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest<WatchlistEntry[]>(`/watchlist${q}`);
}

export async function getUserWatchlist(userIdOrUsername: string) {
  return apiRequest<WatchlistEntry[]>(`/watchlist/user/${encodeURIComponent(userIdOrUsername)}`);
}

export async function getDramaWatchlistStats(tmdbId: number) {
  return apiRequest<DramaWatchlistStats>(`/watchlist/drama/${tmdbId}`);
}

export async function upsertWatchlistEntry(
  tmdbId: number,
  payload: {
    title?: string;
    posterPath?: string;
    status: WatchlistStatus;
    rating?: number;
    episodesWatched?: number;
    totalEpisodes?: number;
    notes?: string;
  }
) {
  return apiRequest<WatchlistEntry>(`/watchlist/${tmdbId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function removeWatchlistEntry(tmdbId: number) {
  return apiRequest<{ ok: boolean }>(`/watchlist/${tmdbId}`, {
    method: 'DELETE',
  });
}

