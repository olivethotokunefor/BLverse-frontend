import { apiRequest } from './client';

export type ReportTargetType = 'post' | 'comment' | 'drama_comment' | 'work' | 'user' | 'message';
export type ReportReason =
  | 'spam'
  | 'harassment'
  | 'hate_speech'
  | 'nsfw_untagged'
  | 'spoilers_untagged'
  | 'misinformation'
  | 'other';

export type BlockedUserItem = {
  _id: string;
  username: string;
  profile?: { fullName?: string; avatar?: string };
};

export async function submitReport(payload: {
  targetType: ReportTargetType;
  targetId: string;
  targetOwner?: string;
  reason: ReportReason;
  details?: string;
}) {
  return apiRequest<{ ok: true; message: string; alreadyReported?: boolean }>('/moderation/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listBlockedUsers() {
  return apiRequest<{ items: BlockedUserItem[] }>('/moderation/blocks');
}

export async function toggleBlockUser(userIdOrUsername: string) {
  return apiRequest<{ ok: true; blocked: boolean; username: string }>(
    `/moderation/blocks/${encodeURIComponent(userIdOrUsername)}`,
    { method: 'POST' }
  );
}

