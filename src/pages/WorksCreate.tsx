import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bold,
  BookOpen,
  Check,
  Clock,
  Eye,
  Heading2,
  Image as ImageIcon,
  Italic,
  Minus,
  PenTool,
  Plus,
  Quote,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import Layout from '../components/Layout';
import StoryProse from '../components/StoryProse';
import { addChapter, createWork, uploadWorkCover, type CreateWorkInput } from '../api/works';
import { resolveMediaUrl } from '../utils/media';
import { Button, Input, Select, Textarea } from '../components/ui';

type RatingOption = {
  value: 'general' | 'teen' | 'mature' | 'explicit' | 'notrated';
  label: string;
  desc: string;
};

type DraftChapter = {
  id: string;
  title: string;
  content: string;
};

type WorkDraftPayload = {
  step: 1 | 2 | 3;
  title: string;
  summary: string;
  rating: RatingOption['value'];
  language: string;
  completionStatus: 'in_progress' | 'complete';
  chaptersTotal: number | '';
  coverImage: string;
  fandoms: string[];
  relationships: string[];
  characters: string[];
  tags: string[];
  warnings: string[];
  chapters: DraftChapter[];
  activeChapterIdx: number;
  savedAt: string;
};

const DRAFT_STORAGE_KEY = 'blverse_work_draft_v1';

const RATINGS: RatingOption[] = [
  { value: 'general', label: 'General Audiences', desc: 'Suitable for all readers' },
  { value: 'teen', label: 'Teen And Up', desc: 'Mild themes or language' },
  { value: 'mature', label: 'Mature', desc: 'Adult or intense themes' },
  { value: 'explicit', label: 'Explicit', desc: 'Explicit content' },
  { value: 'notrated', label: 'Not Rated', desc: 'Author chooses not to rate' },
];

function createEmptyChapter(num: number): DraftChapter {
  return {
    id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: num === 1 ? '' : `Chapter ${num}`,
    content: '',
  };
}

function countWords(text: string): number {
  const clean = text.trim();
  return clean ? clean.split(/\s+/).filter(Boolean).length : 0;
}

