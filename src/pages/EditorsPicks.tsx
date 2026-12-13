import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchEditorsPicks, type CuratedPickList, type PickItem } from '../api/picks';
import { EmptyState, ErrorState, LoadingState, PageHeader, PosterTile } from '../components/ui';

const FILTER_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'region:thai', label: 'Thai' },
  { id: 'region:korean', label: 'Korean' },
  { id: 'region:japanese', label: 'Japanese' },
  { id: 'region:taiwanese', label: 'Taiwanese' },
  { id: 'trope:enemies', label: 'Enemies to Lovers' },
  { id: 'trope:friends', label: 'Friends to Lovers' },
  { id: 'trope:foundfamily', label: 'Found Family' },
  { id: 'vibe:slowburn', label: 'Slow Burn' },
  { id: 'vibe:sliceoflife', label: 'Slice of Life' },
  { id: 'vibe:angst', label: 'Angst & Healing' },
  { id: 'genre:fantasy', label: 'Fantasy' },
  { id: 'genre:thriller', label: 'Thriller' },
  { id: 'genre:school', label: 'School' },
  { id: 'genre:workplace', label: 'Workplace' },
  { id: 'genre:sports', label: 'Sports & Music' },
];

export default function EditorsPicks() {
  const [lists, setLists] = useState<CuratedPickList[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string>('all');
  const navigate = useNavigate();

  const loadPicks = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchEditorsPicks();
      setLists(res.lists || []);
    } catch (err: any) {
      setError(err?.message || "Could not load Editor's Picks right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPicks();
  }, []);

  const filtered = useMemo(() => {
    return lists
      .filter((l) => activeTag === 'all' || (l.tags || []).includes(activeTag))
      .filter((l) => l.items.length > 0);
  }, [lists, activeTag]);

  const openItem = (it: PickItem) => {
    if (it.tmdbId) {
      navigate(`/bldb/${it.tmdbId}`);
      return;
    }
    const q = encodeURIComponent(it.title);
    navigate(`/bldb?q=${q}&auto=1`);
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-8 pb-12">
        <PageHeader
          title="Editor's Picks"
          subtitle="Curated starter lists, regional highlights, and trope recommendations."
        />

        {/* Filter Chips */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter curated lists">
          {FILTER_CHIPS.map((chip) => {
            const active = activeTag === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveTag(chip.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  active
                    ? 'bg-rose text-white border-rose font-semibold'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <LoadingState label="Loading curated lists and posters..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadPicks()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Star size={20} />}
            title="No lists match this filter"
            description="Try selecting All or pick another trope or region."
            actionLabel="Show all lists"
            onAction={() => setActiveTag('all')}
          />
        ) : (
          <div className="space-y-8">
            {filtered.map((list) => (
              <section
                key={list.id}
                className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-5"
              >
                <div className="border-b border-gray-200 pb-3 space-y-1">
                  <h2 className="text-xl font-bold text-gray-900">{list.title}</h2>
                  <p className="text-base text-gray-600">{list.description}</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {list.items.map((item, i) => (
                    <PosterTile
                      key={`${list.id}-${item.title}-${i}`}
                      title={item.title}
                      imageUrl={item.image || null}
                      subtitle={item.year || `#${i + 1}`}
                      badge={item.rating ? `${item.rating.toFixed(1)}` : `#${i + 1}`}
                      onClick={() => openItem(item)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
