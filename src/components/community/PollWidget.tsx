import { useState } from 'react';
import { BarChart3, CheckCircle2, Clock } from 'lucide-react';
import type { PostPoll } from '../../api/community';

type Props = {
  poll: PostPoll;
  isAuthenticated: boolean;
  onVote: (optionIndex: number) => Promise<void>;
};

export default function PollWidget({ poll, isAuthenticated, onVote }: Props) {
  const [votingIndex, setVotingIndex] = useState<number | null>(null);

  const isExpired = poll.endsAt ? new Date(poll.endsAt).getTime() < Date.now() : false;
  const hasVoted = typeof poll.userVotedOptionIndex === 'number' && poll.userVotedOptionIndex >= 0;
  const showResults = hasVoted || isExpired;

  const formatTimeRemaining = () => {
    if (!poll.endsAt) return null;
    const ms = new Date(poll.endsAt).getTime() - Date.now();
    if (ms <= 0) return 'Ended';
    const hours = Math.floor(ms / (1000 * 60 * 60));
    if (hours >= 24) {
      const days = Math.ceil(hours / 24);
      return `${days}d left`;
    }
    if (hours >= 1) return `${hours}h left`;
    const mins = Math.max(1, Math.ceil(ms / (1000 * 60)));
    return `${mins}m left`;
  };

  const handleClick = async (idx: number) => {
    if (isExpired || votingIndex !== null) return;
    if (!isAuthenticated) {
      await onVote(idx);
      return;
    }
    try {
      setVotingIndex(idx);
      await onVote(idx);
    } finally {
      setVotingIndex(null);
    }
  };

  const timeLabel = formatTimeRemaining();

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-base font-semibold text-gray-900">
          <BarChart3 size={18} className="text-rose shrink-0" />
          <span>{poll.question}</span>
        </div>
        {timeLabel && (
          <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md border border-gray-200 bg-white text-gray-600 shrink-0">
            <Clock size={12} />
            {timeLabel}
          </span>
        )}
      </div>

      <div className="space-y-2">
        {poll.options.map((opt, idx) => {
          const pct = poll.totalVotes > 0 ? Math.round((opt.votesCount / poll.totalVotes) * 100) : 0;
          const isSelected = poll.userVotedOptionIndex === idx;
          const isLoading = votingIndex === idx;

          return (
            <button
              key={opt._id || idx}
              type="button"
              disabled={isExpired || votingIndex !== null}
              onClick={() => void handleClick(idx)}
              aria-pressed={isSelected}
              className={`relative w-full min-h-[44px] text-left rounded-lg border px-3.5 py-2.5 overflow-hidden transition-colors ${
                isSelected
                  ? 'border-rose bg-white'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              } ${isExpired ? 'cursor-default' : 'cursor-pointer'}`}
            >
              {showResults && (
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-300 ease-out ${
                    isSelected ? 'bg-rose-tint' : 'bg-gray-100'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  {isSelected && <CheckCircle2 size={16} className="text-rose shrink-0" />}
                  <span
                    className={`text-base truncate ${
                      isSelected ? 'font-semibold text-gray-900' : 'font-medium text-gray-800'
                    }`}
                  >
                    {opt.text}
                  </span>
                </div>

                {showResults && (
                  <div className="flex items-center gap-2 shrink-0 text-sm tabular-nums">
                    <span className="text-gray-500">{opt.votesCount}</span>
                    <span className={`font-semibold ${isSelected ? 'text-rose' : 'text-gray-800'}`}>
                      {pct}%
                    </span>
                  </div>
                )}

                {isLoading && !showResults && (
                  <span className="text-sm text-rose font-medium">Voting...</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 pt-0.5">
        <span className="tabular-nums font-medium">
          {poll.totalVotes} {poll.totalVotes === 1 ? 'vote' : 'votes'}
        </span>
        {!isExpired && (
          <span>{hasVoted ? 'Tap your choice to change or remove vote' : 'Tap an option to vote'}</span>
        )}
      </div>
    </div>
  );
}
