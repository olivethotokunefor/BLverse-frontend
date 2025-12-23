import { apiRequest } from './client';

export type WorkCommentUser = {
  _id: string;
  username: string;
  profile?: {
    fullName?: string;
    avatar?: string;
  };
};

export type WorkComment = {
  _id: string;
  work: string;
  chapterNumber: number;
  parent: string | null;
  user: WorkCommentUser;
  content: string;
  likesCount: number;
  likedByMe: boolean;
  createdAt: string;
  replies?: WorkComment[];
};

export async function listWorkChapterComments(workId: string, chapterNumber: number) {
  return apiRequest<{ items: WorkComment[] }>(`/works/${encodeURIComponent(workId)}/chapters/${encodeURIComponent(String(chapterNumber))}/comments`);
}

export async function createWorkChapterComment(workId: string, chapterNumber: number, body: { content: string; parentId?: string | null }) {
  return apiRequest<WorkComment>(`/works/${encodeURIComponent(workId)}/chapters/${encodeURIComponent(String(chapterNumber))}/comments`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function toggleWorkCommentLike(commentId: string) {
  return apiRequest<{ liked: boolean; likesCount: number }>(`/works/comments/${encodeURIComponent(commentId)}/likes/toggle`, {
    method: 'POST',
  });
}

export async function updateWorkComment(commentId: string, body: { content: string }) {
  return apiRequest<{ ok: true; comment: WorkComment }>(`/works/comments/${encodeURIComponent(commentId)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function deleteWorkComment(commentId: string) {
  return apiRequest<{ ok: true }>(`/works/comments/${encodeURIComponent(commentId)}`, {
    method: 'DELETE',
  });
}
