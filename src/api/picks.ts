import { apiRequest } from './client';

export type PickItem = {
  title: string;
  description?: string;
  tmdbId?: string | null;
  image?: string | null;
  rating?: number | null;
  year?: string | null;
  reasons?: string[];
};

export type CuratedPickList = {
  id: string;
  title: string;
  description: string;
  tags?: string[];
  items: PickItem[];
};

export async function fetchEditorsPicks(): Promise<{ lists: CuratedPickList[] }> {
  return apiRequest<{ lists: CuratedPickList[] }>('/picks');
}

export async function recommendDramas(payload: {
  query?: string;
  region?: string;
  trope?: string;
  vibe?: string;
  excludeWatchlist?: boolean;
}) {
  return apiRequest<{
    items: PickItem[];
    matchedKeywords: string[];
    usedFallback: boolean;
  }>('/picks/recommend', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
