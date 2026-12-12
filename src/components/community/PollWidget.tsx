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
    if (ms <= 0) return 'Poll ended';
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
      await onVote(idx); // Parent shows sign-in prompt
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
    <div className="rounded-2xl border border-purple-100 bg-gradient-to-br from-purple-50/50 via-pink-50/30 to-white p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
          <BarChart3 size={16} className="text-purple-600 shrink-0" />
          <span>{poll.question}</span>
        </div>
        {timeLabel && (
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
              isExpired ? 'bg-gray-100 text-gray-500' : 'bg-purple-100 text-purple-700'
            }`}
          >
            <Clock size={11} />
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
              onClick={() => handleClick(idx)}
              className={`relative w-full text-left rounded-xl border px-3.5 py-2.5 overflow-hidden transition-all ${
                isSelected
                  ? 'border-purple-500 ring-1 ring-purple-400 bg-white'
                  : 'border-gray-200 hover:border-purple-300 bg-white/80'
              } ${isExpired ? 'cursor-default' : 'cursor-pointer'}`}
            >
              {/* Animated percentage fill */}
              {showResults && (
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-500 ease-out ${
                    isSelected
                      ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20'
                      : 'bg-gray-200/60'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              )}

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  {isSelected && <CheckCircle2 size={15} className="text-purple-600 shrink-0" />}
                  <span
                    className={`text-sm truncate ${
                      isSelected ? 'font-bold text-purple-900' : 'font-medium text-gray-800'
                    }`}
                  >
                    {opt.text}
                  </span>
                </div>

                {showResults && (
                  <div className="flex items-center gap-2 shrink-0 text-xs">
                    <span className="text-gray-500">{opt.votesCount}</span>
                    <span className={`font-bold ${isSelected ? 'text-purple-700' : 'text-gray-700'}`}>
                      {pct}%
                    </span>
                  </div>
                )}

                {isLoading && !showResults && (
                  <span className="text-xs text-purple-600 font-medium">Voting...</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-gray-500 pt-0.5">
        <span>
          {poll.totalVotes} {poll.totalVotes === 1 ? 'vote' : 'votes'}
        </span>
        {!isExpired && (
          <span>{hasVoted ? 'Click your choice to un-vote, or pick another' : 'Click an option to vote'}</span>
        )}
      </div>
    </div>
  );
}

