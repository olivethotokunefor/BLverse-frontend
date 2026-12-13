import { apiRequest } from './client';

export type PickItem = {
  title: string;
  description?: string;
  tmdbId?: string | null;
  image?: string | null;
  rating?: number | null;
  year?: string | null;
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

