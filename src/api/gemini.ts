// Gemini calls now run securely on the backend (/api/ai-chat/ask).
// This module no longer embeds any Gemini API key or SDK in the client bundle.
import { askAiChat } from './aiChat';

export type GeminiIntent = {
  type: 'recommend' | 'chat';
  query?: string;
};

export type GeminiTitleRec = {
  title: string;
  country?: string;
  year?: number;
};

export function hasGemini(): boolean {
  return true;
}

export async function answerWithGemini(input: string): Promise<string> {
  const res = await askAiChat(input);
  return res.assistantMessage?.content || '';
}

export async function recommendTitlesWithGemini(
  input: string
): Promise<{ message: string; titles: GeminiTitleRec[] }> {
  const res = await askAiChat(input);
  const titles: GeminiTitleRec[] = (res.assistantMessage?.results || []).map((r) => ({
    title: r.name || r.original_name || '',
  }));
  return { message: res.assistantMessage?.content || '', titles };
}
