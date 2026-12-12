import { apiRequest } from './client';

export type NotificationActor = {
  _id: string;
  username?: string;
  profile?: {
    fullName?: string;
    avatar?: string;
  };
};

export type NotificationItem = {
  id: string;
  type: 'like' | 'comment' | 'reply' | 'mention' | 'profile_view' | 'kudos' | 'follow';
  entityType: string;
  entityId: string;
  url: string;
  meta?: any;
  actor: NotificationActor;
  readAt: string | null;
  createdAt: string;
};

export async function fetchNotifications(params?: { limit?: number; before?: string }) {
  const q = new URLSearchParams();
  if (params?.limit) q.set('limit', String(params.limit));
  if (params?.before) q.set('before', params.before);
  const suffix = q.toString() ? `?${q.toString()}` : '';
  return apiRequest<{ items: NotificationItem[] }>(`/notifications${suffix}`);
}

export async function fetchUnreadNotificationsCount() {
  return apiRequest<{ unread: number }>(`/notifications/unread-count`);
}

export async function markNotificationsRead(ids: string[]) {
  return apiRequest<{ ok: boolean }>(`/notifications/read`, {
    method: 'POST',
    body: JSON.stringify({ ids }),
  });
}

export async function markAllNotificationsRead() {
  return apiRequest<{ ok: boolean }>(`/notifications/read-all`, {
    method: 'POST',
  });
}

export async function trackProfileView(userId: string) {
  return apiRequest<{ ok: boolean }>(`/users/${encodeURIComponent(userId)}/profile-view`, {
    method: 'POST',
  });
}
