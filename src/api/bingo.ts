import { apiRequest } from './client';

export type BingoCell = {
  index: number;
  text: string;
  checked: boolean;
  isFree: boolean;
};

export type BingoCard = {
  _id: string;
  user: string;
  dramaTitle: string;
  cells: BingoCell[];
  bingoLinesCount: number;
  createdAt: string;
  updatedAt: string;
};

export async function listBingoCards() {
  return apiRequest<{ items: BingoCard[] }>('/bingo');
}

export async function createBingoCard(dramaTitle?: string) {
  return apiRequest<{ card: BingoCard }>('/bingo', {
    method: 'POST',
    body: JSON.stringify({ dramaTitle }),
  });
}

export async function toggleBingoCell(cardId: string, index: number) {
  return apiRequest<{ card: BingoCard }>(`/bingo/${cardId}/toggle`, {
    method: 'POST',
    body: JSON.stringify({ index }),
  });
}

export async function deleteBingoCard(cardId: string) {
  return apiRequest<{ ok: true }>(`/bingo/${cardId}`, {
    method: 'DELETE',
  });
}

