import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookMarked } from 'lucide-react';
import Layout from '../components/Layout';
import { listCurrentlyReading, type ReadingProgress } from '../api/readingProgress';
import { resolveMediaUrl } from '../utils/media';
import { Button, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';

export default function CurrentlyReading() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ReadingProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProgress = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listCurrentlyReading(30);
      setItems(res.items || []);
    } catch {
      setError('Could not load your reading progress.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProgress();
  }, []);

  const rows = useMemo(() => {
    return (items || []).map((p) => {
      const w: any = p.work;
      const title = w?.title || 'Untitled';
      const cover = w?.coverImage ? resolveMediaUrl(w.coverImage) : null;
      const author = w?.author?.profile?.fullName || w?.author?.username || 'Anonymous';
      const total = w?.chaptersTotal || w?.chaptersCount || 1;
      const chapter = p.lastChapterNumber || 1;
      const pct = Math.max(0, Math.min(100, Math.round(((p.pct ?? 0) as number) * 100)));
      return {
        id: p._id,
        workId: w?._id,
        title,
        cover,
        author,
        chapter,
        total,
        pct,
        updatedAt: p.updatedAt,
      };
    });
  }, [items]);

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="Currently Reading"
          subtitle="Pick up where you left off across saved stories."
          actions={
            <Button variant="outline" size="sm" onClick={() => navigate('/works')}>
              Browse works
            </Button>
          }
        />

        {loading ? (
          <LoadingState label="Loading your reading list..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadProgress()} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<BookMarked size={20} />}
            title="Nothing in your reading list yet"
            description="Open any story and start reading — your chapter progress will appear here."
            actionLabel="Browse works"
            onAction={() => navigate('/works')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rows.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => navigate(r.workId ? `/works/${r.workId}/chapters/${r.chapter}` : '/works')}
                className="group text-left rounded-xl border border-gray-200 bg-white hover:border-rose p-3.5 flex gap-4 transition-colors"
              >
                <div className="w-20 aspect-[2/3] rounded-lg bg-gray-100 border border-gray-200 shrink-0 overflow-hidden flex items-center justify-center">
                  {r.cover ? (
                    <img
                      src={r.cover}
                      alt={r.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl font-bold text-gray-400">
                      {(r.title || 'W')[0]?.toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between space-y-2">
                  <div>
                    <h2 className="text-base font-semibold text-gray-900 group-hover:text-rose truncate">
                      {r.title}
                    </h2>
                    <p className="text-sm text-gray-600 truncate">by {r.author}</p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-700">
                      <span>
                        Chapter {r.chapter} of {r.total}
                      </span>
                      <span className="tabular-nums text-rose font-semibold">{r.pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                      <div
                        className="h-full bg-rose rounded-full"
                        style={{ width: `${r.pct}%` }}
                      />
                    </div>
                  </div>

                  {r.updatedAt && (
                    <div className="text-xs text-gray-500">
                      Updated {new Date(r.updatedAt).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
