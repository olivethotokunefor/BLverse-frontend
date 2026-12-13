import { apiRequest } from './client';

export type Ship = {
  _id: string;
  name: string;
  drama?: string;
  description?: string;
  manifest?: string;
  tropes?: string[];
  imageUrl?: string;
  votesCount: number;
  allTimeVotesCount?: number;
  weeklyWins?: number;
  weekKey?: string;
  createdBy?: string | null;
  votedByMe?: boolean;
};

export type HallOfFameWinner = {
  _id: string;
  weekKey: string;
  winnerName: string;
  winnerDrama?: string;
  winnerImageUrl?: string;
  winningVotes: number;
};

export type BracketEntrant = {
  shipId: string | null;
  name: string;
  drama?: string;
  imageUrl?: string;
  votesCount: number;
};

export type BracketMatchup = {
  matchId: string;
  round: number;
  shipA: BracketEntrant;
  shipB: BracketEntrant;
  myChoice: 'A' | 'B' | null;
  winnerShipId: string | null;
  winnerName: string;
};

export type SeasonalBracket = {
  _id: string;
  seasonKey: string;
  title: string;
  currentRound: number;
  totalRounds: number;
  roundStartedAt: string;
  status: 'active' | 'completed';
  championName: string;
  championDrama: string;
  matchups: BracketMatchup[];
};

export async function fetchShips(params?: {
  limit?: number;
  q?: string;
  sort?: 'weekly' | 'alltime';
}) {
  const qs = new URLSearchParams();
  qs.set('limit', String(params?.limit || 50));
  if (params?.q) qs.set('q', params.q);
  if (params?.sort) qs.set('sort', params.sort);
  return apiRequest<Ship[]>(`/ships?${qs.toString()}`);
}

export async function createShip(payload: {
  name: string;
  drama?: string;
  description?: string;
  manifest?: string;
  tropes?: string[];
  imageUrl?: string;
}) {
  return apiRequest<Ship>('/ships', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateShipManifest(
  id: string,
  payload: { manifest?: string; description?: string; tropes?: string[] | string }
) {
  return apiRequest<Ship>(`/ships/${id}/manifest`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function voteShip(id: string) {
  return apiRequest<Ship>(`/ships/${id}/vote`, {
    method: 'POST',
  });
}

export async function fetchShipHallOfFame() {
  return apiRequest<{
    currentWeekKey: string;
    nextResetAt: string;
    winners: HallOfFameWinner[];
  }>('/ships/hall-of-fame');
}

export async function fetchSeasonalBracket() {
  return apiRequest<SeasonalBracket>('/ships/bracket');
}

export async function voteBracketMatchup(matchId: string, choice: 'A' | 'B') {
  return apiRequest<SeasonalBracket>('/ships/bracket/vote', {
    method: 'POST',
    body: JSON.stringify({ matchId, choice }),
  });
}
