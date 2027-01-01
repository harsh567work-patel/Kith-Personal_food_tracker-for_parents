import type { InputHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'min-h-tap w-full rounded-xl border border-kh-border bg-kh-elevated px-4 py-3 text-base text-kh-ink placeholder:text-kh-muted focus:border-kh-primary focus:outline-2 focus:outline-offset-0 focus:outline-kh-primary',
        className,
      )}
      {...props}
    />
  );
}
