import { apiRequest, ApiError } from './client';

export type Work = {
  _id: string;
  author: { _id: string; username: string };
  title: string;
  coverImage?: string;
  summary: string;
  rating: 'general' | 'teen' | 'mature' | 'explicit' | 'notrated';
  warnings: string[];
  fandoms: string[];
  relationships: string[];
  characters: string[];
  tags: string[];
  language: string;
  completionStatus: 'complete' | 'in_progress';
  words: number;
  chaptersCount: number;
  chaptersTotal: number;
  kudosCount: number;
  bookmarksCount: number;
  hitsCount: number;
  createdAt: string;
  updatedAt: string;
};

export type WorkChapter = {
  _id: string;
  work: string;
  number: number;
  title: string;
  content: string;
  words: number;
  createdAt: string;
  updatedAt: string;
};

export type ListParams = {
  page?: number;
  limit?: number;
  sort?: 'updated' | 'posted' | 'words' | 'kudos' | 'hits' | 'bookmarks';
  rating?: string;
  language?: string;
  status?: 'complete' | 'in_progress';
  wordsMin?: number;
  wordsMax?: number;
  tags?: string | string[];
  includeTags?: string | string[];
  excludeTags?: string | string[];
  fandom?: string | string[];
  relationship?: string | string[];
  character?: string | string[];
};

export async function listWorks(params: ListParams) {
  const q = new URLSearchParams();
  if (params.page) q.set('page', String(params.page));
  if (params.limit) q.set('limit', String(params.limit));
  if (params.sort) q.set('sort', params.sort);
  if (params.rating) q.set('rating', params.rating);
  if (params.language) q.set('language', params.language);
  if (params.status) q.set('status', params.status);
  if (params.wordsMin !== undefined) q.set('wordsMin', String(params.wordsMin));
  if (params.wordsMax !== undefined) q.set('wordsMax', String(params.wordsMax));
  const setMulti = (key: string, val?: string | string[]) => {
    if (val === undefined) return;
    const arr = Array.isArray(val) ? val : String(val).split(',');
    for (const v of arr) q.append(key, v);
  };
  setMulti('tags', params.tags);
  setMulti('includeTags', params.includeTags);
  setMulti('excludeTags', params.excludeTags);
  setMulti('fandom', params.fandom);
  setMulti('relationship', params.relationship);
  setMulti('character', params.character);
  return apiRequest<{ items: Work[]; total: number; page: number; pages: number }>(`/works?${q.toString()}`);
}

export async function getWork(workId: string) {
  return apiRequest<Work>(`/works/${workId}`);
}

export async function getChapter(workId: string, number: number) {
  return apiRequest<WorkChapter>(`/works/${workId}/chapters/${number}`);
}

export async function giveKudos(workId: string) {
  return apiRequest<{ ok: true; alreadyGiven: boolean }>(`/works/${workId}/kudos`, { method: 'POST' });
}

export async function toggleBookmark(workId: string) {
  return apiRequest<{ ok: true; bookmarked: boolean }>(`/works/${workId}/bookmarks/toggle`, { method: 'POST' });
}

export type CreateWorkInput = {
  title: string;
  summary?: string;
  rating?: Work['rating'];
  warnings?: string[] | string;
  fandoms?: string[] | string;
  relationships?: string[] | string;
  characters?: string[] | string;
  tags?: string[] | string;
  language?: string;
  completionStatus?: Work['completionStatus'];
  chaptersTotal?: number;
  coverImage?: string;
};

