import type { ReactNode } from 'react';

type Props = {
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  className?: string;
};

export default function ListRow({
  title,
  subtitle,
  meta,
  leading,
  trailing,
  onClick,
  className = '',
}: Props) {
  const content = (
    <div className="flex items-start sm:items-center gap-4 w-full py-3.5">
      {leading && <div className="shrink-0">{leading}</div>}
      <div className="flex-1 min-w-0 space-y-1 text-left">
        {meta && <div className="text-xs font-medium text-gray-500">{meta}</div>}
        <div className="text-base font-semibold text-gray-900 leading-snug">{title}</div>
        {subtitle && <div className="text-sm text-gray-600 line-clamp-2">{subtitle}</div>}
      </div>
      {trailing && <div className="shrink-0 flex items-center gap-2">{trailing}</div>}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`w-full min-h-[44px] border-b border-gray-200 hover:bg-gray-50 transition-colors px-2 text-left ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={`w-full border-b border-gray-200 px-2 ${className}`}>
      {content}
    </div>
  );
}
