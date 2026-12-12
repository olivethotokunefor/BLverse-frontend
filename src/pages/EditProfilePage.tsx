import type { FormEvent, KeyboardEventHandler } from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Save, Loader2 } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserById, updateCurrentUserProfile } from '../api/users';
// Note: network/Supabase connectivity is handled by the client; we don't block saves on diagnostics.

type ProfileForm = {
  id: string;
  username: string;
  display_name: string | null;
  bio: string | null;
  country: string | null;
  favorite_dramas: string[];
  favorite_ships: string[];
};

function TagInput(props: {
  label: string;
  values: string[];
  onChange: (vals: string[]) => void;
  placeholder?: string;
}) {
  const { label, values, onChange, placeholder } = props;
  const [inputVal, setInputVal] = useState('');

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
      // remove last chip on backspace when input is empty
      onChange(values.slice(0, -1));
    }
  };

  const removeAt = (index: number) => {
    const next = values.slice();
    next.splice(index, 1);
    onChange(next);
  };

  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      <div className="w-full rounded-xl border border-gray-200 px-2 py-2 text-sm focus-within:ring-2 focus-within:ring-purple-400 focus-within:border-transparent">
        <div className="flex flex-wrap gap-2">
          {values.map((v, i) => (
            <span key={`${v}-${i}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-50 text-purple-700">
              {v}
              <button
                type="button"
                aria-label={`Remove ${v}`}
                onClick={() => removeAt(i)}
                className="ml-1 text-purple-600 hover:text-purple-800"
              >
                ×
              </button>
            </span>
          ))}
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={commitValue}
            placeholder={placeholder || 'Type and press Enter'}
            className="flex-1 min-w-[140px] border-0 outline-none focus:ring-0 px-2 py-1"
          />
        </div>
      </div>
      <p className="mt-1 text-[11px] text-gray-500">Press Enter or comma to add. Backspace removes last.</p>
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

  useEffect(() => {
    if (!user) {
      setError('You must be logged in to edit your profile');
      setLoading(false);
      return;
    }

    if (authLoading) return;
    fetchProfileDirectly();
  }, [user, authLoading]);

  const fetchProfileDirectly = async () => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      const data = await fetchUserById(user._id);
      const p: ProfileForm = {
        id: data._id,
        username: data.username,
        display_name: data.profile?.fullName ?? null,
        bio: data.profile?.bio ?? null,
        country: data.profile?.country ?? null,
        favorite_dramas: data.profile?.favoriteDramas ?? [],
        favorite_ships: data.profile?.favoriteShips ?? [],
      };
      setProfile(p);
    } catch (err) {
      console.error('Unexpected error fetching profile:', err);
      setError('An unexpected error occurred');
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) {
      console.error('❌ No profile data to save');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(false);

    console.log('🚀 Starting profile save with data:', profile);

    try {
      if (!user) {
        setError('You must be signed in to update your profile.');
        setSaving(false);
        return;
      }

      const payload = {
        fullName: profile.display_name ?? undefined,
        bio: profile.bio ?? undefined,
        country: profile.country ?? undefined,
        favoriteDramas: profile.favorite_dramas ?? [],
        favoriteShips: profile.favorite_ships ?? [],
      };

      await updateCurrentUserProfile(payload);

      console.log('✅ Profile updated successfully');

      // Update local state with the updated data
      setProfile({ ...profile });

      setSuccess(true);

      // Route to updated profile page (use username)
      navigate(`/profile/${user.username}`);
    } catch (err) {
      console.error('Unexpected error updating profile:', err);
      setError('Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  if (loading || authLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500" />
            <p className="text-gray-600">Loading your profile...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-96 space-y-4">
          <p className="text-red-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white transition-colors"
          >
            Try Again
          </button>
          <p className="text-gray-600">If the problem persists, please contact support.</p>
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <div className="text-center py-24 text-gray-600">
          <p className="mb-4">No profile found. You need to create a profile first.</p>
          <button
            onClick={() => window.location.href = '/profile'}
            className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white transition-colors"
          >
            Go to Profile Page
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="max-w-3xl mx-auto"
      >
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-purple-600 via-pink-500 to-amber-500 bg-clip-text text-transparent">
            Edit Profile
          </h1>
          <p className="text-sm text-gray-600 mt-1">Update your BLVerse identity and favorites.</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl shadow-2xl border border-purple-50 p-6 md:p-8 space-y-6"
        >
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Display name</label>
              <input
                type="text"
                value={profile.display_name ?? ''}
                onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Country</label>
              <input
                type="text"
                value={profile.country ?? ''}
                onChange={(e) => setProfile({ ...profile, country: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Bio</label>
            <textarea
              value={profile.bio ?? ''}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              rows={4}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent resize-none"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <TagInput
              label="Favorite BL dramas"
              values={profile.favorite_dramas || []}
              onChange={(vals) => setProfile({ ...profile, favorite_dramas: vals })}
              placeholder="Type a title (spaces allowed)"
            />
            <TagInput
              label="Favorite couples / ships"
              values={profile.favorite_ships || []}
              onChange={(vals) => setProfile({ ...profile, favorite_ships: vals })}
              placeholder="Type a ship name (spaces allowed)"
            />
          </div>

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pt-2">
            <div className="text-xs text-gray-500">
              These fields map to future backend profile properties so you can swap in a real API later.
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-amber-400 text-white text-sm font-semibold shadow-lg hover:shadow-xl disabled:opacity-70 disabled:cursor-not-allowed transition-all"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} 
              <span>{saving ? 'Saving...' : 'Save changes'}</span>
            </button>
          </div>

          {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
          {success && !error && (
            <p className="text-xs text-emerald-600 mt-1">Profile updated successfully.</p>
          )}
        </form>
      </motion.div>
    </Layout>
  );
}
