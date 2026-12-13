import type { ReactNode } from 'react';

type Props = {
  title: string;
  imageUrl?: string | null;
  imageAlt?: string;
  subtitle?: string;
  meta?: ReactNode;
  badge?: string;
  onClick?: () => void;
  href?: string;
  external?: boolean;
  footer?: ReactNode;
  aspectClass?: string;
  className?: string;
};

export default function PosterTile({
  title,
  imageUrl,
  imageAlt,
  subtitle,
  meta,
  badge,
  onClick,
  href,
  external = false,
  footer,
  aspectClass = 'aspect-[2/3]',
  className = '',
}: Props) {
  const inner = (
    <div className="flex flex-col h-full">
      <div
        className={`relative w-full ${aspectClass} bg-gray-100 border border-gray-200 rounded-lg overflow-hidden`}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={imageAlt || title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-4 text-center">
            <span className="text-2xl font-bold text-gray-400">
              {title?.[0]?.toUpperCase() || 'B'}
            </span>
          </div>
        )}

        {badge && (
          <span className="absolute top-2 left-2 px-2 py-0.5 bg-white/95 text-gray-900 border border-gray-200 rounded-md text-xs font-semibold">
            {badge}
          </span>
        )}
      </div>

      <div className="pt-2.5 space-y-1 flex-1 flex flex-col">
        <h3 className="text-base font-semibold text-gray-900 leading-snug line-clamp-2 group-hover:text-rose transition-colors">
          {title}
        </h3>
        {subtitle && <p className="text-sm text-gray-600 line-clamp-2">{subtitle}</p>}
        {meta && <div className="text-xs font-medium text-gray-500 pt-0.5">{meta}</div>}
        {footer && <div className="pt-2 mt-auto">{footer}</div>}
      </div>
    </div>
  );

  if (href) {
    return (
      <a
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        className={`group block text-left min-h-[44px] ${className}`}
      >
        {inner}
      </a>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`group block w-full text-left min-h-[44px] ${className}`}
      >
        {inner}
      </button>
    );
  }

  return <div className={`group ${className}`}>{inner}</div>;
}