export async function createWork(body: CreateWorkInput) {
  return apiRequest<Work>('/works', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export type AddChapterInput = {
  number: number;
  title?: string;
  content?: string;
  words?: number;
  chaptersTotal?: number;
};

export async function addChapter(workId: string, body: AddChapterInput) {
  return apiRequest<WorkChapter>(`/works/${workId}/chapters`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export type UpdateWorkInput = Partial<Omit<CreateWorkInput, 'coverImage'>> & {
  coverImage?: string | null;
};

export async function updateWork(workId: string, body: UpdateWorkInput) {
  try {
    return await apiRequest<Work>(`/works/${workId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      // Fallback: some backends use singular resource paths
      return await apiRequest<Work>(`/work/${workId}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
    }
    throw err;
  }
}

export async function deleteWork(workId: string) {
  try {
    return await apiRequest<{ ok: true }>(`/works/${workId}`, { method: 'DELETE' });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      // Fallback: some backends use singular resource paths
      return await apiRequest<{ ok: true }>(`/work/${workId}`, { method: 'DELETE' });
    }
    throw err;
  }
}

export type UpdateChapterInput = Partial<Pick<WorkChapter, 'title' | 'content' | 'words'>> & {
  renumberTo?: number;
};

export async function updateChapter(workId: string, number: number, body: UpdateChapterInput) {
  try {
    return await apiRequest<WorkChapter>(`/works/${workId}/chapters/${number}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      // Fallback to singular parent segment
      return await apiRequest<WorkChapter>(`/work/${workId}/chapters/${number}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
    }
    throw err;
  }
}

export async function deleteChapter(workId: string, number: number) {
  try {
    return await apiRequest<{ ok: true }>(`/works/${workId}/chapters/${number}`, { method: 'DELETE' });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return await apiRequest<{ ok: true }>(`/work/${workId}/chapters/${number}`, { method: 'DELETE' });
    }
    throw err;
  }
}

export type WorksFacets = {
  ratings: { _id: string; count: number }[];
  languages: { _id: string; count: number }[];
  fandoms: { _id: string; count: number }[];
  relationships: { _id: string; count: number }[];
  characters: { _id: string; count: number }[];
  tags: { _id: string; count: number }[];
};

export async function fetchWorksFacets(limit = 20) {
  return apiRequest<WorksFacets>(`/works/facets?limit=${encodeURIComponent(String(limit))}`);
}

export async function uploadWorkCover(file: File) {
  const form = new FormData();
  form.append('cover', file);
  return apiRequest<{ url: string }>(`/works/cover/upload`, {
    method: 'POST',
    body: form,
  });
}

export async function listChaptersMeta(workId: string) {
  return apiRequest<{ chapters: Array<Pick<WorkChapter, 'number' | 'title' | 'words' | 'createdAt' | 'updatedAt'>> }>(`/works/${workId}/chapters`);
}

export async function getEntireWork(workId: string) {
  return apiRequest<{ workId: string; chapters: WorkChapter[] }>(`/works/${workId}/chapters/all`);
}

// Record a lifetime-unique hit. The server should dedupe by (workId,userId) or (workId,anonId).
export async function recordHit(workId: string, anonId?: string) {
  return apiRequest<{ ok: true }>(`/works/${workId}/hit`, {
    method: 'POST',
    body: JSON.stringify(anonId ? { anonId } : {}),
  });
}

export type ParagraphReactionType = 'love' | 'swoon' | 'angst' | 'funny' | 'gasp';

export type ParagraphReactionMap = Record<
  string,
  { counts: Partial<Record<ParagraphReactionType, number>>; mine: ParagraphReactionType[] }
>;

export async function getParagraphReactions(workId: string, number: number) {
  return apiRequest<{ byParagraph: ParagraphReactionMap }>(
    `/works/${workId}/chapters/${number}/paragraph-reactions`
  );
}

export async function toggleParagraphReaction(
  workId: string,
  number: number,
  paragraphIndex: number,
  reactionType: ParagraphReactionType
) {
  return apiRequest<{
    ok: true;
    paragraphIndex: number;
    active: boolean;
    counts: Partial<Record<ParagraphReactionType, number>>;
    mine: ParagraphReactionType[];
  }>(`/works/${workId}/chapters/${number}/paragraph-reactions`, {
    method: 'POST',
    body: JSON.stringify({ paragraphIndex, reactionType }),
  });
}
