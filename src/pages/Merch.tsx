import { useState, useEffect } from 'react';
import { ShoppingBag, ExternalLink, BookOpen, ShoppingCart } from 'lucide-react';
import Layout from '../components/Layout';
import { fetchMerchItems } from '../api/merch';

type UIItem = {
  id: string;
  title: string;
  description: string;
  image_url: string | null;
  link: string;
  type: string;
  created_at: string;
};

export default function Merch() {
  const [items, setItems] = useState<UIItem[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchItems();
  }, [filter]);

  const fetchItems = async () => {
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
    } catch (error) {
      console.error('Error fetching merch:', error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const types = ['all', 'merchandise', 'books', 'manga', 'manhwa'];

  const getIcon = (type: string) => {
    switch (type) {
      case 'books':
      case 'manga':
      case 'manhwa':
        return BookOpen;
      case 'merchandise':
        return ShoppingCart;
      default:
        return ShoppingBag;
    }
  };

if (loading) {
  return (
    <Layout>
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
      </div>
    </Layout>
  );
}

return (
  <Layout>
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-indigo-600 to-purple-500 bg-clip-text text-transparent">
          Merch & Recommendations
        </h1>

        <p className="text-gray-600 text-lg">
          Discover official and fan-made BL merchandise and reading materials
        </p>

        <div className="flex flex-wrap gap-3 justify-center">
          {types.map((type) => (
            <button
              key={type}
              onClick={() => setFilter(type)}
              className={`px-6 py-2 rounded-full font-semibold transition-all duration-300 ${
                filter === type
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg'
                  : 'bg-white text-gray-700 hover:shadow-md'
              }`}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {items.map((item, index) => {
          const Icon = getIcon(item.type);

          return (
            <div
              key={item.id}
              className="group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-2"
              style={{
                animationDelay: `${index * 50}ms`,
                transform: `rotate(${Math.random() * 3 - 1.5}deg)`
              }}
            >
              <div className="relative h-56 bg-gradient-to-br from-indigo-200 to-purple-200 overflow-hidden">
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <Icon size={48} className="text-white/50" />
                  </div>
                )}

                <div className="absolute top-3 right-3">
                  <div className="px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-xs font-semibold text-indigo-600">
                    {item.type}
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-3">
                <h3 className="font-bold text-lg text-gray-800 line-clamp-2 group-hover:text-indigo-600 transition-colors">
                  {item.title}
                </h3>

                <p className="text-sm text-gray-600 line-clamp-3">
                  {item.description}
                </p>

                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-300"
                >
                  <ExternalLink size={16} />
                  <span>View Item</span>
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {items.length === 0 && (
        <div className="text-center py-12">
          <ShoppingBag size={48} className="mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500 text-lg">No items available yet</p>
        </div>
      )}
    </div>
  </Layout>
);
}
