import { useId, type ChangeEvent } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps {
  label: string;
  name: string;
  id?: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

export function SelectField({
  label,
  name,
  id,
  value,
  onChange,
  options,
  placeholder,
  helperText,
  error,
  disabled = false,
  required = false,
  className = '',
}: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? `${name}-${generatedId}`;
  const helperId = `${selectId}-helper`;
  const errorId = `${selectId}-error`;

  const hasError = Boolean(error);
  const describedBy = hasError ? errorId : helperText ? helperId : undefined;

  const borderClasses = hasError
    ? 'border-stock-out focus:border-stock-out focus:ring-stock-out/20'
    : 'border-border focus:border-primary focus:ring-primary/20';

  return (
    <div className={`flex flex-col gap-1.5 ${className}`.trim()}>
      <label htmlFor={selectId} className="text-label text-main-text">
        {label}
        {required && (
          <span className="ml-1 text-stock-out" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <div className="relative">
        <select
          id={selectId}
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          className={`h-control w-full appearance-none rounded-control border bg-surface px-3 pr-9 text-body text-main-text transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${borderClasses}`}
        >
          {placeholder !== undefined && (
            <option value="">{placeholder}</option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <span
          className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-secondary-text"
          aria-hidden="true"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </div>

      {hasError ? (
        <p id={errorId} className="text-caption text-stock-out" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-caption text-secondary-text">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
