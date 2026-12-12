import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Image as ImageIcon,
  PenTool,
  Eye,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X,
  Upload,
  AlertCircle,
  Clock,
  Layers,
} from 'lucide-react';
import Layout from '../components/Layout';
import { createWork, addChapter, uploadWorkCover, type CreateWorkInput } from '../api/works';
import { resolveMediaUrl } from '../utils/media';

type RatingOption = {
  value: 'general' | 'teen' | 'mature' | 'explicit' | 'notrated';
  label: string;
  desc: string;
  color: string;
};

const RATINGS: RatingOption[] = [
  { value: 'general', label: 'General Audiences', desc: 'Suitable for all ages', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  { value: 'teen', label: 'Teen And Up', desc: 'May contain mild themes or language', color: 'bg-amber-100 text-amber-800 border-amber-300' },
  { value: 'mature', label: 'Mature', desc: 'Intense themes, explicit language or violence', color: 'bg-orange-100 text-orange-800 border-orange-300' },
  { value: 'explicit', label: 'Explicit', desc: 'Explicit sexual content or intense themes', color: 'bg-rose-100 text-rose-800 border-rose-300' },
  { value: 'notrated', label: 'Not Rated', desc: 'Author chooses not to rate', color: 'bg-gray-100 text-gray-800 border-gray-300' },
];

export default function WorksCreate() {
  const navigate = useNavigate();

  // Active step: 1 = Details, 2 = Tags, 3 = First Chapter
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');

  // Work Metadata
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [rating, setRating] = useState<RatingOption['value']>('general');
  const [language, setLanguage] = useState('English');
  const [completionStatus, setCompletionStatus] = useState<'in_progress' | 'complete'>('in_progress');
  const [chaptersTotal, setChaptersTotal] = useState<number | ''>('');
  const [coverImage, setCoverImage] = useState<string>('');
  const [coverUploading, setCoverUploading] = useState(false);

  // Tags & Categorization
  const [fandoms, setFandoms] = useState<string[]>([]);
  const [fandomInput, setFandomInput] = useState('');

  const [relationships, setRelationships] = useState<string[]>([]);
  const [relationshipInput, setRelationshipInput] = useState('');

  const [characters, setCharacters] = useState<string[]>([]);
  const [characterInput, setCharacterInput] = useState('');

  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  const [warnings, setWarnings] = useState<string[]>([]);
  const [warningInput, setWarningInput] = useState('');

  // Chapter 1
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterContent, setChapterContent] = useState('');

  // State
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live Metrics
  const wordCount = useMemo(() => {
    const text = chapterContent.trim();
    return text ? text.split(/\s+/).filter(Boolean).length : 0;
  }, [chapterContent]);

  const readingTime = useMemo(() => {
    return Math.max(1, Math.ceil(wordCount / 225));
  }, [wordCount]);

  // Tag list helper
  const addTag = (
    input: string,
    setInput: React.Dispatch<React.SetStateAction<string>>,
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    const val = input.trim().replace(/^,+|,+$/g, '');
    if (!val) return;
    const items = val.split(',').map((s) => s.trim()).filter(Boolean);
    const unique = items.filter((item) => !list.includes(item));
    if (unique.length) {
      setList([...list, ...unique]);
    }
    setInput('');
  };

  const removeTag = (index: number, list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>) => {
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
      setError(err?.message || 'Failed to upload cover image');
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
    if (!chapterContent.trim()) {
      setError('Please write at least a few words for Chapter 1.');
      setStep(3);
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      // 1. Create the work
      const workInput: CreateWorkInput = {
        title: title.trim(),
        summary: summary.trim(),
        rating,
        language,
        completionStatus,
        chaptersTotal: chaptersTotal ? Number(chaptersTotal) : undefined,
        coverImage: coverImage || undefined,
        fandoms,
        relationships,
        characters,
        tags,
        warnings,
      };

      const created = await createWork(workInput);

      // 2. Add first chapter
      await addChapter(created._id, {
        number: 1,
        title: chapterTitle.trim() || 'Chapter 1',
        content: chapterContent.trim(),
        words: wordCount,
        chaptersTotal: chaptersTotal ? Number(chaptersTotal) : undefined,
      });

      // 3. Navigate to reader
      navigate(`/works/${created._id}/chapters/1`);
    } catch (err: any) {
      console.error('Publish error:', err);
      setError(err?.message || 'Failed to publish story. Please check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto py-6 px-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-semibold mb-2">
              <Sparkles size={14} /> Author Studio
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-500 to-amber-500 bg-clip-text text-transparent">
              Create New Work
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Bring your BL story to life and share it with fans worldwide.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/fanfiction')}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-200 rounded-full transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handlePublish}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-purple-600 via-pink-500 to-rose-500 text-white font-semibold shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-60 disabled:hover:scale-100"
            >
              {submitting ? (
                <>
                  <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                  Publishing...
                </>
              ) : (
                <>
                  <BookOpen size={16} />
                  Publish Story
                </>
              )}
            </button>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { num: 1, title: 'Story Details', icon: BookOpen },
            { num: 2, title: 'Tags & Tropes', icon: Layers },
            { num: 3, title: 'Chapter 1 & Write', icon: PenTool },
          ].map((s) => {
            const Icon = s.icon;
            const active = step === s.num;
            const done = step > s.num;
            return (
              <button
                key={s.num}
                onClick={() => setStep(s.num as any)}
                className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-all text-left ${
                  active
                    ? 'bg-purple-50/80 border-purple-400 shadow-sm ring-2 ring-purple-400/20'
                    : done
                    ? 'bg-emerald-50/50 border-emerald-200 text-emerald-800'
                    : 'bg-white border-gray-100 text-gray-500 hover:border-gray-200'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                    active
                      ? 'bg-gradient-to-br from-purple-600 to-pink-500 text-white'
                      : done
                      ? 'bg-emerald-500 text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {done ? <CheckCircle2 size={16} /> : <Icon size={15} />}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{s.title}</div>
                  <div className="text-[10px] text-gray-400 truncate">Step {s.num} of 3</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Error notification */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
              <X size={16} />
            </button>
          </div>
        )}

        {/* STEP 1: Story Details */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-purple-50 space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Story Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Under the Neon Moonlight"
                  className="w-full px-4 py-3 text-lg font-medium rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent transition"
                  required
                />
              </div>

              {/* Cover Image Upload */}
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Cover Artwork</label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 p-4 rounded-2xl bg-gradient-to-r from-purple-50/50 via-pink-50/30 to-transparent border border-dashed border-purple-200">
                  <div className="w-24 h-36 rounded-xl bg-white border shadow-sm flex items-center justify-center overflow-hidden shrink-0 relative group">
                    {coverImage ? (
                      <>
                        <img
                          src={resolveMediaUrl(coverImage)}
                          alt="Cover preview"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setCoverImage('')}
                          className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                        >
                          <X size={20} />
                        </button>
                      </>
                    ) : (
                      <div className="text-center p-2 text-gray-400">
                        <ImageIcon size={24} className="mx-auto mb-1 opacity-50" />
                        <span className="text-[10px]">No cover</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs text-gray-600">
                      Upload high-res portrait art (recommended 2:3 ratio, e.g. 600x900px).
                    </p>
                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer shadow-sm transition">
                      <Upload size={14} />
                      {coverUploading ? 'Uploading...' : coverImage ? 'Change Image' : 'Select Artwork'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        disabled={coverUploading}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Summary / Hook
                </label>
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  rows={4}
                  placeholder="Hook your readers with a teaser, back-cover blurb, or quote from the story..."
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent text-sm leading-relaxed"
                />
              </div>

              {/* Content Rating */}
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-3">Content Rating</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {RATINGS.map((r) => {
                    const selected = rating === r.value;
                    return (
                      <button
                        type="button"
                        key={r.value}
                        onClick={() => setRating(r.value)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          selected
                            ? `${r.color} ring-2 ring-purple-400 shadow-sm`
                            : 'bg-white border-gray-200 hover:border-gray-300 text-gray-700'
                        }`}
                      >
                        <div className="font-bold text-xs">{r.label}</div>
                        <div className="text-[11px] opacity-75 mt-0.5">{r.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Publishing Meta Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-100">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Status</label>
                  <select
                    value={completionStatus}
                    onChange={(e) => setCompletionStatus(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  >
                    <option value="in_progress">In Progress (Ongoing)</option>
                    <option value="complete">Complete (Finished)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Language</label>
                  <input
                    type="text"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Planned Chapters (optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 10 (or leave blank)"
                    value={chaptersTotal}
                    onChange={(e) => setChaptersTotal(e.target.value ? Number(e.target.value) : '')}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-purple-600 text-white font-semibold hover:bg-purple-700 shadow-md transition"
              >
                Next: Tags & Tropes <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 2: Tags & Categorization */}
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-purple-50 space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Categorization & Tropes</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Type a tag and press <span className="font-semibold text-purple-600">Enter</span> or comma to add.
                </p>
              </div>

              {/* Fandoms */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-purple-800 mb-2">
                  Fandoms / Series
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {fandoms.map((f, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-medium"
                    >
                      {f}
                      <button type="button" onClick={() => removeTag(i, fandoms, setFandoms)}>
                        <X size={12} className="hover:text-purple-950" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={fandomInput}
                    onChange={(e) => setFandomInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag(fandomInput, setFandomInput, fandoms, setFandoms);
                      }
                    }}
                    placeholder="e.g. KinnPorsche, Semantic Error, Cherry Magic..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(fandomInput, setFandomInput, fandoms, setFandoms)}
                    className="px-4 py-2 rounded-xl bg-purple-50 text-purple-700 text-xs font-semibold hover:bg-purple-100"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Relationships / Ships */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-pink-700 mb-2">
                  Relationships & Pairings (Ships)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {relationships.map((r, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-100 text-pink-800 text-xs font-medium"
                    >
                      {r}
                      <button type="button" onClick={() => removeTag(i, relationships, setRelationships)}>
                        <X size={12} className="hover:text-pink-950" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={relationshipInput}
                    onChange={(e) => setRelationshipInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag(relationshipInput, setRelationshipInput, relationships, setRelationships);
                      }
                    }}
                    placeholder="e.g. Kinn/Porsche, Sangwoo/Jaeyoung..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(relationshipInput, setRelationshipInput, relationships, setRelationships)}
                    className="px-4 py-2 rounded-xl bg-pink-50 text-pink-700 text-xs font-semibold hover:bg-pink-100"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Characters */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-blue-800 mb-2">
                  Characters
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {characters.map((c, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-medium"
                    >
                      {c}
                      <button type="button" onClick={() => removeTag(i, characters, setCharacters)}>
                        <X size={12} className="hover:text-blue-950" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={characterInput}
                    onChange={(e) => setCharacterInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag(characterInput, setCharacterInput, characters, setCharacters);
                      }
                    }}
                    placeholder="e.g. Porsche Kittisawasd, Chu Sangwoo..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(characterInput, setCharacterInput, characters, setCharacters)}
                    className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Additional Tags / Tropes */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-amber-800 mb-2">
                  Freeform Tags / Tropes
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {tags.map((t, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-medium"
                    >
                      #{t}
                      <button type="button" onClick={() => removeTag(i, tags, setTags)}>
                        <X size={12} className="hover:text-amber-950" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag(tagInput, setTagInput, tags, setTags);
                      }
                    }}
                    placeholder="e.g. Enemies to Lovers, Slow Burn, Coffee Shop AU, Fluff..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(tagInput, setTagInput, tags, setTags)}
                    className="px-4 py-2 rounded-xl bg-amber-50 text-amber-700 text-xs font-semibold hover:bg-amber-100"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Content Warnings */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-rose-800 mb-2">
                  Content Warnings (Optional)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {warnings.map((w, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-medium"
                    >
                      {w}
                      <button type="button" onClick={() => removeTag(i, warnings, setWarnings)}>
                        <X size={12} className="hover:text-rose-950" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={warningInput}
                    onChange={(e) => setWarningInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag(warningInput, setWarningInput, warnings, setWarnings);
                      }
                    }}
                    placeholder="e.g. Angst, Minor Violence, Spoilers..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-400"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(warningInput, setWarningInput, warnings, setWarnings)}
                    className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 text-sm"
              >
                <ArrowLeft size={16} /> Back to Details
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-purple-600 text-white font-semibold hover:bg-purple-700 shadow-md text-sm transition"
              >
                Next: Write Chapter 1 <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 3: Chapter 1 & Preview */}
        {step === 3 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-purple-50 space-y-6">
              {/* Writer Header Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActiveTab('write')}
                    className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      activeTab === 'write' ? 'bg-white shadow text-purple-700' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <PenTool size={14} /> Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('preview')}
                    className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                      activeTab === 'preview' ? 'bg-white shadow text-purple-700' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Eye size={14} /> Reader Preview
                  </button>
                </div>

                {/* Metrics */}
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <div className="flex items-center gap-1.5 font-medium">
                    <PenTool size={13} className="text-purple-500" />
                    <span>{wordCount.toLocaleString()} words</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock size={13} className="text-pink-500" />
                    <span>~{readingTime} min read</span>
                  </div>
                </div>
              </div>

              {activeTab === 'write' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Chapter Title (Optional)
                    </label>
                    <input
                      type="text"
                      value={chapterTitle}
                      onChange={(e) => setChapterTitle(e.target.value)}
                      placeholder="e.g. Chapter 1: The Encounter"
                      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Chapter Content <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      value={chapterContent}
                      onChange={(e) => setChapterContent(e.target.value)}
                      rows={18}
                      placeholder="Once upon a time in Bangkok..."
                      className="w-full px-5 py-4 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-400 font-serif text-base leading-relaxed text-gray-800 resize-y"
                    />
                  </div>
                </div>
              ) : (
                /* Reader Preview Mode */
                <div className="p-6 md:p-10 rounded-2xl bg-amber-50/30 border border-amber-100 font-serif">
                  <div className="text-center max-w-xl mx-auto mb-8 space-y-2">
                    <h2 className="text-2xl font-bold text-gray-900">{title || 'Untitled Work'}</h2>
                    <h3 className="text-sm font-medium text-gray-600">
                      {chapterTitle || 'Chapter 1'}
                    </h3>
                    <div className="text-xs text-gray-400">
                      {wordCount} words • ~{readingTime} min read
                    </div>
                  </div>

                  {chapterContent ? (
                    <div className="prose max-w-none text-gray-800 text-base md:text-lg leading-relaxed whitespace-pre-wrap">
                      {chapterContent}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-400 italic">
                      Start writing in the Write tab to see your story rendered here!
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 text-sm"
              >
                <ArrowLeft size={16} /> Back to Tags
              </button>

              <button
                type="button"
                onClick={handlePublish}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-purple-600 via-pink-500 to-rose-500 text-white font-bold shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all text-sm disabled:opacity-60"
              >
                {submitting ? 'Publishing Story...' : 'Publish Story Now'}
                <Sparkles size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}
