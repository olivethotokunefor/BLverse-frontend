import type { ReactNode } from 'react';

type Props = {
  kicker?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
};

export default function PageHeader({ kicker, title, subtitle, actions, className = '' }: Props) {
  return (
    <header className={`border-b border-gray-200 pb-5 mb-6 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          {kicker && (
            <p className="text-xs font-semibold uppercase tracking-wider text-rose">
              {kicker}
            </p>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-base text-gray-600 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
      </div>
    </header>
  );
}
