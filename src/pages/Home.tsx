import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, Users, CalendarDays, BookOpen, Newspaper, ShoppingBag, Star, Sparkles } from 'lucide-react';
import Layout from '../components/Layout';

export default function Home() {
  const navigate = useNavigate();

  const heroBackgrounds = [
   'https://i.pinimg.com/1200x/e7/e4/c8/e7e4c858e93b545565131d027f2aa820.jpg',
    'https://i.pinimg.com/1200x/71/2f/2b/712f2b55f376b49c05d005b814df76d7.jpg',
    'https://i.pinimg.com/736x/14/c7/aa/14c7aa391cee327a1d8f9235c0104d25.jpg',
    'https://i.pinimg.com/736x/47/5c/1f/475c1fdb700f3abcaefd806e7851043b.jpg',
    'https://i.pinimg.com/1200x/49/48/2a/49482a00bc0f54d770dea4fd8947e19a.jpg',
    'https://i.pinimg.com/736x/af/80/55/af8055e89be09969c08fd94b47213a22.jpg'
  ];

  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroBackgrounds.length);
    }, 6000);
    return () => clearInterval(id);
  }, [heroBackgrounds.length]);

  const features = [
    {
      icon: Film,
      title: 'BLDB',
      description: 'Comprehensive drama database with ratings, reviews, and streaming links',
      color: 'from-purple-500 to-pink-500',
      path: '/bldb',
    },
    {
      icon: Users,
      title: 'Community',
      description: 'Connect with fans, share posts, and engage in discussions',
      color: 'from-blue-500 to-teal-500',
      path: '/community',
    },
    {
      icon: CalendarDays,
      title: 'BL Calendar',
      description: 'Weekly schedule of ongoing & upcoming BL series',
      color: 'from-pink-500 to-red-500',
      path: '/calendar',
    },
    {
      icon: BookOpen,
      title: 'Fanfiction',
      description: 'Read and write stories inspired by your favorite BL series',
      color: 'from-teal-500 to-green-500',
      path: '/fanfiction',
    },
    {
      icon: Newspaper,
      title: 'BL News',
      description: 'Stay updated with the latest announcements and actor updates',
      color: 'from-orange-500 to-yellow-500',
      path: '/news',
    },
    {
      icon: ShoppingBag,
      title: 'Merch',
      description: 'Discover official and fan-made merchandise',
      color: 'from-indigo-500 to-purple-500',
      path: '/merch',
    },
  ];

  return (
    <Layout>
      <div className="space-y-16">
        <section
          className="relative overflow-hidden rounded-3xl p-12 text-white shadow-2xl"
          style={{
            backgroundImage: `linear-gradient(135deg, rgba(124, 58, 237, 0.55), rgba(236, 72, 153, 0.45), rgba(59, 130, 246, 0.4)), url(${heroBackgrounds[heroIndex]})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            transition: 'background-image 1s ease-in-out',
          }}
        >
          <div className="relative z-10 max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
              <Sparkles size={20} />
              <span className="text-sm font-semibold">Your BL Hub</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold leading-tight">
              Welcome to BLVerse
            </h1>
            <p className="text-xl text-white/90 leading-relaxed">
              Your one-stop destination for all things Boys' Love. Discover dramas, connect with fans, read fanfiction, and explore the vibrant world of BL content.
            </p>
            <div className="flex flex-wrap gap-4">
              <button
                onClick={() => navigate('/community')}
                className="px-8 py-3 bg-white text-purple-600 rounded-full font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
              >
                Join Community
              </button>
              <button
                onClick={() => navigate('/bldb')}
                className="px-8 py-3 bg-white/20 backdrop-blur-sm text-white border-2 border-white rounded-full font-semibold hover:bg-white hover:text-purple-600 transition-all duration-300"
              >
                Explore Dramas
              </button>
            </div>
          </div>
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-pink-300/20 rounded-full blur-3xl" />
        </section>

        <section className="space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-4xl font-bold text-gray-800">What is BLVerse?</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Explore our comprehensive features designed for BL fans around the world
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <button
                key={index}
                onClick={() => navigate(feature.path)}
                className="group relative bg-white rounded-2xl p-6 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 text-left overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br opacity-10 group-hover:opacity-20 transition-opacity blur-2xl"
                  style={{ backgroundImage: `linear-gradient(to bottom right, var(--tw-gradient-stops))` }}
                />
                <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${feature.color} text-white mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon size={24} />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {feature.description}
                </p>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-gradient-to-r from-pink-100 via-purple-100 to-blue-100 p-12 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 mb-4">
              <div className="w-8 h-1 rounded-full bg-pink-500" />
              <div className="w-8 h-1 rounded-full bg-purple-500" />
              <div className="w-8 h-1 rounded-full bg-blue-500" />
              <div className="w-8 h-1 rounded-full bg-green-500" />
              <div className="w-8 h-1 rounded-full bg-yellow-500" />
              <div className="w-8 h-1 rounded-full bg-red-500" />
            </div>
            <h2 className="text-4xl font-bold text-gray-800">Rainbow Zone</h2>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto">
              BLVerse celebrates diversity and inclusion. We're proud to support all forms of love and identity, including GL, lesbian, and all LGBTQ+ content.
            </p>
          </div>
          <div className="flex justify-center">
            <button
              onClick={() => navigate('/community')}
              className="px-8 py-3 bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 text-white rounded-full font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
            >
              Explore All Content
            </button>
          </div>
        </section>

        <section className="space-y-8">
          <div className="text-center">
            <h2 className="text-4xl font-bold text-gray-800">Curated for You</h2>
            <p className="text-lg text-gray-600 mt-2">Handpicked recommendations from our editors</p>
          </div>

          <button
            onClick={() => navigate('/editors-picks')}
            className="group relative w-full bg-gradient-to-r from-amber-400 via-orange-400 to-pink-400 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 overflow-hidden"
          >
            <div className="absolute inset-0 bg-white/20 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10 flex items-center justify-between">
              <div className="text-left text-white space-y-2">
                <div className="flex items-center gap-2">
                  <Star size={28} fill="currentColor" />
                  <h3 className="text-3xl font-bold">Editors' Picks</h3>
                </div>
                <p className="text-white/90 text-lg">
                  Curated lists: BL for beginners, top 2025 releases, and more
                </p>
              </div>
              <div className="text-white text-6xl font-bold">→</div>
            </div>
          </button>
        </section>
      </div>
    </Layout>
  );
}
