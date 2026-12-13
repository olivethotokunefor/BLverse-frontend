import React, { useEffect, useId, useRef, useState } from 'react';
import { AtSign, BarChart3, EyeOff, Hash, Image as ImageIcon, Plus, X } from 'lucide-react';
import type { CreatePostInput, PostCategory } from '../../api/community';
import { POST_CATEGORIES, extractHashtags } from './constants';
import { Button, Input, Select, Textarea } from '../ui';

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

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [showPoll, setShowPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [pollDurationHours, setPollDurationHours] = useState<number>(72);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const caretRef = useRef<number>(0);
  const fileInputId = useId();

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
    const pos =
      ta && typeof ta.selectionStart === 'number'
        ? ta.selectionStart
        : caretRef.current || content.length;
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
    <section
      aria-labelledby="composer-heading"
      className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="composer-heading" className="text-base font-semibold text-gray-900">
          Create a post
        </h2>
        <span className="text-xs text-gray-500">
          Use <code className="px-1 py-0.5 bg-gray-100 rounded text-gray-800">||text||</code> for inline spoilers
        </span>
      </div>

      {error && (
        <div role="alert" className="border border-rose/30 bg-rose-tint rounded-lg p-3 text-rose text-sm font-medium">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="border border-gray-300 bg-gray-50 rounded-lg p-3 text-gray-900 text-sm font-medium">
          Post shared.
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Post category">
        {POST_CATEGORIES.map((cat) => {
          const active = category === cat.value;
          const Icon = cat.icon;
          return (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategory(cat.value)}
              aria-pressed={active}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                active
                  ? 'bg-rose text-white border-rose'
                  : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Icon size={15} />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <Textarea
          ref={textareaRef}
          label="Write a post"
          hideLabel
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
          placeholder="What are you watching or thinking about?"
          rows={3}
          required
          disabled={posting}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => insertToken('#')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-white text-gray-700 hover:bg-gray-50 border border-gray-200"
          >
            <Hash size={14} /> Hashtag
          </button>
          <button
            type="button"
            onClick={() => insertToken('@')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-white text-gray-700 hover:bg-gray-50 border border-gray-200"
          >
            <AtSign size={14} /> Mention
          </button>
          <button
            type="button"
            onClick={wrapSelectionWithSpoiler}
            title="Wrap selection in ||spoiler||"
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-white text-gray-700 hover:bg-gray-50 border border-gray-200"
          >
            <EyeOff size={14} /> Inline spoiler
          </button>
          <button
            type="button"
            onClick={() => setHasSpoiler((v) => !v)}
            aria-pressed={hasSpoiler}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
              hasSpoiler
                ? 'bg-rose-tint text-rose border-rose/40'
                : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-200'
            }`}
          >
            <EyeOff size={14} /> {hasSpoiler ? 'Spoiler shield on' : 'Hide spoilers'}
          </button>
          <button
            type="button"
            onClick={() => setShowPoll((v) => !v)}
            aria-pressed={showPoll}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
              showPoll
                ? 'bg-rose-tint text-rose border-rose/40'
                : 'bg-white text-gray-700 hover:bg-gray-50 border-gray-200'
            }`}
          >
            <BarChart3 size={14} /> {showPoll ? 'Remove poll' : 'Add poll'}
          </button>
        </div>

        {hasSpoiler && (
          <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
            <Input
              label="Spoiler warning"
              value={spoilerLabel}
              onChange={(e) => setSpoilerLabel(e.target.value)}
              maxLength={100}
              placeholder="e.g. Ep 7 ending..."
            />
          </div>
        )}

        {showPoll && (
          <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold text-gray-900 flex items-center gap-1.5">
                <BarChart3 size={16} className="text-rose" /> Poll
              </span>
              <Select
                label="Poll duration"
                hideLabel
                value={pollDurationHours}
                onChange={(e) => setPollDurationHours(Number(e.target.value))}
                containerClassName="w-44"
              >
                <option value={24}>Ends in 24 hours</option>
                <option value={72}>Ends in 3 days</option>
                <option value={168}>Ends in 7 days</option>
                <option value={0}>No time limit</option>
              </Select>
            </div>

            <Input
              label="Poll question"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              maxLength={220}
              placeholder="Ask a question..."
            />

            <div className="space-y-2">
              {pollOptions.map((opt, idx) => (
                <div key={idx} className="flex items-end gap-2">
                  <Input
                    label={`Option ${idx + 1}`}
                    hideLabel
                    containerClassName="flex-1"
                    value={opt}
                    maxLength={100}
                    onChange={(e) => {
                      const next = [...pollOptions];
                      next[idx] = e.target.value;
                      setPollOptions(next);
                    }}
                    placeholder={`Option ${idx + 1}`}
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions(pollOptions.filter((_, i) => i !== idx))}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:text-rose hover:border-rose"
                      aria-label={`Remove option ${idx + 1}`}
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {pollOptions.length < 6 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPollOptions([...pollOptions, ''])}
              >
                <Plus size={15} /> Add option ({pollOptions.length}/6)
              </Button>
            )}
          </div>
        )}

        {detectedTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 text-xs">
            {detectedTags.map((t) => (
              <span
                key={t}
                className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-medium"
              >
                #{t}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap justify-between items-center gap-3 pt-1">
          <div className="flex items-center gap-3">
            <label
              htmlFor={fileInputId}
              className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 hover:bg-gray-50 rounded-lg transition-colors text-gray-700 cursor-pointer text-sm font-medium border border-gray-200 bg-white"
            >
              <input
                id={fileInputId}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  handleImageSelect(file);
                }}
              />
              <ImageIcon size={16} className="text-gray-600" />
              <span>Photo</span>
            </label>

            {imagePreview && (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Selected upload preview"
                  className="w-12 h-12 object-cover rounded-lg border border-gray-200"
                />
                <button
                  type="button"
                  className="absolute -top-2 -right-2 bg-gray-900 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-rose"
                  onClick={() => handleImageSelect(null)}
                  aria-label="Remove selected photo"
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>

          <Button type="submit" variant="primary" disabled={posting || !content.trim()}>
            {posting ? 'Posting...' : 'Post'}
          </Button>
        </div>
      </form>
    </section>
  );
}
