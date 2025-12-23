import { apiRequest } from './client';

export type Ship = {
  _id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  votesCount: number;
  moments?: { description: string }[];
  fan_edits?: { title: string }[];
};

export async function fetchShips(limit = 50) {
  return apiRequest<Ship[]>(`/ships?limit=${limit}`);
}

export async function voteShip(id: string) {
  return apiRequest<Ship>(`/ships/${id}/vote`, {
    method: 'POST',
  });
}
