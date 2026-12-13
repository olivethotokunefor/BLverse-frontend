import { apiRequest } from './client';

export type UserProfile = {
  _id: string;
  username: string;
  email?: string;
  role: string;
  onboardingCompleted?: boolean;
  followersCount?: number;
  followingCount?: number;
  isFollowing?: boolean;
  isBlockedByMe?: boolean;
  createdAt?: string;
  preferences?: {
    favoriteCountries?: string[];
    favoriteGenres?: string[];
    weeklyDigest?: boolean;
  };
  profile?: {
    fullName?: string;
    bio?: string;
    avatar?: string;
    location?: string;
    country?: string;
    favoriteDramas?: string[];
    favoriteShips?: string[];
  };
};

export async function fetchUserById(id: string) {
  return apiRequest<UserProfile>(`/users/${encodeURIComponent(id)}`);
}

export async function updateCurrentUserProfile(payload: {
  fullName?: string;
  bio?: string;
  location?: string;
  avatar?: string;
  country?: string;
  favoriteDramas?: string[] | string;
  favoriteShips?: string[] | string;
  weeklyDigest?: boolean;
}) {
  return apiRequest<UserProfile>('/users/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function sendTestWeeklyDigest() {
  return apiRequest<{ ok: true; sentTo?: string }>('/users/digest/send', {
    method: 'POST',
  });
}

export async function searchUsers(query: string) {
  const q = encodeURIComponent(query);
  return apiRequest<UserProfile[]>(`/users/search?q=${q}`);
}

export async function fetchSuggestedUsers(limit = 12) {
  return apiRequest<UserProfile[]>(`/users/suggested?limit=${limit}`);
}

export async function toggleFollowUser(userIdOrUsername: string) {
  return apiRequest<{ following: boolean; followersCount: number; followingCount: number }>(
    `/users/${encodeURIComponent(userIdOrUsername)}/follow`,
    { method: 'POST' }
  );
}

export async function completeOnboarding(payload: {
  favoriteCountries?: string[];
  favoriteGenres?: string[];
  country?: string;
  bio?: string;
  skipped?: boolean;
}) {
  return apiRequest<UserProfile>('/users/onboarding', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
