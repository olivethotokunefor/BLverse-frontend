import { apiRequest, API_ORIGIN } from './client';

export type PostCategory = 'discussion' | 'rec' | 'fanart' | 'question' | 'news' | 'meme';

export type PostPollOption = {
  _id?: string;
  text: string;
  votesCount: number;
};

export type PostPoll = {
  question: string;
  options: PostPollOption[];
  totalVotes: number;
  endsAt: string | null;
  userVotedOptionIndex?: number | null;
};

export type CommunityPost = {
  _id: string;
  user: {
    _id: string;
    username: string;
    profile?: {
      fullName?: string;
      bio?: string;
      avatar?: string;
      location?: string;
    };
  };
  content: string;
  tags: string[];
  category?: PostCategory;
  hasSpoiler?: boolean;
  spoilerLabel?: string;
  poll?: PostPoll;
  likesCount: number;
  createdAt: string;
  mediaUrl?: string;
  likedByMe?: boolean;
  commentsCount?: number;
};

export type CreatePostInput = {
  content: string;
  tags: string[];
  category?: PostCategory;
  hasSpoiler?: boolean;
  spoilerLabel?: string;
  poll?: {
    question: string;
    options: string[];
    durationHours?: number;
  };
};

export async function fetchCommunityPosts(limit = 50): Promise<CommunityPost[]> {
  return apiRequest<CommunityPost[]>(`/community/posts?limit=${limit}`);
}

export async function createCommunityPost(payload: CreatePostInput) {
  return apiRequest<CommunityPost>('/community/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleLike(postId: string) {
  return apiRequest<{ likesCount: number; liked: boolean }>(`/community/posts/${postId}/likes/toggle`, {
    method: 'POST',
  });
}

export async function votePoll(postId: string, optionIndex: number) {
  return apiRequest<{ postId: string; poll: PostPoll }>(`/community/posts/${postId}/poll/vote`, {
    method: 'POST',
    body: JSON.stringify({ optionIndex }),
  });
}

export type FeedScope = 'explore' | 'following';
export type FeedCursor = { cursorCreatedAt: string; cursorId: string } | undefined;
export async function fetchFeed(params: {
  limit?: number;
  cursor?: FeedCursor;
  tag?: string;
  category?: PostCategory;
  scope?: FeedScope;
}) {
  const q = new URLSearchParams();
  if (params.limit) q.set('limit', String(params.limit));
  if (params.tag) q.set('tag', params.tag);
  if (params.category) q.set('category', params.category);
  if (params.scope) q.set('scope', params.scope);
  if (params.cursor?.cursorCreatedAt) q.set('cursorCreatedAt', params.cursor.cursorCreatedAt);
  if (params.cursor?.cursorId) q.set('cursorId', params.cursor.cursorId);
  return apiRequest<{ items: CommunityPost[]; nextCursor?: FeedCursor }>(`/community/feed?${q.toString()}`);
}

export async function updateCommunityPost(
  postId: string,
  payload: {
    content?: string;
    tags?: string[];
    category?: PostCategory;
    hasSpoiler?: boolean;
    spoilerLabel?: string;
  }
) {
  return apiRequest<CommunityPost>(`/community/posts/${postId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteCommunityPost(postId: string) {
  return apiRequest<{ success: true }>(`/community/posts/${postId}`, {
    method: 'DELETE',
  });
}

export async function uploadPostImage(postId: string, file: File) {
  const form = new FormData();
  form.append('image', file);
  return apiRequest<CommunityPost>(`/community/posts/${postId}/image`, {
    method: 'POST',
    body: form,
  });
}

export async function fetchPostById(postId: string) {
  return apiRequest<CommunityPost>(`/community/posts/${encodeURIComponent(postId)}`);
}

export type PostComment = {
  _id: string;
  user: {
    _id: string;
    username: string;
    profile?: { fullName?: string; avatar?: string };
  };
  content: string;
  createdAt: string;
  likesCount?: number;
  likedByMe?: boolean;
};

export async function fetchComments(postId: string, limit = 100) {
  return apiRequest<PostComment[]>(`/community/posts/${postId}/comments?limit=${limit}`);
}

export async function createComment(postId: string, content: string) {
  return apiRequest<PostComment>(`/community/posts/${postId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export async function updateComment(commentId: string, content: string) {
  return apiRequest<PostComment>(`/community/comments/${commentId}`, {
    method: 'PATCH',
    body: JSON.stringify({ content }),
  });
}

export async function deleteComment(commentId: string) {
  return apiRequest<{ success: true }>(`/community/comments/${commentId}`, {
    method: 'DELETE',
  });
}

export async function fetchReplies(commentId: string, limit = 50) {
  return apiRequest<PostComment[]>(`/community/comments/${commentId}/replies?limit=${limit}`);
}

export async function createReply(commentId: string, content: string) {
  return apiRequest<PostComment>(`/community/comments/${commentId}/replies`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export async function toggleCommentLike(commentId: string) {
  return apiRequest<{ likesCount: number; liked: boolean }>(`/community/comments/${commentId}/likes/toggle`, {
    method: 'POST',
  });
}

export type CommentMeta = { _id: string; post: string; parent: string | null };
export async function fetchCommentMeta(commentId: string) {
  return apiRequest<CommentMeta>(`/community/comments/${commentId}`);
}

export type CommunityStreamHandlers = Partial<{
  post_created: (post: CommunityPost) => void;
  post_updated: (post: CommunityPost) => void;
  post_deleted: (data: { postId: string }) => void;
  like_toggled: (data: { postId: string; likesCount: number; liked: boolean }) => void;
  poll_updated: (data: { postId: string; poll: PostPoll }) => void;
  comment_created: (data: { postId: string; comment: PostComment }) => void;
  comment_updated: (data: { comment: PostComment }) => void;
  comment_deleted: (data: { commentId: string }) => void;
  reply_created: (data: { commentId: string; reply: PostComment }) => void;
  comment_like_toggled: (data: { commentId: string; likesCount: number; liked: boolean }) => void;
}>;

export function subscribeCommunityStream(handlers: CommunityStreamHandlers) {
  const url = `${API_ORIGIN}/api/community/stream`;
  const es = new EventSource(url);
  const bind = <K extends keyof CommunityStreamHandlers>(event: K) => {
    es.addEventListener(event as string, (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        const h = handlers[event];
        if (typeof h === 'function') (h as any)(data);
      } catch {}
    });
  };
  bind('post_created');
  bind('post_updated');
  bind('post_deleted');
  bind('like_toggled');
  bind('poll_updated');
  bind('comment_created');
  bind('comment_updated');
  bind('comment_deleted');
  bind('reply_created');
  bind('comment_like_toggled');
  return () => es.close();
}
