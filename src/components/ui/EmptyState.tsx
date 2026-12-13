import type { ReactNode } from 'react';
import { AlertCircle, BookOpen } from 'lucide-react';
import Button from './Button';

type EmptyProps = {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  action,
  className = '',
}: EmptyProps) {
  return (
    <div
      className={`border border-gray-200 bg-white rounded-lg p-8 text-center space-y-3 ${className}`}
    >
      <div className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-gray-200 bg-gray-50 text-gray-700">
        {icon || <BookOpen size={20} />}
      </div>
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      {description && <p className="text-base text-gray-600 max-w-md mx-auto">{description}</p>}
      {(action || (actionLabel && onAction)) && (
        <div className="pt-2 flex justify-center">
          {action || (
            <Button variant="primary" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export default EmptyState;

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  className = '',
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`border border-rose/30 bg-rose-tint/40 rounded-lg p-6 text-center space-y-3 ${className}`}
    >
      <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-rose text-white">
        <AlertCircle size={20} />
      </div>
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="text-base text-gray-700 max-w-md mx-auto">{message}</p>
      {onRetry && (
        <div className="pt-1">
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

export function LoadingState({
  label = 'Loading...',
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`py-14 text-center space-y-3 ${className}`}
    >
      <div className="w-7 h-7 mx-auto border-2 border-gray-200 border-t-rose rounded-full animate-spin" />
      <p className="text-base text-gray-600">{label}</p>
    </div>
  );
}
