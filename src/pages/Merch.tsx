import { useEffect, useState } from 'react';
import { ExternalLink, ShoppingBag } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchMerchItems } from '../api/merch';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  PosterTile,
  Tabs,
  type TabItem,
} from '../components/ui';

type UIItem = {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  link: string;
  type: string;
  created_at: string;
};

type MerchType = 'all' | 'merchandise' | 'books' | 'manga' | 'manhwa';

const TYPE_TABS: TabItem<MerchType>[] = [
  { value: 'all', label: 'All' },
  { value: 'merchandise', label: 'Merchandise' },
  { value: 'books', label: 'Books' },
  { value: 'manga', label: 'Manga' },
  { value: 'manhwa', label: 'Manhwa' },
];

export default function Merch() {
  const [items, setItems] = useState<UIItem[]>([]);
  const [filter, setFilter] = useState<MerchType>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadItems = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMerchItems(filter);
      const mapped: UIItem[] = data.map((it) => ({
        id: it._id,
        title: it.title,
        description: it.description || '',
        image_url: it.imageUrl || null,
        link: it.link || '#',
        type: it.type,
        created_at: it.createdAt,
      }));
      setItems(mapped);
    } catch (err) {
      console.error('Error fetching merch:', err);
      setError('Could not load merch items. Please try again.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, [filter]);

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="Merch & Reading"
          subtitle="Official and fan-made BL merchandise, novels, manga, and manhwa."
        />

        <Tabs
          items={TYPE_TABS}
          value={filter}
          onChange={setFilter}
          ariaLabel="Filter merch by category"
        />

        {loading ? (
          <LoadingState label="Loading items..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadItems()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag size={20} />}
            title="No items available yet"
            description="Check back soon or pick another category."
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {items.map((item) => (
              <PosterTile
                key={item.id}
                title={item.title}
                imageUrl={item.image_url}
                subtitle={item.description}
                badge={item.type}
                href={item.link}
                external
                aspectClass="aspect-square"
                footer={
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose">
                    <span>View item</span>
                    <ExternalLink size={14} />
                  </span>
                }
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
