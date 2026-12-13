import React, { useState } from 'react';
import { CheckCircle2, Flag, X } from 'lucide-react';
import {
  submitReport,
  type ReportReason,
  type ReportTargetType,
} from '../api/moderation';
import { Button, Select, Textarea } from './ui';

const REASONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'spam', label: 'Spam or self-promotion' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'hate_speech', label: 'Hate speech or discrimination' },
  { value: 'spoilers_untagged', label: 'Untagged major spoilers' },
  { value: 'nsfw_untagged', label: 'Untagged explicit / mature content' },
  { value: 'misinformation', label: 'Misleading information' },
  { value: 'other', label: 'Other rule violation' },
];

export default function ReportModal({
  open,
  onClose,
  targetType,
  targetId,
  targetOwner,
  targetLabel,
}: {
  open: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: string;
  targetOwner?: string;
  targetLabel?: string;
}) {
  const [reason, setReason] = useState<ReportReason>('spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    try {
      setSubmitting(true);
      setError(null);
      const res = await submitReport({
        targetType,
        targetId,
        targetOwner,
        reason,
        details: details.trim() || undefined,
      });
      setDoneMsg(res.message || 'Report submitted.');
    } catch (err: any) {
      setError(err?.message || 'Could not submit report right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Submit report"
      className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-gray-200 rounded-t-2xl sm:rounded-xl max-w-md w-full p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <div className="flex items-center gap-2">
            <Flag size={17} className="text-rose" />
            <h2 className="text-lg font-semibold text-gray-900">
              Report {targetLabel || targetType}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
          >
            <X size={18} />
          </button>
        </div>

        {doneMsg ? (
          <div className="py-3 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-rose-tint text-rose">
              <CheckCircle2 size={22} />
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{doneMsg}</p>
            <Button variant="primary" fullWidth onClick={onClose}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select
              label="Reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
            >
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>

            <Textarea
              label="Details (optional)"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Add any extra context for moderators..."
              maxLength={1000}
            />

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