function TagField({
  label,
  placeholder,
  values,
  inputValue,
  onInputChange,
  onAdd,
  onRemove,
}: {
  label: string;
  placeholder: string;
  values: string[];
  inputValue: string;
  onInputChange: (v: string) => void;
  onAdd: () => void;
  onRemove: (idx: number) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-gray-800">
        {label}
      </label>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v, i) => (
            <span
              key={`${v}-${i}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-tint text-rose text-xs font-medium border border-rose/20"
            >
              {v}
              <button
                type="button"
                onClick={() => onRemove(i)}
                aria-label={`Remove ${v}`}
                className="hover:text-gray-900"
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              onAdd();
            }
          }}
          placeholder={placeholder}
          className="flex-1 min-h-[44px] px-3.5 py-2 text-base rounded-lg border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 focus:border-rose"
        />
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>
          Add
        </Button>
      </div>
    </div>
  );
}

export default function WorksCreate() {
  const navigate = useNavigate();
  const editorRef = useRef<HTMLTextAreaElement | null>(null);

  const initialDraft = useMemo<WorkDraftPayload | null>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as WorkDraftPayload;
    } catch {
      return null;
    }
  }, []);

  const [step, setStep] = useState<1 | 2 | 3>(initialDraft?.step || 1);
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');

  const [title, setTitle] = useState(initialDraft?.title || '');
  const [summary, setSummary] = useState(initialDraft?.summary || '');
  const [rating, setRating] = useState<RatingOption['value']>(initialDraft?.rating || 'general');
  const [language, setLanguage] = useState(initialDraft?.language || 'English');
  const [completionStatus, setCompletionStatus] = useState<'in_progress' | 'complete'>(
    initialDraft?.completionStatus || 'in_progress'
  );
  const [chaptersTotal, setChaptersTotal] = useState<number | ''>(
    initialDraft?.chaptersTotal ?? ''
  );
  const [coverImage, setCoverImage] = useState(initialDraft?.coverImage || '');
  const [coverUploading, setCoverUploading] = useState(false);

  const [fandoms, setFandoms] = useState<string[]>(initialDraft?.fandoms || []);
  const [fandomInput, setFandomInput] = useState('');
  const [relationships, setRelationships] = useState<string[]>(
    initialDraft?.relationships || []
  );
  const [relationshipInput, setRelationshipInput] = useState('');
  const [characters, setCharacters] = useState<string[]>(initialDraft?.characters || []);
  const [characterInput, setCharacterInput] = useState('');
  const [tags, setTags] = useState<string[]>(initialDraft?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [warnings, setWarnings] = useState<string[]>(initialDraft?.warnings || []);
  const [warningInput, setWarningInput] = useState('');

  const [chapters, setChapters] = useState<DraftChapter[]>(() =>
    initialDraft?.chapters && initialDraft.chapters.length > 0
      ? initialDraft.chapters
      : [createEmptyChapter(1)]
  );
  const [activeChapterIdx, setActiveChapterIdx] = useState(() => {
    const idx = initialDraft?.activeChapterIdx || 0;
    const len = initialDraft?.chapters?.length || 1;
    return idx >= 0 && idx < len ? idx : 0;
  });

  const [lastSavedAt, setLastSavedAt] = useState<string | null>(initialDraft?.savedAt || null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coverInputId = useId();

  const currentChapter = chapters[activeChapterIdx] || chapters[0];
  const chapterWordCount = useMemo(
    () => countWords(currentChapter?.content || ''),
    [currentChapter?.content]
  );
  const totalWordCount = useMemo(
    () => chapters.reduce((acc, ch) => acc + countWords(ch.content), 0),
    [chapters]
  );
  const readingTime = useMemo(
    () => Math.max(1, Math.ceil(chapterWordCount / 225)),
    [chapterWordCount]
  );

  // Auto-save draft to localStorage cleanly
  useEffect(() => {
    const hasAnyContent =
      title.trim() ||
      summary.trim() ||
      coverImage ||
      fandoms.length > 0 ||
      relationships.length > 0 ||
      tags.length > 0 ||
      chapters.some((c) => c.title.trim() || c.content.trim());

    if (!hasAnyContent) return;

    const timer = window.setTimeout(() => {
      try {
        const now = new Date().toISOString();
        const payload: WorkDraftPayload = {
          step,
          title,
          summary,
          rating,
          language,
          completionStatus,
          chaptersTotal,
          coverImage,
          fandoms,
          relationships,
          characters,
          tags,
          warnings,
          chapters,
          activeChapterIdx,
          savedAt: now,
        };
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
        setLastSavedAt(now);
      } catch {
        // Ignore quota errors
      }
    }, 550);

    return () => window.clearTimeout(timer);
  }, [
    step,
    title,
    summary,
    rating,
    language,
    completionStatus,
    chaptersTotal,
    coverImage,
    fandoms,
    relationships,
    characters,
    tags,
    warnings,
    chapters,
    activeChapterIdx,
  ]);

  const handleResetDraft = () => {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {}
    setStep(1);
    setTitle('');
    setSummary('');
    setRating('general');
    setLanguage('English');
    setCompletionStatus('in_progress');
    setChaptersTotal('');
    setCoverImage('');
    setFandoms([]);
    setRelationships([]);
    setCharacters([]);
    setTags([]);
    setWarnings([]);
    setChapters([createEmptyChapter(1)]);
    setActiveChapterIdx(0);
    setLastSavedAt(null);
    setError(null);
  };

  const updateCurrentChapter = (patch: Partial<Pick<DraftChapter, 'title' | 'content'>>) => {
    setChapters((prev) =>
      prev.map((ch, idx) => (idx === activeChapterIdx ? { ...ch, ...patch } : ch))
    );
  };

  const applyFormat = (kind: 'bold' | 'italic' | 'quote' | 'heading' | 'break') => {
    const el = editorRef.current;
    const text = currentChapter?.content || '';
    if (!el) return;

    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const selected = text.slice(start, end);

    let replacement = '';
    let cursorOffset = 0;

    if (kind === 'bold') {
      const inner = selected || 'bold text';
      replacement = `**${inner}**`;
      cursorOffset = selected ? replacement.length : 2;
    } else if (kind === 'italic') {
      const inner = selected || 'italic text';
      replacement = `*${inner}*`;
      cursorOffset = selected ? replacement.length : 1;
    } else if (kind === 'quote') {
      const inner = selected || 'Quoted dialogue or thought';
      const lines = inner
        .split('\n')
        .map((l) => `> ${l}`)
        .join('\n');
      replacement = `${start > 0 && text[start - 1] !== '\n' ? '\n\n' : ''}${lines}\n\n`;
      cursorOffset = replacement.length;
    } else if (kind === 'heading') {
      const inner = selected || 'Section Heading';
      replacement = `${start > 0 && text[start - 1] !== '\n' ? '\n\n' : ''}## ${inner}\n\n`;
      cursorOffset = replacement.length;
    } else {
      replacement = `${start > 0 && text[start - 1] !== '\n' ? '\n\n' : ''}---\n\n`;
      cursorOffset = replacement.length;
    }

    const nextText = text.slice(0, start) + replacement + text.slice(end);
    updateCurrentChapter({ content: nextText });

    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + cursorOffset;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleAddChapterTab = () => {
    const nextNum = chapters.length + 1;
    const newCh = createEmptyChapter(nextNum);
    setChapters((prev) => [...prev, newCh]);
    setActiveChapterIdx(chapters.length);
    setActiveTab('write');
  };

  const handleRemoveChapterTab = (idx: number) => {
    if (chapters.length <= 1) return;
    setChapters((prev) => prev.filter((_, i) => i !== idx));
    setActiveChapterIdx((cur) => {
      if (cur === idx) return Math.max(0, idx - 1);
      if (cur > idx) return cur - 1;
      return cur;
    });
  };

  const addTag = (
    input: string,
    setInput: React.Dispatch<React.SetStateAction<string>>,
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    const val = input.trim().replace(/^,+|,+$/g, '');
    if (!val) return;
    const items = val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const unique = items.filter((item) => !list.includes(item));
    if (unique.length) setList([...list, ...unique]);
    setInput('');
  };

  const removeTag = (
    index: number,
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setList(list.filter((_, i) => i !== index));
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setCoverUploading(true);
      setError(null);
      const res = await uploadWorkCover(file);
      setCoverImage(res.url);
    } catch (err: any) {
      setError(err?.message || 'Failed to upload cover image.');
    } finally {
      setCoverUploading(false);
    }
  };

  const handlePublish = async () => {
    if (!title.trim()) {
      setError('Story title is required.');
      setStep(1);
      return;
    }

    const nonEmptyChapters = chapters.filter((c) => c.content.trim().length > 0);
    if (nonEmptyChapters.length === 0) {
      setError('Write at least a few words in Chapter 1 before publishing.');
      setStep(3);
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const plannedTotal = chaptersTotal
        ? Math.max(Number(chaptersTotal), nonEmptyChapters.length)
        : nonEmptyChapters.length;

      const workInput: CreateWorkInput = {
        title: title.trim(),
        summary: summary.trim(),
        rating,
        language,
        completionStatus,
        chaptersTotal: plannedTotal,
        coverImage: coverImage || undefined,
        fandoms,
        relationships,
        characters,
        tags,
        warnings,
      };

      const created = await createWork(workInput);

      for (let i = 0; i < nonEmptyChapters.length; i++) {
        const ch = nonEmptyChapters[i];
        await addChapter(created._id, {
          number: i + 1,
          title: ch.title.trim() || `Chapter ${i + 1}`,
          content: ch.content.trim(),
          words: countWords(ch.content),
          chaptersTotal: plannedTotal,
        });
      }

      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {}

      navigate(`/works/${created._id}`);
    } catch (err: any) {
      console.error('Publish error:', err);
      setError(err?.message || 'Failed to publish story. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto pb-14 space-y-6">
        {/* Clean Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Write a Story</h1>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-gray-600">
              <span>Add story details, tags, and draft your chapters.</span>
              {lastSavedAt && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                  <Check size={12} className="text-rose" />
                  Draft saved {new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lastSavedAt && (
              <Button variant="ghost" size="sm" onClick={handleResetDraft} title="Clear local draft">
                <RotateCcw size={14} />
                Clear draft
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => navigate('/works')}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handlePublish} disabled={submitting}>
              <BookOpen size={15} />
              {submitting ? 'Publishing...' : 'Publish'}
            </Button>
          </div>
        </header>

        {/* Step Navigation */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { num: 1, label: '1. Story Details' },
            { num: 2, label: '2. Tags & Tropes' },
            { num: 3, label: `3. Chapters (${chapters.length})` },
          ].map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num as 1 | 2 | 3)}
                className={`min-h-[44px] px-3 py-2 rounded-lg border text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-rose-tint text-rose border-rose font-semibold'
                    : done
                    ? 'bg-gray-50 text-gray-900 border-gray-300'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {done && <Check size={14} className="text-rose" />}
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-rose-tint border border-rose/30 text-rose text-sm font-medium flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={17} className="shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Step 1: Details */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-5">
              <Input
                label="Story title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Under the Neon Moonlight"
                required
              />

              {/* Cover Upload */}
              <div className="space-y-2">
                <span className="block text-sm font-medium text-gray-800">Cover image</span>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-lg border border-gray-200 bg-gray-50">
                  <div className="w-24 aspect-[2/3] rounded-lg bg-white border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                    {coverImage ? (
                      <img
                        src={resolveMediaUrl(coverImage)}
                        alt="Story cover preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon size={24} className="text-gray-400" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs text-gray-600">
                      Recommended 2:3 portrait artwork.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <label
                        htmlFor={coverInputId}
                        className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-gray-300 bg-white text-sm font-medium text-gray-800 hover:bg-gray-100 cursor-pointer"
                      >
                        <Upload size={15} />
                        {coverUploading
                          ? 'Uploading...'
                          : coverImage
                          ? 'Change cover'
                          : 'Upload cover'}
                        <input
                          id={coverInputId}
                          type="file"
                          accept="image/*"
                          onChange={handleCoverUpload}
                          disabled={coverUploading}
                          className="sr-only"
                        />
                      </label>
                      {coverImage && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCoverImage('')}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <Textarea
                label="Summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                rows={4}
                placeholder="Share a brief teaser or description of your story..."
              />

              <div className="space-y-2">
                <span className="block text-sm font-medium text-gray-800">Content rating</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {RATINGS.map((r) => {
                    const selected = rating === r.value;
                    return (
                      <button
                        type="button"
                        key={r.value}
                        aria-pressed={selected}
                        onClick={() => setRating(r.value)}
                        className={`min-h-[44px] p-3 rounded-lg border text-left transition-colors ${
                          selected
                            ? 'bg-rose-tint border-rose text-rose'
                            : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-800'
                        }`}
                      >
                        <div className="font-semibold text-sm">{r.label}</div>
                        <div className="text-xs text-gray-600 mt-0.5">{r.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-200">
                <Select
                  label="Status"
                  value={completionStatus}
                  onChange={(e) => setCompletionStatus(e.target.value as 'in_progress' | 'complete')}
                >
                  <option value="in_progress">In Progress</option>
                  <option value="complete">Complete</option>
                </Select>

                <Input
                  label="Language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                />

                <Input
                  label="Planned chapters"
                  type="number"
                  min={1}
                  placeholder="Optional"
                  value={chaptersTotal}
                  onChange={(e) => setChaptersTotal(e.target.value ? Number(e.target.value) : '')}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setStep(2)}>
                Next: Tags &amp; Tropes <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Tags */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Tags &amp; Categorization</h2>
                <p className="text-sm text-gray-600">
                  Press Enter or comma after typing each tag.
                </p>
              </div>

              <TagField
                label="Fandoms / Series"
                placeholder="e.g. KinnPorsche, Semantic Error"
                values={fandoms}
                inputValue={fandomInput}
                onInputChange={setFandomInput}
                onAdd={() => addTag(fandomInput, setFandomInput, fandoms, setFandoms)}
                onRemove={(i) => removeTag(i, fandoms, setFandoms)}
              />

              <TagField
                label="Relationships / Ships"
                placeholder="e.g. Kinn/Porsche, Sangwoo/Jaeyoung"
                values={relationships}
                inputValue={relationshipInput}
                onInputChange={setRelationshipInput}
                onAdd={() =>
                  addTag(relationshipInput, setRelationshipInput, relationships, setRelationships)
                }
                onRemove={(i) => removeTag(i, relationships, setRelationships)}
              />

              <TagField
                label="Characters"
                placeholder="e.g. Porsche, Chu Sangwoo"
                values={characters}
                inputValue={characterInput}
                onInputChange={setCharacterInput}
                onAdd={() => addTag(characterInput, setCharacterInput, characters, setCharacters)}
                onRemove={(i) => removeTag(i, characters, setCharacters)}
              />

              <TagField
                label="Tropes & Tags"
                placeholder="e.g. Enemies to Lovers, Slow Burn, Fluff"
                values={tags}
                inputValue={tagInput}
                onInputChange={setTagInput}
                onAdd={() => addTag(tagInput, setTagInput, tags, setTags)}
                onRemove={(i) => removeTag(i, tags, setTags)}
              />

              <TagField
                label="Content Warnings (optional)"
                placeholder="e.g. Angst, Spoilers"
                values={warnings}
                inputValue={warningInput}
                onInputChange={setWarningInput}
                onAdd={() => addTag(warningInput, setWarningInput, warnings, setWarnings)}
                onRemove={(i) => removeTag(i, warnings, setWarnings)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft size={16} /> Back
              </Button>
              <Button variant="primary" onClick={() => setStep(3)}>
                Next: Write Chapters <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Multi-chapter Writer with Formatting Toolbar & Sidebar */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-[220px_1fr] gap-5 items-start">
              {/* Chapter Sidebar */}
              <aside className="bg-white border border-gray-200 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between px-1 pb-2 border-b border-gray-200">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Chapters ({chapters.length})
                  </span>
                  <span className="text-xs text-gray-500 tabular-nums">
                    {totalWordCount.toLocaleString()} w
                  </span>
                </div>

                <div className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0">
                  {chapters.map((ch, idx) => {
                    const isActive = idx === activeChapterIdx;
                    const wc = countWords(ch.content);
                    return (
                      <div
                        key={ch.id}
                        className={`flex items-center justify-between gap-1 rounded-lg border px-2.5 py-2 shrink-0 md:shrink transition-colors ${
                          isActive
                            ? 'bg-rose-tint border-rose text-rose'
                            : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveChapterIdx(idx)}
                          className="text-left min-w-0 flex-1"
                        >
                          <div className="text-sm font-semibold truncate">
                            {ch.title.trim() || `Chapter ${idx + 1}`}
                          </div>
                          <div className="text-xs opacity-75 tabular-nums">
                            {wc.toLocaleString()} words
                          </div>
                        </button>
                        {chapters.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveChapterTab(idx)}
                            aria-label={`Remove Chapter ${idx + 1}`}
                            className="p-1.5 rounded hover:bg-white/70 text-gray-500 hover:text-red-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddChapterTab}
                  className="w-full"
                >
                  <Plus size={15} />
                  Add Chapter
                </Button>
              </aside>

              {/* Editor Panel */}
              <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('write')}
                      className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border ${
                        activeTab === 'write'
                          ? 'bg-rose-tint text-rose border-rose font-semibold'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <PenTool size={15} /> Write
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('preview')}
                      className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border ${
                        activeTab === 'preview'
                          ? 'bg-rose-tint text-rose border-rose font-semibold'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <Eye size={15} /> Preview
                    </button>
                  </div>

                  <div className="flex items-center gap-4 text-xs sm:text-sm text-gray-600 tabular-nums">
                    <span>{chapterWordCount.toLocaleString()} words</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={14} /> ~{readingTime} min read
                    </span>
                  </div>
                </div>

                {activeTab === 'write' ? (
                  <div className="space-y-4">
                    <Input
                      label={`Chapter ${activeChapterIdx + 1} title (optional)`}
                      value={currentChapter?.title || ''}
                      onChange={(e) => updateCurrentChapter({ title: e.target.value })}
                      placeholder={`e.g. Chapter ${activeChapterIdx + 1}: First Meeting`}
                    />

                    {/* Formatting Toolbar */}
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-gray-800">Chapter content</span>
                        <div className="flex flex-wrap items-center gap-1 bg-gray-50 border border-gray-200 rounded-lg p-1">
                          <button
                            type="button"
                            onClick={() => applyFormat('bold')}
                            title="Bold (**text**)"
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded hover:bg-white text-gray-700"
                          >
                            <Bold size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFormat('italic')}
                            title="Italic (*text*)"
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded hover:bg-white text-gray-700"
                          >
                            <Italic size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFormat('heading')}
                            title="Section heading (## Heading)"
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded hover:bg-white text-gray-700"
                          >
                            <Heading2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFormat('quote')}
                            title="Quote block (> Quote)"
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded hover:bg-white text-gray-700"
                          >
                            <Quote size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFormat('break')}
                            title="Scene break (---)"
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded hover:bg-white text-gray-700"
                          >
                            <Minus size={15} />
                          </button>
                        </div>
                      </div>

                      <textarea
                        ref={editorRef}
                        required
                        value={currentChapter?.content || ''}
                        onChange={(e) => updateCurrentChapter({ content: e.target.value })}
                        rows={18}
                        placeholder="Start writing your chapter... Use **bold**, *italic*, > quotes, or --- for scene breaks."
                        className="w-full px-4 py-3 text-base rounded-lg border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 focus:border-rose leading-relaxed resize-y"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="max-w-xl mx-auto py-4 space-y-6">
                    <div className="border-b border-gray-200 pb-4 text-center space-y-1">
                      <h2 className="text-2xl font-bold text-gray-900">
                        {title || 'Untitled Story'}
                      </h2>
                      <p className="text-base font-medium text-gray-600">
                        {currentChapter?.title.trim() || `Chapter ${activeChapterIdx + 1}`}
                      </p>
                    </div>

                    {currentChapter?.content.trim() ? (
                      <div className="text-base sm:text-lg text-gray-900 leading-relaxed">
                        <StoryProse content={currentChapter.content} />
                      </div>
                    ) : (
                      <p className="text-center py-10 text-gray-500">
                        Write your chapter in the Write tab to preview formatted text here.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft size={16} /> Back
              </Button>
              <Button variant="primary" onClick={handlePublish} disabled={submitting}>
                {submitting ? 'Publishing...' : `Publish Story (${chapters.filter((c) => c.content.trim()).length} parts)`}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
