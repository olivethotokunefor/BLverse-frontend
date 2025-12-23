import { GoogleGenAI } from '@google/genai';

const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;

export function hasGemini(): boolean {
  return !!GEMINI_KEY;
}

const genAI = new GoogleGenAI({ apiKey: GEMINI_KEY || '' });

export type GeminiIntent = {
  type: 'recommend' | 'chat';
  query?: string;
};

export type GeminiTitleRec = {
  title: string;
  country?: string;
  year?: number;
};

// ---------------- UTILITY ----------------

const DEFAULT_MODELS = ['gemini-2.0-flash'];

let geminiQueue: Promise<unknown> = Promise.resolve();
let lastGeminiCallAt = 0;
const MIN_GEMINI_GAP_MS = 1500;

async function enqueueGemini<T>(fn: () => Promise<T>): Promise<T> {
  const run = async () => {
    const now = Date.now();
    const wait = Math.max(0, MIN_GEMINI_GAP_MS - (now - lastGeminiCallAt));
    if (wait > 0) await sleep(wait);
    const out = await fn();
    lastGeminiCallAt = Date.now();
    return out;
  };

  const p = geminiQueue.then(run, run);
  geminiQueue = p.then(
    () => undefined,
    () => undefined
  );
  return p;
}

function extractResponseText(response: any): string {
  const t =
    (typeof response?.text === 'string' && response.text) ||
    (typeof response?.response?.text === 'string' && response.response.text) ||
    (typeof response?.candidates?.[0]?.content?.parts?.[0]?.text === 'string' && response.candidates[0].content.parts[0].text) ||
    '';
  return t;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function generateWithRetry(contents: any, models = DEFAULT_MODELS, maxRetries = 4) {
  if (!GEMINI_KEY) throw new Error('Missing Gemini API key');
  return enqueueGemini(async () => {
    let lastError: any;
    for (let m = 0; m < models.length; m++) {
      const model = models[m];
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const response = await genAI.models.generateContent({ model, contents });
          return response;
        } catch (err: any) {
          lastError = err;
          const status = err?.error?.status;
          const code = err?.error?.code;

          const is429 =
            status === 'RESOURCE_EXHAUSTED' ||
            code === 429 ||
            String(err?.message || '').toLowerCase().includes('too many requests');

          // If model not found / 404, try next model
          if (status === 'NOT_FOUND' || code === 404) break;

          const is503 = status === 'UNAVAILABLE' || code === 503;
          if (!is503 && !is429) break;

          const backoff = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 250, 8000);
          await sleep(backoff);
        }
      }
    }
    throw lastError;
  });
}

function safeParseIntent(text: string): GeminiIntent {
  try {
    const obj = JSON.parse(text);
    if (obj?.type === 'recommend' || obj?.type === 'chat') return obj;
  } catch {}
  return { type: 'chat' };
}

// ---------------- INTENT ----------------

export async function interpretWithGemini(input: string): Promise<GeminiIntent> {
  const contents = `You are classifying a user's message in a BL (Boys' Love) chat assistant.

Return only JSON with fields:
- type: 'recommend' or 'chat'
- query: string (only if type='recommend')

Rules:
- Use type='recommend' ONLY if the user is explicitly asking for suggestions/recommendations.
- Use type='chat' otherwise.

User: ${input}`;

  const response = await generateWithRetry(contents);
  const text = extractResponseText(response);
  return safeParseIntent(text);
}

// ---------------- CHAT ----------------

export async function answerWithGemini(input: string, context?: string): Promise<string> {
  const prompt = `You are a friendly, conversational BL (Boys' Love) and LGBTQ+ drama assistant.

Style rules:
- Keep it concise (aim ~60-120 words).
- No markdown, no emojis, no hashtags.
- No filler like "Sure!" / "Of course!" / "Great question".
- Use at most 2 short paragraphs.

${context ? `Conversation so far:\n${context}\n\n` : ''}User: ${input}`;

  const response = await generateWithRetry(prompt);
  return extractResponseText(response) || '';
}

// ---------------- RECOMMEND ----------------

function extractJsonObject(text: string): any | null {
  if (!text) return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

export async function recommendTitlesWithGemini(input: string, context?: string): Promise<{ message: string; titles: GeminiTitleRec[] }> {
  const prompt = `You are a BL (Boys' Love) and LGBTQ+ drama recommendation assistant.

Task:
- Recommend 5-8 gay/BL shows that match.
- Prefer well-known, searchable titles.

Return ONLY JSON:
{
  "message": string,
  "titles": [
    { "title": string, "country": string?, "year": number? }
  ]
}

${context ? `Conversation context:\n${context}\n\n` : ''}User request: ${input}`;

  const response = await generateWithRetry(prompt);
  const text = extractResponseText(response);
  const obj = extractJsonObject(text);
  if (!obj || typeof obj !== 'object') return { message: '', titles: [] };

  const titlesRaw = Array.isArray(obj.titles) ? obj.titles : [];
  const titles: GeminiTitleRec[] = titlesRaw
    .map((t: any) => ({
      title: typeof t?.title === 'string' ? t.title : '',
      country: typeof t?.country === 'string' ? t.country : undefined,
      year: typeof t?.year === 'number' ? t.year : undefined,
    }))
    .filter((t: GeminiTitleRec) => !!t.title.trim());

  return { message: typeof obj.message === 'string' ? obj.message : '', titles };
}
