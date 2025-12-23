import { apiRequest } from './client';

export type Story = {
  _id: string;
  author: {
    _id: string;
    username: string;
  };
  title: string;
  content: string;
  category?: string;
  tags: string[];
  likesCount: number;
  createdAt: string;
};

export async function fetchStories(limit = 20) {
  return apiRequest<Story[]>(`/stories?limit=${limit}`);
}

export async function createStory(payload: {
  title: string;
  content: string;
  category?: string;
  tags?: string[];
}) {
  return apiRequest<Story>('/stories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleStoryLike(storyId: string) {
  return apiRequest<{ likesCount: number; liked: boolean }>(`/stories/${storyId}/likes/toggle`, {
    method: 'POST',
  });
}

export async function updateStory(storyId: string, payload: { title?: string; content?: string; category?: string; tags?: string[] }) {
  return apiRequest<Story>(`/stories/${storyId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteStory(storyId: string) {
  return apiRequest<{ success: true }>(`/stories/${storyId}`, { method: 'DELETE' });
}

export type StoryComment = {
  _id: string;
  user: { _id: string; username: string; profile?: { fullName?: string; avatar?: string } };
  content: string;
  createdAt: string;
};

export async function fetchStoryComments(storyId: string, limit = 100) {
  return apiRequest<StoryComment[]>(`/stories/${storyId}/comments?limit=${limit}`);
}

export async function createStoryComment(storyId: string, content: string) {
  return apiRequest<StoryComment>(`/stories/${storyId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export async function updateStoryComment(commentId: string, content: string) {
  return apiRequest<StoryComment>(`/stories/comments/${commentId}`, {
    method: 'PATCH',
    body: JSON.stringify({ content }),
  });
}

export async function deleteStoryComment(commentId: string) {
  return apiRequest<{ success: true }>(`/stories/comments/${commentId}`, { method: 'DELETE' });
}

export async function fetchStoryReplies(commentId: string, limit = 50) {
  return apiRequest<StoryComment[]>(`/stories/comments/${commentId}/replies?limit=${limit}`);
}

export async function createStoryReply(commentId: string, content: string) {
  return apiRequest<StoryComment>(`/stories/comments/${commentId}/replies`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export type StoryFeedCursor = { cursorCreatedAt: string; cursorId: string } | undefined;

export async function fetchStoriesFeed(params: { limit?: number; cursor?: StoryFeedCursor; tag?: string }) {
  const q = new URLSearchParams();
  if (params.limit) q.set('limit', String(params.limit));
  if (params.tag) q.set('tag', params.tag);
  if (params.cursor?.cursorCreatedAt) q.set('cursorCreatedAt', params.cursor.cursorCreatedAt);
  if (params.cursor?.cursorId) q.set('cursorId', params.cursor.cursorId);
  return apiRequest<{ items: Story[]; nextCursor?: StoryFeedCursor }>(`/stories/feed?${q.toString()}`);
}

export async function toggleStoryFavorite(storyId: string) {
  return apiRequest<{ favorited: boolean }>(`/stories/${storyId}/favorites/toggle`, { method: 'POST' });
}
