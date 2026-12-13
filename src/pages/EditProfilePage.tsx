import type { FormEvent, KeyboardEventHandler } from 'react';
import { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Save, ShieldBan, X } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserById, sendTestWeeklyDigest, updateCurrentUserProfile } from '../api/users';
import { listBlockedUsers, toggleBlockUser, type BlockedUserItem } from '../api/moderation';
import { Button, EmptyState, ErrorState, Input, LoadingState, PageHeader, Textarea } from '../components/ui';

type ProfileForm = {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  country: string | null;
  favorite_dramas: string[];
  favorite_ships: string[];
  weekly_digest: boolean;
};

function TagInput(props: {
  label: string;
  values: string[];
  onChange: (vals: string[]) => void;
  placeholder?: string;
}) {
  const { label, values, onChange, placeholder } = props;
  const [inputVal, setInputVal] = useState('');
  const fieldId = useId();

  const commitValue = () => {
    const v = inputVal.trim();
    if (!v) return;
    if (!values.includes(v)) onChange([...values, v]);
    setInputVal('');
  };

  const onKeyDown: KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commitValue();
    } else if (e.key === 'Backspace' && inputVal === '' && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  const removeAt = (index: number) => {
    const next = values.slice();
    next.splice(index, 1);
    onChange(next);
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={fieldId} className="block text-sm font-medium text-gray-800">
        {label}
      </label>
      <div className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 focus-within:border-rose">
        <div className="flex flex-wrap gap-2 items-center">
          {values.map((v, i) => (
            <span
              key={`${v}-${i}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-tint text-rose text-xs font-medium border border-rose/20"
            >
              {v}
              <button
                type="button"
                aria-label={`Remove ${v}`}
                onClick={() => removeAt(i)}
                className="hover:text-gray-900"
              >
                <X size={13} />
              </button>
            </span>
          ))}
          <input
            id={fieldId}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={commitValue}
            placeholder={placeholder || 'Type and press Enter'}
            className="flex-1 min-w-[140px] min-h-[36px] border-0 outline-none focus:ring-0 px-1 py-1 text-base text-gray-900 placeholder:text-gray-400"
          />
        </div>
      </div>
      <p className="text-xs text-gray-500">Press Enter or comma to add.</p>
    </div>
  );
}

export default function EditProfilePage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<ProfileForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [digestSending, setDigestSending] = useState(false);
  const [digestStatus, setDigestStatus] = useState<string | null>(null);
  const [blockedList, setBlockedList] = useState<BlockedUserItem[]>([]);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const fetchProfileDirectly = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUserById(user._id);
      setProfile({
        id: data._id,
        username: data.username,
        display_name: data.profile?.fullName ?? null,
        bio: data.profile?.bio ?? null,
        country: data.profile?.country ?? null,
        favorite_dramas: data.profile?.favoriteDramas ?? [],
        favorite_ships: data.profile?.favoriteShips ?? [],
        weekly_digest: data.preferences?.weeklyDigest !== false,
      });
      try {
        const b = await listBlockedUsers();
        setBlockedList(b.items || []);
      } catch {}
    } catch {
      setError('Could not load your profile details.');
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setError('You must be logged in to edit your profile.');
      setLoading(false);
      return;
    }
    if (authLoading) return;
    void fetchProfileDirectly();
  }, [user, authLoading]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile || !user) return;
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      await updateCurrentUserProfile({
        fullName: profile.display_name ?? undefined,
        bio: profile.bio ?? undefined,
        country: profile.country ?? undefined,
        favoriteDramas: profile.favorite_dramas ?? [],
        favoriteShips: profile.favorite_ships ?? [],
        weeklyDigest: profile.weekly_digest,
      });
      setProfile({ ...profile });
      setSuccess(true);
      navigate(`/profile/${user.username}`);
    } catch {
      setError('Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || authLoading) {
    return (
      <Layout>
        <LoadingState label="Loading your profile..." />
      </Layout>
    );
  }

  if (error && !profile) {
    return (
      <Layout>
        <div className="max-w-xl mx-auto py-8">
          <ErrorState message={error} onRetry={() => void fetchProfileDirectly()} />
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <div className="max-w-xl mx-auto py-8">
          <EmptyState
            title="Profile not found"
            description="Sign in again to access your profile settings."
            actionLabel="Go home"
            onAction={() => navigate('/home')}
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6 pb-12">
        <PageHeader
          title="Edit Profile"
          subtitle="Update your display name, bio, country, and favorites."
          actions={
            user && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/profile/${user.username}`)}
              >
                <ArrowLeft size={15} /> Back to profile
              </Button>
            )
          }
        />

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Display name"
              value={profile.display_name ?? ''}
              onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
              placeholder="Your name"
            />
            <Input
              label="Country"
              value={profile.country ?? ''}
              onChange={(e) => setProfile({ ...profile, country: e.target.value })}
              placeholder="Optional"
            />
          </div>

          <Textarea
            label="Bio"
            value={profile.bio ?? ''}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            rows={4}
            placeholder="Tell fellow fans what you enjoy watching or reading..."
          />

          <TagInput
            label="Favorite BL dramas"
            values={profile.favorite_dramas || []}
            onChange={(vals) => setProfile({ ...profile, favorite_dramas: vals })}
            placeholder="Type a drama title and press Enter"
          />

          <TagInput
            label="Favorite couples / ships"
            values={profile.favorite_ships || []}
            onChange={(vals) => setProfile({ ...profile, favorite_ships: vals })}
            placeholder="Type a ship name and press Enter"
          />

          <div className="p-4 rounded-lg border border-gray-200 bg-gray-50 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={profile.weekly_digest}
                onChange={(e) => setProfile({ ...profile, weekly_digest: e.target.checked })}
                className="mt-1 w-4 h-4 accent-[#C2255C] rounded border-gray-300"
              />
              <div>
                <div className="text-sm font-semibold text-gray-900">
                  Weekly &ldquo;What&apos;s Hot&rdquo; Email Digest
                </div>
                <p className="text-xs text-gray-600 mt-0.5">
                  Receive a Monday roundup of top Community posts, trending fanfics, and leading Ships.
                </p>
              </div>
            </label>

            <div className="flex flex-wrap items-center gap-3 pl-7">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={digestSending}
                onClick={async () => {
                  try {
                    setDigestSending(true);
                    setDigestStatus(null);
                    const res = await sendTestWeeklyDigest();
                    setDigestStatus(`Sent this week's digest to ${res.sentTo || 'your email'}.`);
                  } catch (err: any) {
                    setDigestStatus(err?.message || 'Could not send digest email right now.');
                  } finally {
                    setDigestSending(false);
                  }
                }}
              >
                <Mail size={14} />
                {digestSending ? 'Sending...' : 'Send me this week’s digest now'}
              </Button>
              {digestStatus && (
                <span className="text-xs text-gray-700">{digestStatus}</span>
              )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-tint border border-rose/30 text-sm text-rose font-medium"
            >
              {error}
            </div>
          )}

          {success && !error && (
            <div
              role="status"
              className="p-3 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 font-medium"
            >
              Profile updated.
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="primary" disabled={saving}>
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Save changes'}</span>
            </Button>
          </div>
        </form>

        <section className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-200 pb-3">
            <ShieldBan size={18} className="text-rose" />
            <div>
              <h2 className="text-base font-semibold text-gray-900">Blocked Accounts</h2>
              <p className="text-xs text-gray-600">
                Blocked members cannot message you and their posts are hidden from your feed.
              </p>
            </div>
          </div>

          {blockedList.length === 0 ? (
            <p className="text-sm text-gray-500">You haven&apos;t blocked anyone.</p>
          ) : (
            <div className="divide-y divide-gray-200">
              {blockedList.map((b) => (
                <div key={b._id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-gray-900">
                      {b.profile?.fullName || b.username}
                    </div>
                    <div className="text-xs text-gray-500">@{b.username}</div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={unblockingId === b._id}
                    onClick={async () => {
                      try {
                        setUnblockingId(b._id);
                        await toggleBlockUser(b._id);
                        setBlockedList((prev) => prev.filter((item) => item._id !== b._id));
                      } catch {}
                      finally {
                        setUnblockingId(null);
                      }
                    }}
                  >
                    {unblockingId === b._id ? 'Unblocking...' : 'Unblock'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
