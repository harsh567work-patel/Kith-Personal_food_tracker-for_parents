import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({
  variant = 'primary',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex min-h-tap min-w-tap items-center justify-center gap-2 rounded-xl px-5 py-3 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kh-primary disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary' &&
          'bg-kh-primary text-kh-primary-ink hover:bg-kh-primary-hover',
        variant === 'secondary' &&
          'border border-kh-border bg-kh-elevated text-kh-ink hover:bg-kh-surface',
        variant === 'ghost' &&
          'bg-transparent text-kh-muted hover:bg-kh-surface hover:text-kh-ink',
        className,
      )}
      {...props}
    />
  );
}
