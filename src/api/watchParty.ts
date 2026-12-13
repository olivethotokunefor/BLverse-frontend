import { apiRequest } from './client';

export type WatchMessage = {
  _id: string;
  user: string;
  username: string;
  content: string;
  episodeTimestampSec: number;
  createdAt: string;
};

export type WatchPartyRoom = {
  _id: string;
  host: { _id: string; username: string };
  title: string;
  dramaTitle: string;
  episodeNumber: number;
  scheduledFor: string;
  status: 'upcoming' | 'live' | 'ended';
  notes?: string;
  timerSeconds: number;
  timerRunning: boolean;
  timerUpdatedAt: string;
  participantsCount: number;
  messages?: WatchMessage[];
  createdAt: string;
};

export async function listWatchParties() {
  return apiRequest<{ items: WatchPartyRoom[] }>('/watchparties');
}

export async function createWatchParty(payload: {
  title?: string;
  dramaTitle: string;
  episodeNumber?: number;
  status?: 'live' | 'upcoming';
  scheduledFor?: string;
  notes?: string;
}) {
  return apiRequest<{ party: WatchPartyRoom }>('/watchparties', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getWatchParty(id: string) {
  return apiRequest<{ party: WatchPartyRoom }>(`/watchparties/${id}`);
}

export async function sendWatchMessage(id: string, content: string) {
  return apiRequest<{ partyId: string; message: WatchMessage }>(`/watchparties/${id}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export async function syncWatchTimer(
  id: string,
  payload: { action?: 'play' | 'pause' | 'seek' | 'reset'; seconds?: number; status?: 'live' | 'ended' }
) {
  return apiRequest<{
    partyId: string;
    status: 'live' | 'upcoming' | 'ended';
    timerSeconds: number;
    timerRunning: boolean;
    timerUpdatedAt: string;
  }>(`/watchparties/${id}/sync`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

