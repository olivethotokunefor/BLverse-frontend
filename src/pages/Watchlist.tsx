import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookmarkCheck, Film, Plus, Star, Trash2 } from 'lucide-react';
import Layout from '../components/Layout';
import {
  getMyWatchlist,
  removeWatchlistEntry,
  upsertWatchlistEntry,
  type WatchlistEntry,
  type WatchlistStatus,
} from '../api/watchlist';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Select,
  Tabs,
  type TabItem,
} from '../components/ui';

type FilterTab = 'all' | WatchlistStatus;

export default function Watchlist() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<WatchlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>('all');

  const loadWatchlist = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getMyWatchlist();
      setEntries(list);
    } catch {
      setError('Could not load your watchlist. Please try again.');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWatchlist();
  }, []);

  const counts = useMemo(() => {
    const map: Record<FilterTab, number> = {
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

  const tabItems: TabItem<FilterTab>[] = [
    { value: 'all', label: 'All', count: counts.all },
    { value: 'watching', label: 'Watching', count: counts.watching },
    { value: 'want_to_watch', label: 'Want to Watch', count: counts.want_to_watch },
    { value: 'completed', label: 'Completed', count: counts.completed },
    { value: 'dropped', label: 'Dropped', count: counts.dropped },
  ];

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
        <PageHeader
          title="My Watchlist"
          subtitle="Track watched episodes, rate dramas, and organize what comes next."
          actions={
            <Button variant="primary" size="sm" onClick={() => navigate('/bldb')}>
              <Film size={16} /> Discover dramas
            </Button>
          }
        />

        <Tabs
          items={tabItems}
          value={filter}
          onChange={setFilter}
          ariaLabel="Filter watchlist by status"
        />

        {loading ? (
          <LoadingState label="Loading watchlist..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadWatchlist()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<BookmarkCheck size={20} />}
            title="No dramas in this list yet"
            description="Open any show in the Drama Database to track episodes and add a rating."
            actionLabel="Browse BLDB"
            onAction={() => navigate('/bldb')}
          />
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {filtered.map((entry) => {
              const poster = entry.posterPath
                ? `https://image.tmdb.org/t/p/w342${entry.posterPath}`
                : null;
              const maxEp = entry.totalEpisodes || 0;
              return (
                <div
                  key={entry._id}
                  className="bg-white rounded-xl border border-gray-200 p-4 flex gap-4"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/bldb/${entry.tmdbId}`)}
                    aria-label={`Open ${entry.title}`}
                    className="w-20 h-28 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0"
                  >
                    {poster ? (
                      <img
                        src={poster}
                        alt={entry.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <Film size={22} />
                      </div>
                    )}
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/bldb/${entry.tmdbId}`)}
                        className="min-h-[44px] text-left font-semibold text-base text-gray-900 hover:text-rose line-clamp-2 flex items-center"
                      >
                        {entry.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRemove(entry)}
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-400 hover:text-rose hover:bg-rose-tint shrink-0"
                        aria-label={`Remove ${entry.title} from watchlist`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Select
                        label={`Status for ${entry.title}`}
                        hideLabel
                        value={entry.status}
                        onChange={(e) =>
                          void handleUpdate(entry, { status: e.target.value as WatchlistStatus })
                        }
                      >
                        <option value="watching">Watching</option>
                        <option value="want_to_watch">Want to Watch</option>
                        <option value="completed">Completed</option>
                        <option value="dropped">Dropped</option>
                      </Select>

                      <Select
                        label={`Rating for ${entry.title}`}
                        hideLabel
                        value={entry.rating || 0}
                        onChange={(e) =>
                          void handleUpdate(entry, { rating: Number(e.target.value) })
                        }
                      >
                        <option value={0}>No Rating</option>
                        {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>
                            {n} / 10
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="flex items-center justify-between text-sm text-gray-700 pt-1">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        {entry.rating > 0 && (
                          <Star size={14} className="text-rose" fill="currentColor" />
                        )}
                        Ep {entry.episodesWatched}
                        {maxEp > 0 ? ` / ${maxEp}` : ''}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          const nextEp =
                            maxEp > 0
                              ? Math.min(maxEp, entry.episodesWatched + 1)
                              : entry.episodesWatched + 1;
                          const nextStatus =
                            maxEp > 0 && nextEp >= maxEp ? 'completed' : entry.status;
                          void handleUpdate(entry, {
                            episodesWatched: nextEp,
                            status: nextStatus,
                          });
                        }}
                        className="min-h-[44px] inline-flex items-center gap-1 px-3 rounded-lg bg-rose-tint hover:bg-rose hover:text-white text-rose text-sm font-semibold transition-colors"
                      >
                        <Plus size={14} /> 1 Ep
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
