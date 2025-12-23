import { apiRequest } from './client';

export type MerchItem = {
  _id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  link?: string;
  type: string;
  createdAt: string;
};

export async function fetchMerchItems(type: string = 'all') {
  const q = encodeURIComponent(type);
  return apiRequest<MerchItem[]>(`/merch?type=${q}`);
}
