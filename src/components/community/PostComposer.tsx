import React, { useEffect, useRef, useState } from 'react';
import { BarChart3, EyeOff, Hash, AtSign, Image as ImageIcon, Plus, X, Sparkles } from 'lucide-react';
import type { CreatePostInput, PostCategory } from '../../api/community';
import { POST_CATEGORIES, extractHashtags } from './constants';

type Props = {
  posting: boolean;
  error: string | null;
  success: boolean;
  onClearError: () => void;
  onSubmit: (payload: CreatePostInput, imageFile: File | null) => Promise<boolean>;
};

export default function PostComposer({ posting, error, success, onClearError, onSubmit }: Props) {
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PostCategory>('discussion');
  const [hasSpoiler, setHasSpoiler] = useState(false);
  const [spoilerLabel, setSpoilerLabel] = useState('');

  // Image attachment + leak-free preview URL
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Poll builder
  const [showPoll, setShowPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [pollDurationHours, setPollDurationHours] = useState<number>(72);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const caretRef = useRef<number>(0);

  // Clean up object URL whenever preview changes or component unmounts
  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleImageSelect = (file: File | null) => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setSelectedImage(file);
    setImagePreview(file ? URL.createObjectURL(file) : null);
  };

  const insertToken = (symbol: '@' | '#') => {
    const ta = textareaRef.current;
    const pos = ta && typeof ta.selectionStart === 'number' ? ta.selectionStart : caretRef.current || content.length;
    const before = content.slice(0, pos);
    const after = content.slice(pos);
    const needsSpace = before.length > 0 && !/\s$/.test(before);
    const next = `${before}${needsSpace ? ' ' : ''}${symbol}${after}`;
    setContent(next);
    window.setTimeout(() => {
      const t = textareaRef.current;
      if (!t) return;
      const newPos = pos + (needsSpace ? 1 : 0) + 1;
      try {
        t.setSelectionRange(newPos, newPos);
        t.focus();
      } catch {}
    }, 0);
  };

  const wrapSelectionWithSpoiler = () => {
    const ta = textareaRef.current;
    const start = ta?.selectionStart ?? content.length;
    const end = ta?.selectionEnd ?? content.length;
    if (start !== end) {
      const selected = content.slice(start, end);
      const next = `${content.slice(0, start)}||${selected}||${content.slice(end)}`;
      setContent(next);
      window.setTimeout(() => {
        try {
          ta?.setSelectionRange(end + 4, end + 4);
          ta?.focus();
        } catch {}
      }, 0);
    } else {
      const before = content.slice(0, start);
      const after = content.slice(start);
      const needsSpace = before.length > 0 && !/\s$/.test(before);
      const snippet = `${needsSpace ? ' ' : ''}||spoiler text||`;
      const next = `${before}${snippet}${after}`;
      setContent(next);
      window.setTimeout(() => {
        if (!ta) return;
        const innerStart = start + (needsSpace ? 1 : 0) + 2;
        const innerEnd = innerStart + 'spoiler text'.length;
        try {
          ta.setSelectionRange(innerStart, innerEnd);
          ta.focus();
        } catch {}
      }, 0);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    const cleanOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
    const payload: CreatePostInput = {
      content: content.trim(),
      tags: extractHashtags(content),
      category,
      hasSpoiler,
      spoilerLabel: hasSpoiler ? spoilerLabel.trim() : '',
    };

    if (showPoll && cleanOptions.length >= 2) {
      payload.poll = {
        question: pollQuestion.trim() || content.trim().slice(0, 120),
        options: cleanOptions,
        durationHours: pollDurationHours > 0 ? pollDurationHours : undefined,
      };
    }

    const ok = await onSubmit(payload, selectedImage);
    if (ok) {
      setContent('');
      setCategory('discussion');
      setHasSpoiler(false);
      setSpoilerLabel('');
      handleImageSelect(null);
      setShowPoll(false);
      setPollQuestion('');
      setPollOptions(['', '']);
    }
  };

  const detectedTags = extractHashtags(content);

  return (
    <div className="bg-white rounded-3xl shadow-lg border border-purple-50 p-5 md:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <Sparkles size={18} className="text-purple-600" />
          Share with the Fandom
        </h2>
        <span className="text-[11px] text-gray-400">
          Tip: wrap text in <code className="px-1 py-0.5 bg-gray-100 rounded text-purple-700">||spoilers||</code>
        </span>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-rose-700 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-emerald-700 text-sm font-medium">
          ✓ Post published to the community!
        </div>
      )}

      {/* Category Picker */}
      <div className="flex flex-wrap gap-1.5">
        {POST_CATEGORIES.map((cat) => {
          const active = category === cat.value;
          return (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategory(cat.value)}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                active
                  ? `${cat.badgeClass} ring-2 ring-purple-400/40 shadow-xs`
                  : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
              }`}
            >
              <span>{cat.emoji}</span>
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            if (error) onClearError();
          }}
          onSelect={(e) => {
            caretRef.current = e.currentTarget.selectionStart ?? e.currentTarget.value.length;
          }}
          onKeyUp={(e) => {
            caretRef.current = e.currentTarget.selectionStart ?? e.currentTarget.value.length;
          }}
          onClick={(e) => {
            caretRef.current = e.currentTarget.selectionStart ?? e.currentTarget.value.length;
          }}
          placeholder="Drop a hot take, drama review, fanart, or ||ending spoiler||..."
          className="w-full p-4 border border-gray-200 rounded-2xl resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all text-sm md:text-base"
          rows={3}
          required
          disabled={posting}
        />

        {/* Quick-insert Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => insertToken('#')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200"
          >
            <Hash size={12} /> Hashtag
          </button>
          <button
            type="button"
            onClick={() => insertToken('@')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
          >
            <AtSign size={12} /> Mention
          </button>
          <button
            type="button"
            onClick={wrapSelectionWithSpoiler}
            title="Select text or click to insert ||spoiler||"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 hover:bg-gray-200 border border-gray-300"
          >
            <EyeOff size={12} /> Inline Spoiler
          </button>
          <button
            type="button"
            onClick={() => setHasSpoiler((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition ${
              hasSpoiler
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-200'
            }`}
          >
            <EyeOff size={12} /> {hasSpoiler ? 'Spoiler Shield: ON' : 'Blur Whole Post'}
          </button>
          <button
            type="button"
            onClick={() => setShowPoll((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition ${
              showPoll
                ? 'bg-purple-600 text-white border-purple-600'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border-amber-200'
            }`}
          >
            <BarChart3 size={12} /> {showPoll ? 'Remove Poll' : 'Add Poll'}
          </button>
        </div>

        {/* Whole-post spoiler warning label */}
        {hasSpoiler && (
          <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="text-xs font-semibold text-rose-800 shrink-0">Spoiler Warning Label:</span>
            <input
              type="text"
              value={spoilerLabel}
              onChange={(e) => setSpoilerLabel(e.target.value)}
              maxLength={100}
              placeholder="e.g. KinnPorsche Ep 7, Finale twist..."
              className="flex-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-rose-400"
            />
          </div>
        )}

        {/* Poll Builder */}
        {showPoll && (
          <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                <BarChart3 size={14} /> Community Poll
              </span>
              <select
                value={pollDurationHours}
                onChange={(e) => setPollDurationHours(Number(e.target.value))}
                className="text-xs px-2.5 py-1 rounded-lg border border-purple-200 bg-white text-gray-700"
              >
                <option value={24}>Ends in 24 hours</option>
                <option value={72}>Ends in 3 days</option>
                <option value={168}>Ends in 7 days</option>
                <option value={0}>No time limit</option>
              </select>
            </div>

            <input
              type="text"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              maxLength={220}
              placeholder="Ask a poll question (defaults to your post text if blank)..."
              className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            />

            <div className="space-y-2">
              {pollOptions.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={opt}
                    maxLength={100}
                    onChange={(e) => {
                      const next = [...pollOptions];
                      next[idx] = e.target.value;
                      setPollOptions(next);
                    }}
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions(pollOptions.filter((_, i) => i !== idx))}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Remove option"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {pollOptions.length < 6 && (
              <button
                type="button"
                onClick={() => setPollOptions([...pollOptions, ''])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 hover:text-purple-900"
              >
                <Plus size={14} /> Add option ({pollOptions.length}/6)
              </button>
            )}
          </div>
        )}

        {detectedTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 text-xs">
            {detectedTags.map((t) => (
              <span key={t} className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-medium">
                #{t}
              </span>
            ))}
          </div>
        )}

        <div className="flex justify-between items-center pt-1">
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 hover:bg-gray-100 rounded-xl transition-colors text-gray-600 cursor-pointer text-xs font-medium border border-gray-200">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  handleImageSelect(file);
                }}
              />
              <ImageIcon size={16} className="text-purple-600" />
              <span>Photo</span>
            </label>

            {imagePreview && (
              <div className="relative">
                <img src={imagePreview} alt="preview" className="w-14 h-14 object-cover rounded-xl border shadow-xs" />
                <button
                  type="button"
                  className="absolute -top-2 -right-2 bg-white rounded-full w-5 h-5 flex items-center justify-center shadow border text-xs text-gray-700 hover:text-rose-600"
                  onClick={() => handleImageSelect(null)}
                  title="Remove image"
                >
                  ×
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={posting || !content.trim()}
            className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-semibold rounded-full shadow-md hover:shadow-lg hover:scale-105 active:scale-95 disabled:opacity-60 disabled:hover:scale-100 transition-all"
          >
            {posting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>
    </div>
  );
}

