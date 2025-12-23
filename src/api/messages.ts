import { apiRequest, API_ORIGIN, getAuthToken } from './client';

export type Conversation = {
  id: string;
  otherUser: {
    _id: string;
    username: string;
    profile?: { fullName?: string; avatar?: string };
  } | null;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  type: 'text' | 'image' | 'audio';
  content: string;
  mediaUrl?: string;
  sender: string;
  createdAt: string;
  readBy?: string[];
  reactions?: { user: string; emoji: string }[];
  replyTo?: { id: string; content?: string; type?: string } | null;
};

export async function getOrCreateConversation(otherUserId: string) {
  return apiRequest<{ id: string }>(`/messages/conversations/${otherUserId}`, { method: 'POST' });
}

export async function fetchConversations() {
  return apiRequest<Conversation[]>(`/messages/conversations`);
}

export async function fetchMessages(conversationId: string, limit = 50, before?: string) {
  const q = new URLSearchParams();
  if (limit) q.set('limit', String(limit));
  if (before) q.set('before', before);
  return apiRequest<ChatMessage[]>(`/messages/${conversationId}?${q.toString()}`);
}

export async function sendText(otherUserId: string, content: string, replyToId?: string) {
  return apiRequest<ChatMessage>(`/messages/${otherUserId}/text`, {
    method: 'POST',
    body: JSON.stringify({ content, replyTo: replyToId }),
  });
}

export async function sendMedia(otherUserId: string, file: File | Blob, filename?: string) {
  const form = new FormData();
  const named = file instanceof File ? file : new File([file], filename || 'upload.bin', { type: (file as any).type || 'application/octet-stream' });
  form.append('file', named);
  return apiRequest<ChatMessage>(`/messages/${otherUserId}/media`, {
    method: 'POST',
    body: form,
  });
}

export function subscribeMessagesStream(onMessage: (evt: MessageEvent) => void) {
  const token = getAuthToken();
  const url = `${API_ORIGIN}/api/messages/stream${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  const es = new EventSource(url);
  es.addEventListener('message_created', (e) => onMessage(e as MessageEvent));
  return () => es.close();
}

export type MessageEventHandlers = Partial<{
  message_created: (data: ChatMessage) => void;
  messages_read: (data: { conversationId: string; reader: string; messageIds: string[] }) => void;
  typing: (data: { conversationId: string; from: string; typing: boolean }) => void;
}>;

export function subscribeMessageEvents(handlers: MessageEventHandlers) {
  const token = getAuthToken();
  const url = `${API_ORIGIN}/api/messages/stream${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  const es = new EventSource(url);
  const bind = (event: keyof MessageEventHandlers) => {
    es.addEventListener(event as string, (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        const fn = handlers[event];
        if (typeof fn === 'function') (fn as any)(data);
      } catch {}
    });
  };
  bind('message_created');
  bind('messages_read');
  bind('typing');
  return () => es.close();
}

export async function markRead(conversationId: string) {
  return apiRequest<{ updated: number; messageIds: string[] }>(`/messages/${conversationId}/read`, { method: 'POST' });
}

export async function sendTyping(otherUserId: string, typing: boolean) {
  return apiRequest<{ ok: true }>(`/messages/typing/${otherUserId}`, {
    method: 'POST',
    body: JSON.stringify({ typing }),
  });
}

export async function markDelivered(conversationId: string) {
  return apiRequest<{ ok: true; messageIds: string[] }>(`/messages/${conversationId}/delivered`, { method: 'POST' });
}

export async function reactToMessage(messageId: string, emoji: string) {
  return apiRequest<{ ok: true }>(`/messages/reactions/${messageId}`, {
    method: 'POST',
    body: JSON.stringify({ emoji }),
  });
}

export async function unreactMessage(messageId: string) {
  return apiRequest<{ ok: true }>(`/messages/reactions/${messageId}`, { method: 'DELETE' });
}

export async function deleteMessage(messageId: string) {
  return apiRequest<{ success: true }>(`/messages/${messageId}`, { method: 'DELETE' });
}

export async function searchMessages(conversationId: string, q: string, limit = 50) {
  const params = new URLSearchParams();
  params.set('q', q);
  if (limit) params.set('limit', String(limit));
  return apiRequest<ChatMessage[]>(`/messages/${conversationId}/search?${params.toString()}`);
}

export async function editMessage(messageId: string, content: string) {
  return apiRequest<ChatMessage>(`/messages/${messageId}`, {
    method: 'PATCH',
    body: JSON.stringify({ content }),
  });
}
