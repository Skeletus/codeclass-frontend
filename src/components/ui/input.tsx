import React from 'react';
import { cn } from '../../utils';
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn('w-full rounded-2xl border border-zinc-300 bg-white px-4 py-2 outline-none focus:ring-2 focus:ring-brand', className)}
      {...props}
    />
  )
);
Input.displayName = 'Input';
