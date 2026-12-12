import { apiRequest } from './client';

export type UserProfile = {
  _id: string;
  username: string;
  email: string;
  role: string;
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
  return apiRequest<UserProfile>(`/users/${id}`);
}

export async function updateCurrentUserProfile(payload: {
  fullName?: string;
  bio?: string;
  location?: string;
  avatar?: string;
  country?: string;
  favoriteDramas?: string[] | string;
  favoriteShips?: string[] | string;
}) {
  return apiRequest<UserProfile>('/users/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function searchUsers(query: string) {
  const q = encodeURIComponent(query);
  return apiRequest<UserProfile[]>(`/users/search?q=${q}`);
}
