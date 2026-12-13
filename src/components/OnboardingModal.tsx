import { useEffect, useState } from 'react';
import { ArrowLeft, Check, UserCheck, UserPlus, X } from 'lucide-react';
import { completeOnboarding, fetchSuggestedUsers, toggleFollowUser, type UserProfile } from '../api/users';
import { resolveMediaUrl } from '../utils/media';
import { Button } from './ui';

const BL_REGIONS = [
  { id: 'Thailand', label: 'Thai BL' },
  { id: 'South Korea', label: 'Korean BL' },
  { id: 'Japan', label: 'Japanese BL' },
  { id: 'Taiwan', label: 'Taiwanese BL' },
  { id: 'China', label: 'Danmei / Chinese' },
  { id: 'Philippines', label: 'Pinoy BL' },
  { id: 'International', label: 'Western / Global' },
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
  const [suggestedError, setSuggestedError] = useState<string | null>(null);
  const [followedIds, setFollowedIds] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const loadSuggested = () => {
    setLoadingSuggested(true);
    setSuggestedError(null);
    void fetchSuggestedUsers(8)
      .then((list) => setSuggested(list))
      .catch(() => {
        setSuggested([]);
        setSuggestedError('Could not load fan suggestions right now.');
      })
      .finally(() => setLoadingSuggested(false));
  };

  useEffect(() => {
    if (step !== 3 || suggested.length > 0) return;
    loadSuggested();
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-gray-200 rounded-xl max-w-lg w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-rose">
              Step {step} of 3 · @{username}
            </p>
            <h2 id="onboarding-title" className="text-lg font-bold text-gray-900">
              {step === 1 && 'Which BL regions do you watch most?'}
              {step === 2 && 'Which tropes and genres do you like?'}
              {step === 3 && 'Follow fans to fill your feed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => void handleFinish(true)}
            disabled={saving}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
            aria-label="Skip setup"
            title="Skip setup"
          >
            <X size={20} />
          </button>
        </div>

        <div className="grid grid-cols-3 bg-gray-100">
          {[1, 2, 3].map((n) => (
            <div key={n} className={`h-1 ${n <= step ? 'bg-rose' : 'bg-transparent'}`} />
          ))}
        </div>

        <div className="p-6 space-y-6">
          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BL_REGIONS.map((r) => {
                const active = selectedCountries.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleItem(selectedCountries, setSelectedCountries, r.id)}
                    className={`min-h-[44px] px-4 py-2.5 rounded-lg border text-left text-base font-medium flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-rose-tint text-rose border-rose font-semibold'
                        : 'bg-white text-gray-800 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <span>{r.label}</span>
                    {active && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-wrap gap-2">
              {BL_TROPES.map((trope) => {
                const active = selectedGenres.includes(trope);
                return (
                  <button
                    key={trope}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleItem(selectedGenres, setSelectedGenres, trope)}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      active
                        ? 'bg-rose-tint text-rose border-rose font-semibold'
                        : 'bg-white text-gray-800 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {active && <Check size={14} />}
                    <span>{trope}</span>
                  </button>
                );
              })}
            </div>
          )}

          {step === 3 && (
            <div>
              {loadingSuggested ? (
                <div className="py-8 text-center text-base text-gray-500">Finding fans...</div>
              ) : suggestedError ? (
                <div className="py-6 text-center space-y-3">
                  <p className="text-base text-rose">{suggestedError}</p>
                  <Button variant="outline" size="sm" onClick={loadSuggested}>
                    Try again
                  </Button>
                </div>
              ) : suggested.length === 0 ? (
                <div className="py-8 text-center text-base text-gray-500">
                  No suggestions right now. You can find people anytime in Find Friends.
                </div>
              ) : (
                <div className="divide-y divide-gray-200 max-h-64 overflow-y-auto border-y border-gray-200">
                  {suggested.map((u) => {
                    const isFollowing = !!followedIds[u._id];
                    const name = u.profile?.fullName || u.username;
                    return (
                      <div key={u._id} className="flex items-center justify-between gap-3 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {u.profile?.avatar ? (
                            <img
                              src={resolveMediaUrl(u.profile.avatar)}
                              alt={name}
                              className="w-10 h-10 rounded-full object-cover border border-gray-200 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center font-semibold text-sm shrink-0">
                              {name[0]?.toUpperCase() || 'U'}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-base font-semibold text-gray-900 truncate">{name}</div>
                            <div className="text-xs text-gray-500 truncate">
                              @{u.username} · {u.followersCount || 0} followers
                            </div>
                          </div>
                        </div>

                        <Button
                          size="sm"
                          variant={isFollowing ? 'outline' : 'primary'}
                          onClick={() => void handleFollowToggle(u._id)}
                        >
                          {isFollowing ? (
                            <>
                              <UserCheck size={14} /> Following
                            </>
                          ) : (
                            <>
                              <UserPlus size={14} /> Follow
                            </>
                          )}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-200">
            <div className="flex items-center gap-2">
              {step > 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                >
                  <ArrowLeft size={16} /> Back
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                disabled={saving}
                onClick={() => void handleFinish(true)}
              >
                Skip
              </Button>
            </div>

            {step < 3 ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
              >
                Next
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                disabled={saving}
                onClick={() => void handleFinish(false)}
              >
                {saving ? 'Saving...' : 'Done'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
