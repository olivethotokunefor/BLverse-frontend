import { apiRequest } from './client';

export type Ship = {
  _id: string;
  name: string;
  drama?: string;
  description?: string;
  imageUrl?: string;
  votesCount: number;
  votedByMe?: boolean;
};

export async function fetchShips(params?: { limit?: number; q?: string }) {
  const qs = new URLSearchParams();
  qs.set('limit', String(params?.limit || 50));
  if (params?.q) qs.set('q', params.q);
  return apiRequest<Ship[]>(`/ships?${qs.toString()}`);
}

export async function createShip(payload: {
  name: string;
  drama?: string;
  description?: string;
  imageUrl?: string;
}) {
  return apiRequest<Ship>('/ships', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function voteShip(id: string) {
  return apiRequest<Ship>(`/ships/${id}/vote`, {
    method: 'POST',
  });
}
