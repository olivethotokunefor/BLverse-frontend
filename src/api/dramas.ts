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

export type DramaComment = {
  _id: string;
  tmdbId: string;
  dramaTitle?: string;
  parent: string | null;
  user: {
    _id: string;
    username: string;
    profile?: { fullName?: string; avatar?: string };
  };
  content: string;
  episodeNumber?: number | null;
  hasSpoiler?: boolean;
  likesCount: number;
  likedByMe: boolean;
  createdAt: string;
  replies?: DramaComment[];
};

export async function fetchDramas(limit = 20) {
  return apiRequest<Drama[]>(`/dramas?limit=${limit}`);
}

export async function fetchDramaById(id: string) {
  return apiRequest<Drama>(`/dramas/${id}`);
}

export async function listDramaComments(tmdbId: number | string) {
  return apiRequest<{ items: DramaComment[]; total: number }>(`/dramas/${tmdbId}/comments`);
}

export async function createDramaComment(
  tmdbId: number | string,
  payload: {
    content: string;
    parentId?: string;
    episodeNumber?: number;
    hasSpoiler?: boolean;
    dramaTitle?: string;
  }
) {
  return apiRequest<{ comment: DramaComment }>(`/dramas/${tmdbId}/comments`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleDramaCommentLike(commentId: string) {
  return apiRequest<{ ok: true; likedByMe: boolean; likesCount: number }>(
    `/dramas/comments/${commentId}/like`,
    { method: 'POST' }
  );
}

export async function deleteDramaComment(commentId: string) {
  return apiRequest<{ ok: true }>(`/dramas/comments/${commentId}`, {
    method: 'DELETE',
  });
}
