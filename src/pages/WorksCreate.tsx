import React, { useState } from 'react';
import Layout from '../components/Layout';
import { createWork, addChapter, type CreateWorkInput, uploadWorkCover } from '../api/works';
import { API_ORIGIN } from '../api/client';
import { useNavigate } from 'react-router-dom';

export default function WorksCreate() {
  const navigate = useNavigate();

  const [creating, setCreating] = useState(false);
  const [workId, setWorkId] = useState<string | null>(null);

  const [meta, setMeta] = useState<CreateWorkInput>({
    title: '',
    summary: '',
    rating: 'notrated',
    warnings: '',
    fandoms: '',
    relationships: '',
    characters: '',
    tags: '',
    language: 'English',
    completionStatus: 'in_progress',
    chaptersTotal: 0,
    coverImage: '',
  });

  const [coverUploading, setCoverUploading] = useState(false);

  const [chapter, setChapter] = useState({
    number: 1,
    title: '',
    content: '',
    words: '' as number | string,
  });

  const onCreateWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meta.title.trim()) return;
    try {
      setCreating(true);
      const payload: CreateWorkInput = {
        ...meta,
        warnings: (meta.warnings as unknown as string) || '',
        fandoms: (meta.fandoms as unknown as string) || '',
        relationships: (meta.relationships as unknown as string) || '',
        characters: (meta.characters as unknown as string) || '',
        tags: (meta.tags as unknown as string) || '',
      };
      const w = await createWork(payload);
      setWorkId(w._id);
      // Keep user on page to add the first chapter
    } catch (err) {
      console.error(err);
      alert((err as Error).message || 'Failed to create work');
    } finally {
      setCreating(false);
    }
  };

  const onSelectCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setCoverUploading(true);
      const res = await uploadWorkCover(file);
      setMeta((m) => ({ ...m, coverImage: res.url }));
    } catch (err) {
      console.error(err);
      alert((err as Error).message || 'Failed to upload cover');
    } finally {
      setCoverUploading(false);
    }
  };

  const onAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workId) return;
    try {
      setCreating(true);
      const num = Number(chapter.number) || 1;
      const words = chapter.words ? Number(chapter.words) : undefined;
      await addChapter(workId, { number: num, title: chapter.title, content: chapter.content, words, chaptersTotal: meta.chaptersTotal });
      navigate(`/works/${workId}/chapters/${num}`);
    } catch (err) {
      console.error(err);
      alert((err as Error).message || 'Failed to add chapter');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto py-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Create a Work</h1>

        <form onSubmit={onCreateWork} className="border rounded-lg p-5 bg-white shadow-sm">
          <div className="grid gap-3">
            <div>
              <label className="block text-sm text-gray-700 mb-1">Title</label>
              <input className="w-full border rounded p-2" value={meta.title} onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Cover Image</label>
              <div className="flex items-center gap-4">
                {meta.coverImage ? (
                  <img src={`${API_ORIGIN}${meta.coverImage}`} alt="Cover" className="h-24 w-16 object-cover rounded border" />
                ) : (
                  <div className="h-24 w-16 bg-gray-100 border rounded flex items-center justify-center text-xs text-gray-500">
                    No cover
                  </div>
                )}
                <div>
                  <input type="file" accept="image/*" onChange={onSelectCover} />
                  {coverUploading && <div className="text-xs text-gray-500 mt-1">Uploading…</div>}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Summary</label>
              <textarea className="w-full border rounded p-2 min-h-[120px]" value={meta.summary} onChange={(e) => setMeta((m) => ({ ...m, summary: e.target.value }))} />
            </div>
            <div className="grid md:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm text-gray-700 mb-1">Rating</label>
                <select className="w-full border rounded p-2" value={meta.rating} onChange={(e) => setMeta((m) => ({ ...m, rating: e.target.value as any }))}>
                  <option value="notrated">Not Rated</option>
                  <option value="general">General</option>
                  <option value="teen">Teen</option>
                  <option value="mature">Mature</option>
                  <option value="explicit">Explicit</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Status</label>
                <select className="w-full border rounded p-2" value={meta.completionStatus} onChange={(e) => setMeta((m) => ({ ...m, completionStatus: e.target.value as any }))}>
                  <option value="in_progress">In Progress</option>
                  <option value="complete">Complete</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Language</label>
                <input className="w-full border rounded p-2" value={meta.language} onChange={(e) => setMeta((m) => ({ ...m, language: e.target.value }))} />
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-700 mb-1">Fandoms (comma separated)</label>
                <input className="w-full border rounded p-2" value={meta.fandoms as any} onChange={(e) => setMeta((m) => ({ ...m, fandoms: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Relationships (comma separated)</label>
                <input className="w-full border rounded p-2" value={meta.relationships as any} onChange={(e) => setMeta((m) => ({ ...m, relationships: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Characters (comma separated)</label>
                <input className="w-full border rounded p-2" value={meta.characters as any} onChange={(e) => setMeta((m) => ({ ...m, characters: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Tags (comma separated)</label>
                <input className="w-full border rounded p-2" value={meta.tags as any} onChange={(e) => setMeta((m) => ({ ...m, tags: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Warnings (comma separated)</label>
                <input className="w-full border rounded p-2" value={meta.warnings as any} onChange={(e) => setMeta((m) => ({ ...m, warnings: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Total Chapters (optional)</label>
                <input type="number" className="w-full border rounded p-2" value={meta.chaptersTotal || 0} onChange={(e) => setMeta((m) => ({ ...m, chaptersTotal: Number(e.target.value || 0) }))} />
              </div>
            </div>
            <div>
              <button className="px-4 py-2 bg-gray-900 text-white rounded" disabled={creating}>
                {workId ? 'Work Created' : 'Create Work'}
              </button>
            </div>
          </div>
        </form>

        <div className="mt-6" />

        <form onSubmit={onAddChapter} className="border rounded-lg p-5 bg-white shadow-sm">
          <div className="mb-3 text-xl font-semibold">Add First Chapter</div>
          {!workId && (
            <div className="text-sm text-gray-600 mb-3">Create your work above first.</div>
          )}
          <div className="grid gap-3">
            <div className="grid md:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm text-gray-700 mb-1">Chapter Number</label>
                <input type="number" className="w-full border rounded p-2" value={chapter.number} onChange={(e) => setChapter((c) => ({ ...c, number: Number(e.target.value || 1) }))} />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm text-gray-700 mb-1">Chapter Title</label>
                <input className="w-full border rounded p-2" value={chapter.title} onChange={(e) => setChapter((c) => ({ ...c, title: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Content</label>
              <textarea className="w-full border rounded p-2 min-h-[200px]" value={chapter.content} onChange={(e) => setChapter((c) => ({ ...c, content: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Word Count (optional)</label>
              <input type="number" className="w-full border rounded p-2" value={chapter.words as any} onChange={(e) => setChapter((c) => ({ ...c, words: e.target.value }))} />
            </div>
            <div>
              <button className="px-4 py-2 bg-gray-900 text-white rounded" disabled={!workId || creating}>
                Add Chapter
              </button>
            </div>
          </div>
        </form>
      </div>
    </Layout>
  );
}
