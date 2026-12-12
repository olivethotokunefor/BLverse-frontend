import { apiRequest } from './client';

export type AiChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  results?: Array<{
    id: number;
    name?: string;
    original_name?: string;
    poster_path?: string | null;
    first_air_date?: string;
  }>;
  createdAt?: string;
};

export async function getAiChatSession(): Promise<{ messages: AiChatMessage[] }> {
  return apiRequest('/ai-chat', { method: 'GET' });
}

export async function askAiChat(
  message: string
): Promise<{ messages: AiChatMessage[]; assistantMessage: AiChatMessage }> {
  return apiRequest('/ai-chat/ask', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export async function appendAiChatMessage(message: AiChatMessage): Promise<{ messages: AiChatMessage[] }> {
  return apiRequest('/ai-chat/messages', {
    method: 'POST',
    body: JSON.stringify(message),
  });
}

export async function clearAiChatSession(): Promise<{ ok: boolean }> {
  return apiRequest('/ai-chat', { method: 'DELETE' });
}
