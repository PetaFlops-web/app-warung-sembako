import { useId, useState, type ChangeEvent, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface TextFieldProps {
  label: string;
  name: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'search' | 'date';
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
    ? 'border-stock-out focus:border-stock-out'
    : 'border-control-border-accessible focus:border-primary';

  return (
    <div className={`flex flex-col gap-1.5 ${className}`.trim()}>
      <label htmlFor={inputId} className="text-label text-text-primary">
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
          className={`h-control w-full rounded-control border bg-surface px-3 text-body text-text-primary placeholder:text-text-muted transition-colors disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 ${isPassword ? 'pr-10' : ''} ${borderClasses}`}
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
            className="absolute inset-y-0 right-0 flex items-center px-3 text-text-secondary hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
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
