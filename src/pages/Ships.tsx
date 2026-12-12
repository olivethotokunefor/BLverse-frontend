import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Heart, Plus, Search, Trophy, Sparkles, X, Film } from 'lucide-react';
import Layout from '../components/Layout';
import { createShip, fetchShips, voteShip, type Ship } from '../api/ships';
import { resolveMediaUrl } from '../utils/media';

export default function Ships() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [ships, setShips] = useState<Ship[]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Nominate Modal
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDrama, setNewDrama] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newImage, setNewImage] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const loadShips = async (q: string) => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchShips({ limit: 50, q: q.trim() || undefined });
      setShips(list);
    } catch (err: any) {
      setError(err?.message || 'Failed to load ships leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadShips(query);
    }, 200);
    return () => window.clearTimeout(t);
  }, [query]);

  const handleSearchChange = (val: string) => {
    setQuery(val);
    if (val.trim()) setSearchParams({ q: val.trim() }, { replace: true });
    else setSearchParams({}, { replace: true });
  };

  const handleVote = async (ship: Ship) => {
    if (votingId) return;
    const prevVoted = !!ship.votedByMe;
    const prevCount = ship.votesCount;

    setShips((list) =>
      list.map((s) =>
        s._id === ship._id
          ? {
              ...s,
              votedByMe: !prevVoted,
              votesCount: Math.max(0, prevCount + (prevVoted ? -1 : 1)),
            }
          : s
      )
    );

    try {
      setVotingId(ship._id);
      const updated = await voteShip(ship._id);
      setShips((list) =>
        list
          .map((s) => (s._id === updated._id ? updated : s))
          .sort((a, b) => b.votesCount - a.votesCount)
      );
    } catch {
      setShips((list) =>
        list.map((s) =>
          s._id === ship._id ? { ...s, votedByMe: prevVoted, votesCount: prevCount } : s
        )
      );
    } finally {
      setVotingId(null);
    }
  };

  const handleNominate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      setCreating(true);
      setCreateError(null);
      const created = await createShip({
        name: newName.trim(),
        drama: newDrama.trim(),
        description: newDesc.trim(),
        imageUrl: newImage.trim(),
      });
      setShips((prev) => [created, ...prev].sort((a, b) => b.votesCount - a.votesCount));
      setNewName('');
      setNewDrama('');
      setNewDesc('');
      setNewImage('');
      setShowCreate(false);
    } catch (err: any) {
      setCreateError(err?.message || 'Could not nominate ship.');
    } finally {
      setCreating(false);
    }
  };

  const medalForRank = (index: number) => {
    if (index === 0) return { label: '🥇 #1', cls: 'bg-amber-400 text-amber-950' };
    if (index === 1) return { label: '🥈 #2', cls: 'bg-slate-200 text-slate-800' };
    if (index === 2) return { label: '🥉 #3', cls: 'bg-orange-200 text-orange-900' };
    return { label: `#${index + 1}`, cls: 'bg-purple-50 text-purple-700' };
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-8 pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-100 text-pink-700 text-xs font-bold mb-2">
              <Trophy size={13} /> Fandom Rankings
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
              BL Ships & Couple Leaderboard
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Vote for your favorite pairings (1 vote per ship) or nominate a new couple!
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-500 text-white text-sm font-bold shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition self-start md:self-auto"
          >
            <Plus size={16} /> Nominate a Ship
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative max-w-xl">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search ships, pairings, or dramas (e.g. KinnPorsche, PatPran)..."
            className="w-full pl-11 pr-10 py-3 rounded-2xl bg-white border border-purple-100 shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-700"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-pink-500" />
            <p className="text-sm text-gray-500">Loading ships...</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center text-rose-700 text-sm">
            {error}
          </div>
        ) : ships.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-purple-50 shadow-sm space-y-3">
            <Heart size={40} className="mx-auto text-pink-400" />
            <p className="text-gray-800 font-bold text-lg">
              {query ? `No ships matching "${query}"` : 'No ships nominated yet'}
            </p>
            <p className="text-xs text-gray-500">Be the first to nominate your favorite BL couple!</p>
            <button
              type="button"
              onClick={() => {
                setNewName(query);
                setShowCreate(true);
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-pink-600 text-white text-xs font-bold shadow hover:bg-pink-700"
            >
              <Sparkles size={14} /> Nominate {query || 'a Ship'}
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {ships.map((ship, idx) => {
              const rank = medalForRank(idx);
              const voted = !!ship.votedByMe;
              return (
                <div
                  key={ship._id}
                  className="bg-white rounded-3xl border border-purple-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col"
                >
                  <div className="h-44 bg-gradient-to-br from-pink-100 via-purple-100 to-indigo-100 relative overflow-hidden">
                    {ship.imageUrl ? (
                      <img
                        src={resolveMediaUrl(ship.imageUrl)}
                        alt={ship.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Heart size={48} className="text-pink-400/50" fill="currentColor" />
                      </div>
                    )}
                    <span
                      className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-extrabold shadow ${rank.cls}`}
                    >
                      {rank.label}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <h3 className="text-lg font-extrabold text-gray-900">{ship.name}</h3>
                      {ship.drama && (
                        <div className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full">
                          <Film size={11} /> {ship.drama}
                        </div>
                      )}
                      {ship.description && (
                        <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed pt-1">
                          {ship.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                      <div className="text-sm font-bold text-gray-800">
                        {ship.votesCount.toLocaleString()}{' '}
                        <span className="text-xs font-normal text-gray-500">
                          {ship.votesCount === 1 ? 'vote' : 'votes'}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={votingId === ship._id}
                        onClick={() => void handleVote(ship)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                          voted
                            ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md'
                            : 'bg-pink-50 text-pink-700 hover:bg-pink-100 border border-pink-200'
                        }`}
                      >
                        <Heart size={14} fill={voted ? 'currentColor' : 'none'} />
                        {voted ? 'Voted' : 'Vote'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Nominate Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Nominate a BL Ship</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1 rounded-full text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {createError}
              </div>
            )}

            <form onSubmit={handleNominate} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Couple / Ship Name *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. PatPran, KinnPorsche, Sangwoo × Jaeyoung"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Series / Drama
                </label>
                <input
                  type="text"
                  value={newDrama}
                  onChange={(e) => setNewDrama(e.target.value)}
                  placeholder="e.g. Bad Buddy, Semantic Error"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Why do you ship them?
                </label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Best rooftop kiss, unmatched chemistry..."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={newImage}
                  onChange={(e) => setNewImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newName.trim()}
                  className="px-6 py-2 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs font-bold shadow hover:shadow-md disabled:opacity-60"
                >
                  {creating ? 'Submitting...' : 'Submit Ship'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
