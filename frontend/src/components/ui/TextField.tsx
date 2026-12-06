import { useId, useState, type ChangeEvent, type InputHTMLAttributes } from 'react';

export interface TextFieldProps {
  label: string;
  name: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'search';
  id?: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  autoComplete?: string;
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode'];
  min?: number | string;
  step?: number | string;
  maxLength?: number;
  className?: string;
}

export function TextField({
  label,
  name,
  type = 'text',
  id,
  value,
  onChange,
  placeholder,
  helperText,
  error,
  disabled = false,
  required = false,
  autoComplete,
  inputMode,
  min,
  step,
  maxLength,
  className = '',
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? `${name}-${generatedId}`;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;

  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;

  const hasError = Boolean(error);
  const describedBy = hasError ? errorId : helperText ? helperId : undefined;

  const borderClasses = hasError
    ? 'border-stock-out focus:border-stock-out focus:ring-stock-out/20'
    : 'border-border focus:border-primary focus:ring-primary/20';

  return (
    <div className={`flex flex-col gap-1.5 ${className}`.trim()}>
      <label htmlFor={inputId} className="text-label text-main-text">
        {label}
        {required && (
          <span className="ml-1 text-stock-out" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <div className="relative">
        <input
          id={inputId}
          name={name}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          autoComplete={autoComplete}
          inputMode={inputMode}
          min={min}
          step={step}
          maxLength={maxLength}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          className={`h-control w-full rounded-control border bg-surface px-3 text-body text-main-text placeholder:text-secondary-text transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${isPassword ? 'pr-10' : ''} ${borderClasses}`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={disabled}
            aria-label={
              showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
            }
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-secondary-text hover:text-main-text focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {showPassword ? (
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        )}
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
