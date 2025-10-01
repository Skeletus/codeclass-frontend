import { cn } from '../../utils';
import React from 'react';

export function Button({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-2xl px-4 py-2 font-medium shadow-soft',
        'bg-brand text-white hover:opacity-90 active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        className
      )}
      {...props}
    />
  );
}
