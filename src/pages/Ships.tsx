import React, { useEffect, useId, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calendar,
  Edit3,
  Film,
  Heart,
  Plus,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import Layout from '../components/Layout';
import {
  createShip,
  fetchSeasonalBracket,
  fetchShipHallOfFame,
  fetchShips,
  updateShipManifest,
  voteBracketMatchup,
  voteShip,
  type HallOfFameWinner,
  type SeasonalBracket,
  type Ship,
} from '../api/ships';
import { useAuth } from '../contexts/AuthContext';
import { resolveMediaUrl } from '../utils/media';
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Tabs,
  Textarea,
} from '../components/ui';

type ShipTab = 'leaderboard' | 'bracket' | 'halloffame';

export default function Ships() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const initialQuery = searchParams.get('q') || '';

  const [tab, setTab] = useState<ShipTab>('leaderboard');
  const [sortBy, setSortBy] = useState<'weekly' | 'alltime'>('weekly');
  const [ships, setShips] = useState<Ship[]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Hall of Fame
  const [hofLoading, setHofLoading] = useState(false);
  const [hofData, setHofData] = useState<{
    currentWeekKey: string;
    nextResetAt: string;
    winners: HallOfFameWinner[];
  } | null>(null);

  // Bracket
  const [bracketLoading, setBracketLoading] = useState(false);
  const [bracket, setBracket] = useState<SeasonalBracket | null>(null);
  const [bracketError, setBracketError] = useState<string | null>(null);
  const [bracketVoting, setBracketVoting] = useState<string | null>(null);

  // Nominate Modal
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDrama, setNewDrama] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newManifest, setNewManifest] = useState('');
  const [newTropes, setNewTropes] = useState('');
  const [newImage, setNewImage] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Ship Manifest Modal
  const [activeShip, setActiveShip] = useState<Ship | null>(null);
  const [editingManifest, setEditingManifest] = useState(false);
  const [manifestText, setManifestText] = useState('');
  const [tropesText, setTropesText] = useState('');
  const [savingManifest, setSavingManifest] = useState(false);
  const [manifestError, setManifestError] = useState<string | null>(null);

  const modalTitleId = useId();
  const searchInputId = useId();

  const loadShips = async (q: string, sort: 'weekly' | 'alltime') => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchShips({ limit: 50, q: q.trim() || undefined, sort });
      setShips(list);
    } catch (err: any) {
      setError(err?.message || 'Failed to load ships.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadShips(query, sortBy);
    }, 180);
    return () => window.clearTimeout(t);
  }, [query, sortBy]);

  useEffect(() => {
    void (async () => {
      try {
        setHofLoading(true);
        const hof = await fetchShipHallOfFame();
        setHofData(hof);
      } catch {}
      finally {
        setHofLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (tab !== 'bracket') return;
    void (async () => {
      try {
        setBracketLoading(true);
        setBracketError(null);
        const res = await fetchSeasonalBracket();
        setBracket(res);
      } catch (err: any) {
        setBracketError(err?.message || 'Failed to load seasonal bracket.');
      } finally {
        setBracketLoading(false);
      }
    })();
  }, [tab]);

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
          .sort((a, b) =>
            sortBy === 'alltime'
              ? (b.allTimeVotesCount || 0) - (a.allTimeVotesCount || 0)
              : b.votesCount - a.votesCount
          )
      );
      if (activeShip?._id === updated._id) {
        setActiveShip(updated);
      }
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
      const tropesArr = newTropes
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const created = await createShip({
        name: newName.trim(),
        drama: newDrama.trim(),
        description: newDesc.trim(),
        manifest: newManifest.trim(),
        tropes: tropesArr,
        imageUrl: newImage.trim(),
      });
      setShips((prev) => [created, ...prev].sort((a, b) => b.votesCount - a.votesCount));
      setNewName('');
      setNewDrama('');
      setNewDesc('');
      setNewManifest('');
      setNewTropes('');
      setNewImage('');
      setShowCreate(false);
    } catch (err: any) {
      setCreateError(err?.message || 'Could not nominate ship.');
    } finally {
      setCreating(false);
    }
  };

  const openManifest = (ship: Ship) => {
    setActiveShip(ship);
    setEditingManifest(false);
    setManifestText(ship.manifest || ship.description || '');
    setTropesText((ship.tropes || []).join(', '));
    setManifestError(null);
  };

  const handleSaveManifest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShip || savingManifest) return;
    try {
      setSavingManifest(true);
      setManifestError(null);
      const updated = await updateShipManifest(activeShip._id, {
        manifest: manifestText.trim(),
        tropes: tropesText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setActiveShip(updated);
      setShips((prev) => prev.map((s) => (s._id === updated._id ? updated : s)));
      setEditingManifest(false);
    } catch (err: any) {
      setManifestError(err?.message || 'Could not update ship manifest.');
    } finally {
      setSavingManifest(false);
    }
  };

  const handleVoteBracket = async (matchId: string, choice: 'A' | 'B') => {
    if (bracketVoting) return;
    try {
      setBracketVoting(matchId);
      const updated = await voteBracketMatchup(matchId, choice);
      setBracket(updated);
    } catch (err: any) {
      setBracketError(err?.message || 'Could not record bracket vote.');
    } finally {
      setBracketVoting(null);
    }
  };

  const roundLabel = (round: number) => {
    if (round === 1) return 'Round 1 · Quarterfinals';
    if (round === 2) return 'Round 2 · Semifinals';
    return 'Round 3 · Finals';
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="Ships & Leaderboard"
          subtitle="Weekly fan voting, couple manifests, and seasonal knockout brackets."
          actions={
            <Button variant="primary" size="sm" onClick={() => setShowCreate(true)}>
              <Plus size={16} /> Nominate ship
            </Button>
          }
        />

        {/* Weekly Cycle Banner + Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            items={[
              { value: 'leaderboard', label: 'Leaderboard' },
              { value: 'bracket', label: 'Couple Bracket' },
              { value: 'halloffame', label: 'Hall of Fame' },
            ]}
            value={tab}
            onChange={(id) => setTab(id as ShipTab)}
          />

          {hofData && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 bg-gray-100 px-3 py-1.5 rounded-lg">
              <Calendar size={14} className="text-rose" />
              Week {hofData.currentWeekKey} · Resets Mondays
            </span>
          )}
        </div>

        {/* TAB 1: LEADERBOARD */}
        {tab === 'leaderboard' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Search Bar */}
              <div className="relative flex-1 min-w-[240px] max-w-xl">
                <label htmlFor={searchInputId} className="sr-only">
                  Search ships or dramas
                </label>
                <Search
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  size={18}
                />
                <input
                  id={searchInputId}
                  type="text"
                  value={query}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search pairings, dramas, or tropes..."
                  className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-lg bg-white border border-gray-300 text-base text-gray-900 placeholder:text-gray-400 focus:border-rose"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-0 top-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-gray-500 hover:text-gray-900"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 border border-gray-200 rounded-lg p-1 bg-white">
                <button
                  type="button"
                  onClick={() => setSortBy('weekly')}
                  className={`min-h-[36px] px-3 rounded-md text-xs font-semibold ${
                    sortBy === 'weekly' ? 'bg-rose text-white' : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  This Week
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('alltime')}
                  className={`min-h-[36px] px-3 rounded-md text-xs font-semibold ${
                    sortBy === 'alltime' ? 'bg-rose text-white' : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  All-Time
                </button>
              </div>
            </div>

            {loading ? (
              <LoadingState label="Loading ships..." />
            ) : error ? (
              <ErrorState message={error} onRetry={() => void loadShips(query, sortBy)} />
            ) : ships.length === 0 ? (
              <EmptyState
                icon={<Heart size={20} />}
                title={query ? `No ships matching "${query}"` : 'No ships nominated yet'}
                description="Nominate a couple to start voting."
                actionLabel={`Nominate ${query || 'a ship'}`}
                onAction={() => {
                  setNewName(query);
                  setShowCreate(true);
                }}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {ships.map((ship, idx) => {
                  const voted = !!ship.votedByMe;
                  const displayedCount =
                    sortBy === 'alltime'
                      ? ship.allTimeVotesCount ?? ship.votesCount
                      : ship.votesCount;

                  return (
                    <div
                      key={ship._id}
                      className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => openManifest(ship)}
                        className="aspect-[16/10] bg-gray-100 border-b border-gray-200 relative overflow-hidden text-left group"
                      >
                        {ship.imageUrl ? (
                          <img
                            src={resolveMediaUrl(ship.imageUrl)}
                            alt={ship.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Heart size={36} className="text-gray-300" />
                          </div>
                        )}
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-white/95 border border-gray-200 text-xs font-bold text-gray-900 tabular-nums">
                          #{idx + 1}
                        </span>
                        {(ship.weeklyWins || 0) > 0 && (
                          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-rose text-white text-xs font-semibold inline-flex items-center gap-1">
                            <Trophy size={11} />
                            {ship.weeklyWins}x
                          </span>
                        )}
                      </button>

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={() => openManifest(ship)}
                            className="text-left text-lg font-semibold text-gray-900 hover:text-rose"
                          >
                            {ship.name}
                          </button>
                          {ship.drama && (
                            <p className="text-xs font-medium text-rose">{ship.drama}</p>
                          )}
                          {(ship.manifest || ship.description) && (
                            <p className="text-sm text-gray-600 line-clamp-2 pt-1">
                              {ship.manifest || ship.description}
                            </p>
                          )}
                          {ship.tropes && ship.tropes.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1.5">
                              {ship.tropes.slice(0, 3).map((t) => (
                                <span
                                  key={t}
                                  className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-xs"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-gray-200 gap-2">
                          <div>
                            <span className="text-sm font-semibold text-gray-900 tabular-nums">
                              {displayedCount.toLocaleString()}{' '}
                              <span className="font-normal text-gray-500">
                                {sortBy === 'alltime' ? 'total' : 'this week'}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => openManifest(ship)}
                              className="block text-xs text-gray-500 hover:text-rose underline mt-0.5"
                            >
                              Manifest &amp; links
                            </button>
                          </div>

                          <Button
                            variant={voted ? 'primary' : 'outline'}
                            size="sm"
                            disabled={votingId === ship._id}
                            onClick={() => void handleVote(ship)}
                          >
                            <Heart size={15} fill={voted ? 'currentColor' : 'none'} />
                            {voted ? 'Voted' : 'Vote'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SEASONAL COUPLE BRACKET */}
        {tab === 'bracket' && (
          <div className="space-y-6">
            {bracketLoading ? (
              <LoadingState label="Loading seasonal bracket..." />
            ) : bracketError || !bracket ? (
              <ErrorState
                message={bracketError || 'Could not load bracket.'}
                onRetry={() => setTab('bracket')}
              />
            ) : (
              <div className="space-y-6">
                <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">{bracket.title}</h2>
                    <p className="text-sm text-gray-600 mt-0.5">
                      {bracket.status === 'completed'
                        ? `Champion crowned: ${bracket.championName}`
                        : `${roundLabel(bracket.currentRound)} — vote head-to-head in each active matchup.`}
                    </p>
                  </div>
                  {bracket.status === 'completed' && bracket.championName && (
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-tint text-rose font-semibold text-sm">
                      <Trophy size={16} />
                      {bracket.championName}
                    </div>
                  )}
                </div>

                {[1, 2, 3].map((roundNum) => {
                  const matches = bracket.matchups.filter((m) => m.round === roundNum);
                  if (matches.length === 0) return null;
                  const isRoundOpen = bracket.status === 'active' && bracket.currentRound === roundNum;

                  return (
                    <section key={roundNum} className="space-y-3">
                      <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                        <h3 className="text-base font-semibold text-gray-900">
                          {roundLabel(roundNum)}
                        </h3>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded ${
                            isRoundOpen
                              ? 'bg-rose-tint text-rose'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {isRoundOpen ? 'Open for Voting' : 'Completed'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {matches.map((m) => {
                          const totalVotes = m.shipA.votesCount + m.shipB.votesCount;
                          const pctA = totalVotes ? Math.round((m.shipA.votesCount / totalVotes) * 100) : 50;
                          const pctB = totalVotes ? 100 - pctA : 50;

                          return (
                            <div
                              key={m.matchId}
                              className="bg-white border border-gray-200 rounded-xl p-4 space-y-3"
                            >
                              {(['A', 'B'] as const).map((side) => {
                                const entrant = side === 'A' ? m.shipA : m.shipB;
                                const pct = side === 'A' ? pctA : pctB;
                                const picked = m.myChoice === side;
                                const won = Boolean(m.winnerName && m.winnerName === entrant.name);

                                return (
                                  <button
                                    key={side}
                                    type="button"
                                    disabled={!isRoundOpen || bracketVoting === m.matchId}
                                    onClick={() => void handleVoteBracket(m.matchId, side)}
                                    className={`w-full min-h-[52px] p-3 rounded-lg border text-left transition-colors relative overflow-hidden ${
                                      picked
                                        ? 'border-rose bg-rose-tint/40'
                                        : won
                                        ? 'border-gray-900 bg-gray-50'
                                        : 'border-gray-200 bg-white hover:bg-gray-50'
                                    } ${!isRoundOpen ? 'cursor-default' : ''}`}
                                  >
                                    <div className="flex items-center justify-between gap-2 relative z-10">
                                      <div className="min-w-0">
                                        <div className="font-semibold text-sm text-gray-900 truncate flex items-center gap-1.5">
                                          {won && <Trophy size={13} className="text-rose shrink-0" />}
                                          {entrant.name}
                                        </div>
                                        {entrant.drama && (
                                          <div className="text-xs text-gray-500 truncate">
                                            {entrant.drama}
                                          </div>
                                        )}
                                      </div>
                                      <div className="text-right shrink-0 tabular-nums">
                                        <span className="text-sm font-bold text-gray-900">
                                          {entrant.votesCount}
                                        </span>
                                        <span className="block text-xs text-gray-500">
                                          {totalVotes > 0 ? `${pct}%` : '0%'}
                                        </span>
                                      </div>
                                    </div>
                                    {totalVotes > 0 && (
                                      <div className="mt-2 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                                        <div
                                          className={`h-full rounded-full ${
                                            picked ? 'bg-rose' : 'bg-gray-400'
                                          }`}
                                          style={{ width: `${pct}%` }}
                                        />
                                      </div>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: HALL OF FAME */}
        {tab === 'halloffame' && (
          <div className="space-y-4">
            {hofLoading ? (
              <LoadingState label="Loading weekly winners..." />
            ) : !hofData || hofData.winners.length === 0 ? (
              <EmptyState
                icon={<Award size={20} />}
                title="No archived weekly champions yet"
                description={`Current votes for Week ${hofData?.currentWeekKey || ''} roll over every Monday UTC, crowning that week's #1 couple here.`}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {hofData.winners.map((w) => (
                  <div
                    key={w._id}
                    className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-4"
                  >
                    <div className="w-14 h-14 rounded-lg bg-rose-tint text-rose flex items-center justify-center shrink-0 overflow-hidden">
                      {w.winnerImageUrl ? (
                        <img
                          src={resolveMediaUrl(w.winnerImageUrl)}
                          alt={w.winnerName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Trophy size={22} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-rose uppercase">
                        {w.weekKey} Champion
                      </span>
                      <h3 className="text-base font-bold text-gray-900 truncate">
                        {w.winnerName}
                      </h3>
                      <p className="text-xs text-gray-600 truncate">
                        {w.winnerDrama ? `${w.winnerDrama} · ` : ''}
                        {w.winningVotes.toLocaleString()} votes
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Nominate Modal */}
      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={modalTitleId}
          className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="bg-white border border-gray-200 rounded-t-2xl sm:rounded-xl max-w-md w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h2 id={modalTitleId} className="text-lg font-semibold text-gray-900">
                Nominate a Ship
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {createError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-tint border border-rose/30 text-rose text-sm font-medium"
              >
                {createError}
              </div>
            )}

            <form onSubmit={handleNominate} className="space-y-4">
              <Input
                label="Couple or ship name"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. PatPran, Sangwoo x Jaeyoung"
              />

              <Input
                label="Series / Drama"
                value={newDrama}
                onChange={(e) => setNewDrama(e.target.value)}
                placeholder="e.g. Bad Buddy, Semantic Error"
              />

              <Input
                label="Short tagline"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="e.g. Rooftop rivals turned soft soulmates"
              />

              <Textarea
                label="Ship Manifest (optional)"
                rows={3}
                value={newManifest}
                onChange={(e) => setNewManifest(e.target.value)}
                placeholder="Share their story, iconic moments, and why you ship them..."
              />

              <Input
                label="Tropes (comma separated)"
                value={newTropes}
                onChange={(e) => setNewTropes(e.target.value)}
                placeholder="e.g. Enemies to Lovers, Rooftop Kiss, Mutual Pining"
              />

              <Input
                label="Image URL (optional)"
                type="url"
                value={newImage}
                onChange={(e) => setNewImage(e.target.value)}
                placeholder="https://..."
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={creating || !newName.trim()}
                >
                  {creating ? 'Submitting...' : 'Submit ship'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ship Manifest Detail Modal */}
      {activeShip && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeShip.name} manifest`}
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setActiveShip(null)}
        >
          <div
            className="bg-white border border-gray-200 rounded-t-2xl sm:rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-gray-200 pb-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{activeShip.name}</h2>
                {activeShip.drama && (
                  <p className="text-sm font-medium text-rose">{activeShip.drama}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveShip(null)}
                aria-label="Close manifest"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {activeShip.imageUrl && (
              <div className="aspect-[16/9] rounded-lg overflow-hidden border border-gray-200 bg-gray-100">
                <img
                  src={resolveMediaUrl(activeShip.imageUrl)}
                  alt={activeShip.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-lg p-3">
              <span>
                <strong className="text-gray-900">{activeShip.votesCount.toLocaleString()}</strong>{' '}
                votes this week
              </span>
              <span>
                <strong className="text-gray-900">
                  {(activeShip.allTimeVotesCount ?? activeShip.votesCount).toLocaleString()}
                </strong>{' '}
                all-time votes
              </span>
              {(activeShip.weeklyWins || 0) > 0 && (
                <span className="text-rose font-semibold">
                  {activeShip.weeklyWins}x Weekly Winner
                </span>
              )}
            </div>

            {editingManifest ? (
              <form onSubmit={handleSaveManifest} className="space-y-4">
                <Textarea
                  label="Ship Manifest"
                  rows={5}
                  value={manifestText}
                  onChange={(e) => setManifestText(e.target.value)}
                  placeholder="Write their story, dynamic, and best scenes..."
                />
                <Input
                  label="Tropes (comma separated)"
                  value={tropesText}
                  onChange={(e) => setTropesText(e.target.value)}
                  placeholder="Enemies to Lovers, Slow Burn"
                />
                {manifestError && <p className="text-sm text-red-600">{manifestError}</p>}
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditingManifest(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm" disabled={savingManifest}>
                    {savingManifest ? 'Saving...' : 'Save Manifest'}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
                    Manifest
                  </h3>
                  {(!activeShip.manifest?.trim() ||
                    (user?._id && activeShip.createdBy === user._id)) && (
                    <button
                      type="button"
                      onClick={() => setEditingManifest(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose hover:underline"
                    >
                      <Edit3 size={13} />
                      {activeShip.manifest?.trim() ? 'Edit manifest' : 'Add manifest'}
                    </button>
                  )}
                </div>

                <p className="text-base text-gray-800 whitespace-pre-line leading-relaxed">
                  {activeShip.manifest?.trim() ||
                    activeShip.description?.trim() ||
                    'No manifest written yet.'}
                </p>

                {activeShip.tropes && activeShip.tropes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeShip.tropes.map((t) => (
                      <span
                        key={t}
                        className="px-2.5 py-0.5 rounded-md bg-rose-tint text-rose text-xs font-medium"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-200">
              <div className="flex flex-wrap gap-2">
                {activeShip.drama && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setActiveShip(null);
                      navigate(`/bldb?q=${encodeURIComponent(activeShip.drama || '')}`);
                    }}
                  >
                    <Film size={14} /> Drama Info
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setActiveShip(null);
                    navigate(`/works?relationship=${encodeURIComponent(activeShip.name)}`);
                  }}
                >
                  <BookOpen size={14} /> Find Fanfics
                </Button>
              </div>

              <Button
                variant={activeShip.votedByMe ? 'primary' : 'outline'}
                size="sm"
                disabled={votingId === activeShip._id}
                onClick={() => void handleVote(activeShip)}
              >
                <Heart size={15} fill={activeShip.votedByMe ? 'currentColor' : 'none'} />
                {activeShip.votedByMe ? 'Voted' : 'Vote'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
