import { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout';
import { listCurrentlyReading, type ReadingProgress } from '../api/readingProgress';
import { resolveMediaUrl } from '../utils/media';
import { Link } from 'react-router-dom';

export default function CurrentlyReading() {
  const [items, setItems] = useState<ReadingProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const res = await listCurrentlyReading(30);
        if (!mounted) return;
        setItems(res.items || []);
      } catch {
        if (!mounted) return;
        setItems([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const rows = useMemo(() => {
    return (items || []).map((p) => {
      const w: any = p.work;
      const title = w?.title || 'Untitled';
      const cover = w?.coverImage ? resolveMediaUrl(w.coverImage) : null;
      const author = w?.author?.profile?.fullName || w?.author?.username || 'Anonymous';
      const total = w?.chaptersTotal || w?.chaptersCount || 1;
      const chapter = p.lastChapterNumber || 1;
      const pct = Math.round(((p.pct ?? 0) as number) * 100);
      return { id: p._id, workId: w?._id, title, cover, author, chapter, total, pct, updatedAt: p.updatedAt };
    });
  }, [items]);

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-end justify-between gap-3 mb-4">
          <div>
            <div className="text-2xl font-bold">Currently Reading</div>
            <div className="text-sm text-gray-600">Your most recently opened works.</div>
          </div>
          <Link to="/works" className="px-3 py-1.5 rounded-full border bg-white hover:bg-gray-50 text-sm">Browse works</Link>
        </div>

        {loading ? (
          <div className="py-16 text-center text-gray-500">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border bg-white p-8 text-center">
            <div className="text-lg font-semibold">Nothing here yet</div>
            <div className="mt-1 text-sm text-gray-600">Open a work and start reading — it will show up here.</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rows.map((r) => (
              <Link
                key={r.id}
                to={r.workId ? `/works/${r.workId}/chapters/${r.chapter}` : '/works'}
                className="group rounded-2xl border bg-white overflow-hidden shadow-sm hover:shadow-lg transition-shadow"
              >
                <div className="flex">
                  <div className="w-24 h-28 bg-gradient-to-br from-fuchsia-100 to-indigo-100 flex-shrink-0 overflow-hidden">
                    {r.cover ? (
                      <img src={r.cover} alt={r.title} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform" />
                    ) : null}
                  </div>
                  <div className="flex-1 p-3 min-w-0">
                    <div className="font-semibold truncate">{r.title}</div>
                    <div className="text-xs text-gray-600 truncate">by {r.author}</div>

                    <div className="mt-2 text-xs text-gray-700">Chapter {r.chapter} of {r.total}</div>
                    <div className="mt-2 h-2 rounded-full bg-gray-200 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-indigo-600 to-fuchsia-600" style={{ width: `${Math.max(0, Math.min(100, r.pct))}%` }} />
                    </div>

                    <div className="mt-2 text-[11px] text-gray-500">
                      {r.updatedAt ? `Updated ${new Date(r.updatedAt).toLocaleString()}` : ''}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
