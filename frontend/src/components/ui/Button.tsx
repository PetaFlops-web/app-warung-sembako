import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  isLoading?: boolean;
  loadingText?: string;
  fullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  isLoading = false,
  loadingText,
  fullWidth = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  // Menentukan kelas gaya tombol berdasarkan varian yang dipilih.
  const variantClasses =
    variant === 'secondary'
      ? 'border border-control-border-accessible bg-surface text-text-primary hover:bg-surface-subtle active:bg-border/40'
      : variant === 'danger'
        ? 'bg-stock-out text-surface hover:opacity-90 active:opacity-80'
        : 'bg-primary text-surface hover:bg-primary-hover active:opacity-95';

  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={`inline-flex h-control items-center justify-center gap-2 rounded-control px-4 text-label transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${variantClasses} ${widthClass} ${className}`.trim()}
      {...rest}
    >
      {isLoading && (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      )}
      <span>{isLoading && loadingText ? loadingText : children}</span>
    </button>
  );
}
