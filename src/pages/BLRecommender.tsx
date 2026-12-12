import { useNavigate } from 'react-router-dom';
import { Bot, Sparkles, Film, Star, MessageCircle, Clock } from 'lucide-react';
import Layout from '../components/Layout';

export default function BLRecommender() {
  const navigate = useNavigate();

  return (
    <Layout>
      <div className="max-w-3xl mx-auto py-8 px-4 space-y-8">
        <div className="bg-white rounded-3xl shadow-xl border border-purple-100 overflow-hidden">
          {/* Gradient Header */}
          <div className="bg-gradient-to-r from-purple-600 via-pink-500 to-rose-500 p-8 md:p-10 text-white text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-xs font-bold uppercase tracking-wider">
              <Clock size={14} /> Coming Soon
            </div>

            <div className="w-16 h-16 mx-auto rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-lg">
              <Bot size={34} />
            </div>

            <h1 className="text-3xl md:text-4xl font-extrabold">
              BLVerse AI Recommender
            </h1>

            <p className="text-sm md:text-base text-white/90 max-w-lg mx-auto leading-relaxed">
              We’re building a smart BL &amp; danmei companion that recommends dramas tailored to your
              favorite countries, tropes, and watch mood. Launching soon!
            </p>
          </div>

          {/* Meanwhile CTA section */}
          <div className="p-6 md:p-8 space-y-6">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-600">
                <Sparkles size={13} /> In the meantime
              </div>
              <h2 className="text-lg font-bold text-gray-900">
                Discover your next obsession right now
              </h2>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => navigate('/bldb')}
                className="p-4 rounded-2xl border border-purple-100 bg-purple-50/50 hover:bg-purple-100/70 text-left space-y-2 transition group"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Film size={20} />
                </div>
                <div className="font-bold text-sm text-gray-900">Search BLDB</div>
                <p className="text-xs text-gray-600">
                  Browse dramas, trailers, cast, and streaming platforms.
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigate('/editors-picks')}
                className="p-4 rounded-2xl border border-amber-100 bg-amber-50/50 hover:bg-amber-100/70 text-left space-y-2 transition group"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star size={20} />
                </div>
                <div className="font-bold text-sm text-gray-900">Editors’ Picks</div>
                <p className="text-xs text-gray-600">
                  Handpicked starter lists and top-rated BL recommendations.
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigate('/community?category=rec')}
                className="p-4 rounded-2xl border border-pink-100 bg-pink-50/50 hover:bg-pink-100/70 text-left space-y-2 transition group"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 text-white flex items-center justify-center group-hover:scale-105 transition-transform">
                  <MessageCircle size={20} />
                </div>
                <div className="font-bold text-sm text-gray-900">Ask the Fandom</div>
                <p className="text-xs text-gray-600">
                  Check community recs or ask fellow fans what to watch next.
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
