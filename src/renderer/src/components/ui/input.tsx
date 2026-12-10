import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const base =
  'w-full rounded-xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] px-3.5 text-sm text-[var(--a-text)] placeholder:text-[var(--a-subtle)] outline-none transition-colors focus:border-[var(--a-accent)] focus:ring-2 focus:ring-indigo-500/15 select-text'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(base, 'h-10', className)} {...props} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, 'min-h-20 resize-none py-2.5', className)} {...props} />
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('text-xs font-medium text-[var(--a-muted)]', className)}
      {...props}
    />
  )
}
