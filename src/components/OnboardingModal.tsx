import { useEffect, useState } from 'react';
import { Sparkles, Check, ArrowRight, ArrowLeft, Globe, Heart, Users, UserPlus, UserCheck, X } from 'lucide-react';
import { completeOnboarding, fetchSuggestedUsers, toggleFollowUser, type UserProfile } from '../api/users';
import { resolveMediaUrl } from '../utils/media';

const BL_REGIONS = [
  { id: 'Thailand', label: 'Thai BL', emoji: '🇹🇭' },
  { id: 'South Korea', label: 'Korean BL', emoji: '🇰🇷' },
  { id: 'Japan', label: 'Japanese BL', emoji: '🇯🇵' },
  { id: 'Taiwan', label: 'Taiwanese BL', emoji: '🇹🇼' },
  { id: 'China', label: 'Danmei / Chinese', emoji: '🇨🇳' },
  { id: 'Philippines', label: 'Pinoy BL', emoji: '🇵🇭' },
  { id: 'International', label: 'Western / Global', emoji: '🌍' },
];

const BL_TROPES = [
  'Enemies to Lovers',
  'Friends to Lovers',
  'Slow Burn',
  'Office Romance',
  'University / Campus',
  'Mafia / Action',
  'Historical / Fantasy',
  'Fluff & Comedy',
  'Angst & Hurt/Comfort',
  'Fake Dating',
  'Second Chance',
  'Slice of Life',
];

type Props = {
  username: string;
  onCompleted: () => Promise<void>;
};

export default function OnboardingModal({ username, onCompleted }: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedCountries, setSelectedCountries] = useState<string[]>(['Thailand', 'South Korea']);
  const [selectedGenres, setSelectedGenres] = useState<string[]>(['Enemies to Lovers', 'Slow Burn']);
  const [suggested, setSuggested] = useState<UserProfile[]>([]);
  const [loadingSuggested, setLoadingSuggested] = useState(false);
  const [followedIds, setFollowedIds] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (step !== 3 || suggested.length > 0) return;
    setLoadingSuggested(true);
    void fetchSuggestedUsers(8)
      .then((list) => setSuggested(list))
      .catch(() => setSuggested([]))
      .finally(() => setLoadingSuggested(false));
  }, [step, suggested.length]);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    if (list.includes(item)) setList(list.filter((x) => x !== item));
    else setList([...list, item]);
  };

  const handleFollowToggle = async (targetId: string) => {
    const prev = !!followedIds[targetId];
    setFollowedIds((m) => ({ ...m, [targetId]: !prev }));
    try {
      const res = await toggleFollowUser(targetId);
      setFollowedIds((m) => ({ ...m, [targetId]: res.following }));
    } catch {
      setFollowedIds((m) => ({ ...m, [targetId]: prev }));
    }
  };

  const handleFinish = async (skipped = false) => {
    try {
      setSaving(true);
      await completeOnboarding(
        skipped
          ? { skipped: true }
          : {
              favoriteCountries: selectedCountries,
              favoriteGenres: selectedGenres,
            }
      );
      await onCompleted();
    } catch {
      await onCompleted();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden border border-purple-100">
        {/* Top gradient banner */}
        <div className="bg-gradient-to-r from-purple-600 via-pink-500 to-amber-500 p-6 text-white relative">
          <button
            type="button"
            onClick={() => void handleFinish(true)}
            disabled={saving}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition"
            title="Skip setup"
          >
            <X size={16} />
          </button>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold mb-2">
            <Sparkles size={13} /> Welcome @{username}
          </div>
          <h2 className="text-2xl font-extrabold">Customize Your BLVerse</h2>
          <p className="text-xs text-white/90 mt-1">
            Step {step} of 3 — help us tailor your feed and recommendations
          </p>

          {/* Progress bar */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`h-1.5 rounded-full transition-all ${
                  n <= step ? 'bg-white' : 'bg-white/30'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step Body */}
        <div className="p-6 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-gray-900 font-bold">
                <Globe size={18} className="text-purple-600" />
                <span>Which BL regions do you watch most?</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {BL_REGIONS.map((r) => {
                  const active = selectedCountries.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => toggleItem(selectedCountries, setSelectedCountries, r.id)}
                      className={`flex items-center gap-2 p-3 rounded-2xl border text-left text-xs font-semibold transition-all ${
                        active
                          ? 'bg-purple-50 border-purple-500 text-purple-900 ring-2 ring-purple-400/30 shadow-xs'
                          : 'bg-white border-gray-200 text-gray-700 hover:border-purple-200'
                      }`}
                    >
                      <span className="text-lg">{r.emoji}</span>
                      <span className="flex-1 truncate">{r.label}</span>
                      {active && <Check size={14} className="text-purple-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-gray-900 font-bold">
                <Heart size={18} className="text-pink-500" />
                <span>Pick your favorite tropes & genres</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {BL_TROPES.map((trope) => {
                  const active = selectedGenres.includes(trope);
                  return (
                    <button
                      key={trope}
                      type="button"
                      onClick={() => toggleItem(selectedGenres, setSelectedGenres, trope)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all ${
                        active
                          ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white border-transparent shadow-sm'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-purple-300'
                      }`}
                    >
                      {active && <Check size={12} />}
                      <span>{trope}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-gray-900 font-bold">
                <Users size={18} className="text-purple-600" />
                <span>Follow fellow fans to fill your Following feed</span>
              </div>

              {loadingSuggested ? (
                <div className="py-8 text-center text-sm text-gray-500">Finding BLVerse fans...</div>
              ) : suggested.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-500">
                  You're all caught up! You can find more fans anytime in User Search.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {suggested.map((u) => {
                    const isFollowing = !!followedIds[u._id];
                    const name = u.profile?.fullName || u.username;
                    return (
                      <div
                        key={u._id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-gray-100 bg-gray-50/70"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {u.profile?.avatar ? (
                            <img
                              src={resolveMediaUrl(u.profile.avatar)}
                              alt={name}
                              className="w-10 h-10 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center font-bold text-sm shrink-0">
                              {name[0]?.toUpperCase() || 'U'}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-gray-900 truncate">{name}</div>
                            <div className="text-xs text-gray-500 truncate">
                              @{u.username} • {u.followersCount || 0} followers
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleFollowToggle(u._id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition shrink-0 ${
                            isFollowing
                              ? 'bg-purple-100 text-purple-800 border border-purple-300'
                              : 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-xs hover:shadow-md'
                          }`}
                        >
                          {isFollowing ? (
                            <>
                              <UserCheck size={13} /> Following
                            </>
                          ) : (
                            <>
                              <UserPlus size={13} /> Follow
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                <ArrowLeft size={14} /> Back
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleFinish(true)}
                disabled={saving}
                className="text-xs font-semibold text-gray-500 hover:text-gray-800 px-2 py-1"
              >
                Skip for now
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-gradient-to-r from-purple-600 to-pink-500 text-white text-xs font-bold shadow-md hover:shadow-lg transition"
              >
                Next <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinish(false)}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-gradient-to-r from-purple-600 via-pink-500 to-amber-500 text-white text-xs font-bold shadow-md hover:shadow-lg transition disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Enter BLVerse'} <Sparkles size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

