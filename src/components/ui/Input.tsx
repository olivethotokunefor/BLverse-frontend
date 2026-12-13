import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react';

type BaseFieldProps = {
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  containerClassName?: string;
};

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & BaseFieldProps>(
  function Input({ label, hint, error, hideLabel = false, containerClassName = '', id, className = '', ...rest }, ref) {
    const autoId = useId();
    const fieldId = id || autoId;

    return (
      <div className={`space-y-1.5 ${containerClassName}`}>
        <label
          htmlFor={fieldId}
          className={hideLabel ? 'sr-only' : 'block text-sm font-medium text-gray-800'}
        >
          {label}
          {rest.required && <span className="text-rose ml-0.5" aria-hidden="true">*</span>}
        </label>
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? 'true' : undefined}
          className={`w-full min-h-[44px] px-3.5 py-2.5 text-base text-gray-900 bg-white border rounded-lg placeholder:text-gray-400 transition-colors disabled:opacity-60 disabled:bg-gray-50 ${
            error ? 'border-rose' : 'border-gray-300 focus:border-rose'
          } ${className}`}
          {...rest}
        />
        {error ? (
          <p className="text-sm text-rose font-medium" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p className="text-sm text-gray-500">{hint}</p>
        ) : null}
      </div>
    );
  }
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & BaseFieldProps
>(function Textarea(
  { label, hint, error, hideLabel = false, containerClassName = '', id, className = '', ...rest },
  ref
) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      <label
        htmlFor={fieldId}
        className={hideLabel ? 'sr-only' : 'block text-sm font-medium text-gray-800'}
      >
        {label}
        {rest.required && <span className="text-rose ml-0.5" aria-hidden="true">*</span>}
      </label>
      <textarea
        ref={ref}
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        className={`w-full px-3.5 py-2.5 text-base text-gray-900 bg-white border rounded-lg placeholder:text-gray-400 transition-colors disabled:opacity-60 disabled:bg-gray-50 ${
          error ? 'border-rose' : 'border-gray-300 focus:border-rose'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-sm text-rose font-medium" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-gray-500">{hint}</p>
      ) : null}
    </div>
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & BaseFieldProps & { children: ReactNode }
>(function Select(
  { label, hint, error, hideLabel = false, containerClassName = '', id, className = '', children, ...rest },
  ref
) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <div className={`space-y-1.5 ${containerClassName}`}>
      <label
        htmlFor={fieldId}
        className={hideLabel ? 'sr-only' : 'block text-sm font-medium text-gray-800'}
      >
        {label}
        {rest.required && <span className="text-rose ml-0.5" aria-hidden="true">*</span>}
      </label>
      <select
        ref={ref}
        id={fieldId}
        aria-invalid={error ? 'true' : undefined}
        className={`w-full min-h-[44px] px-3.5 py-2.5 text-base text-gray-900 bg-white border rounded-lg transition-colors disabled:opacity-60 disabled:bg-gray-50 ${
          error ? 'border-rose' : 'border-gray-300 focus:border-rose'
        } ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error ? (
        <p className="text-sm text-rose font-medium" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-gray-500">{hint}</p>
      ) : null}
    </div>
  );
});
