import { apiRequest } from './client';

export type ReadingProgress = {
  _id: string;
  user: string;
  work: any;
  lastChapterNumber: number;
  pct: number;
  createdAt: string;
  updatedAt: string;
};

export async function upsertReadingProgress(body: { workId: string; chapterNumber: number; pct?: number }) {
  return apiRequest<{ ok: true; progress: ReadingProgress }>(`/reading-progress`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function getMyReadingProgressForWork(workId: string) {
  return apiRequest<{ ok: true; progress: ReadingProgress | null }>(`/reading-progress/${workId}`);
}

export async function listCurrentlyReading(limit = 20) {
  return apiRequest<{ ok: true; items: ReadingProgress[] }>(
    `/reading-progress/currently-reading?limit=${encodeURIComponent(String(limit))}`
  );
}
