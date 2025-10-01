import { cn } from '../../utils';
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-3xl border border-zinc-200 bg-white p-6 shadow-soft', className)} {...props} />;
}
