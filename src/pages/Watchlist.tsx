import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookmarkCheck, Eye, CheckCircle2, Clock, XCircle, Star, Plus, Trash2, Film } from 'lucide-react';
import Layout from '../components/Layout';
import {
  getMyWatchlist,
  removeWatchlistEntry,
  upsertWatchlistEntry,
  type WatchlistEntry,
  type WatchlistStatus,
} from '../api/watchlist';

const STATUS_TABS: Array<{ value: 'all' | WatchlistStatus; label: string; icon: any; badge: string }> = [
  { value: 'all', label: 'All', icon: BookmarkCheck, badge: 'bg-gray-900 text-white' },
  { value: 'watching', label: 'Watching', icon: Eye, badge: 'bg-purple-100 text-purple-800' },
  { value: 'want_to_watch', label: 'Want to Watch', icon: Clock, badge: 'bg-amber-100 text-amber-800' },
  { value: 'completed', label: 'Completed', icon: CheckCircle2, badge: 'bg-emerald-100 text-emerald-800' },
  { value: 'dropped', label: 'Dropped', icon: XCircle, badge: 'bg-rose-100 text-rose-800' },
];

export default function Watchlist() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<WatchlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | WatchlistStatus>('all');

  useEffect(() => {
    void getMyWatchlist()
      .then((list) => setEntries(list))
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      all: entries.length,
      watching: 0,
      want_to_watch: 0,
      completed: 0,
      dropped: 0,
    };
    for (const e of entries) {
      map[e.status] = (map[e.status] || 0) + 1;
    }
    return map;
  }, [entries]);

  const filtered = useMemo(() => {
    if (filter === 'all') return entries;
    return entries.filter((e) => e.status === filter);
  }, [entries, filter]);

  const handleUpdate = async (
    entry: WatchlistEntry,
    patch: Partial<Pick<WatchlistEntry, 'status' | 'rating' | 'episodesWatched'>>
  ) => {
    const next = { ...entry, ...patch };
    setEntries((prev) => prev.map((e) => (e._id === entry._id ? next : e)));
    try {
      const saved = await upsertWatchlistEntry(entry.tmdbId, {
        title: entry.title,
        posterPath: entry.posterPath,
        status: next.status,
        rating: next.rating,
        episodesWatched: next.episodesWatched,
        totalEpisodes: entry.totalEpisodes,
      });
      setEntries((prev) => prev.map((e) => (e._id === entry._id ? saved : e)));
    } catch {
      setEntries((prev) => prev.map((e) => (e._id === entry._id ? entry : e)));
    }
  };

  const handleRemove = async (entry: WatchlistEntry) => {
    setEntries((prev) => prev.filter((e) => e._id !== entry._id));
    try {
      await removeWatchlistEntry(entry.tmdbId);
    } catch {
      setEntries((prev) => [entry, ...prev]);
    }
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-500 to-amber-500 bg-clip-text text-transparent">
              My Drama Watchlist
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Track episodes, rate shows, and organize everything you’re watching.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/bldb')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-600 to-pink-500 text-white text-xs font-bold shadow-md hover:shadow-lg transition self-start sm:self-auto"
          >
            <Film size={15} /> Discover Dramas
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((t) => {
            const Icon = t.icon;
            const active = filter === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setFilter(t.value)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition ${
                  active
                    ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white border-transparent shadow-sm'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-purple-300'
                }`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    active ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {counts[t.value] || 0}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-purple-50 p-12 text-center space-y-3 shadow-xs">
            <BookmarkCheck size={40} className="mx-auto text-purple-400" />
            <p className="text-base font-bold text-gray-800">No dramas in this list yet</p>
            <p className="text-xs text-gray-500">
              Open any drama in BLDB to add it to your watchlist and track episodes!
            </p>
            <button
              type="button"
              onClick={() => navigate('/bldb')}
              className="px-5 py-2 rounded-full bg-purple-600 text-white text-xs font-bold hover:bg-purple-700"
            >
              Browse BLDB
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {filtered.map((entry) => {
              const poster = entry.posterPath ? `https://image.tmdb.org/t/p/w342${entry.posterPath}` : null;
              const maxEp = entry.totalEpisodes || 0;
              return (
                <div
                  key={entry._id}
                  className="bg-white rounded-2xl border border-purple-100 shadow-xs hover:shadow-md transition p-4 flex gap-4"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/bldb/${entry.tmdbId}`)}
                    className="w-20 h-28 rounded-xl overflow-hidden bg-gray-100 shrink-0"
                  >
                    {poster ? (
                      <img src={poster} alt={entry.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <Film size={24} />
                      </div>
                    )}
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/bldb/${entry.tmdbId}`)}
                        className="text-left font-bold text-sm text-gray-900 hover:text-purple-600 line-clamp-2"
                      >
                        {entry.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRemove(entry)}
                        className="p-1 rounded text-gray-400 hover:text-rose-600 shrink-0"
                        title="Remove from watchlist"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={entry.status}
                        onChange={(e) =>
                          void handleUpdate(entry, { status: e.target.value as WatchlistStatus })
                        }
                        className="text-xs px-2.5 py-1 rounded-lg border border-gray-200 bg-gray-50 font-medium text-gray-800"
                      >
                        <option value="watching">Watching</option>
                        <option value="want_to_watch">Want to Watch</option>
                        <option value="completed">Completed</option>
                        <option value="dropped">Dropped</option>
                      </select>

                      <select
                        value={entry.rating || 0}
                        onChange={(e) =>
                          void handleUpdate(entry, { rating: Number(e.target.value) })
                        }
                        className="text-xs px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 font-semibold text-amber-800"
                      >
                        <option value={0}>No Rating</option>
                        {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            ★ {n}/10
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-600 pt-1">
                      <span className="flex items-center gap-1">
                        {entry.rating > 0 && <Star size={12} className="text-amber-400" fill="currentColor" />}
                        Ep {entry.episodesWatched}
                        {maxEp > 0 ? ` / ${maxEp}` : ''}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          const nextEp =
                            maxEp > 0 ? Math.min(maxEp, entry.episodesWatched + 1) : entry.episodesWatched + 1;
                          const nextStatus =
                            maxEp > 0 && nextEp >= maxEp ? 'completed' : entry.status;
                          void handleUpdate(entry, {
                            episodesWatched: nextEp,
                            status: nextStatus,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold"
                      >
                        <Plus size={12} /> 1 Ep
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}

