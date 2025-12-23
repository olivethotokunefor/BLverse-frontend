import { apiRequest } from './client';

export type Drama = {
  _id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  tmdbId?: string;
  genres?: string[];
  year?: number;
  rating: number;
};

export async function fetchDramas(limit = 20) {
  return apiRequest<Drama[]>(`/dramas?limit=${limit}`);
}

export async function fetchDramaById(id: string) {
  return apiRequest<Drama>(`/dramas/${id}`);
}
