import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'no-drag inline-flex items-center justify-center gap-2 rounded-full text-xs font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 disabled:pointer-events-none disabled:opacity-35 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'apple-pill-cta',
        secondary:
          'border border-[var(--a-border)] bg-[var(--a-surface)] text-[var(--a-text)] hover:border-[var(--a-border-strong)]',
        ghost:
          'text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]',
        danger: 'bg-red-600 text-white hover:bg-red-500'
      },
      size: {
        sm: 'h-8 px-3.5',
        md: 'h-9 px-4 text-xs',
        lg: 'h-11 px-6 text-sm',
        icon: 'size-8'
      }
    },
    defaultVariants: { variant: 'secondary', size: 'md' }
  }
)

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
