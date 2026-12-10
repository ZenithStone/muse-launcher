import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useModalViewGuard } from '@/hooks/useModalViewGuard'
import { cn } from '@/lib/utils'

interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  className?: string
}

/** 统一 Apple 圆角弹窗：打开时自动隐藏原生网页视图，避免被遮挡 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className
}: ModalProps) {
  useModalViewGuard(open)
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="animate-fade-in fixed inset-0 z-50 bg-black/35 backdrop-blur-sm" />
        <DialogPrimitive.Content
          className={cn(
            'no-drag animate-zoom-in fixed top-1/2 left-1/2 z-50 w-[456px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[22px] border border-[var(--a-border-strong)] bg-[var(--a-surface)] outline-none',
            className
          )}
          style={{ boxShadow: 'var(--a-shadow-float)' }}
        >
          <div className="flex items-start justify-between gap-4 border-b border-[var(--a-border)] px-6 py-4">
            <div>
              <DialogPrimitive.Title className="text-base font-semibold tracking-tight">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 text-xs text-[var(--a-muted)]">
                  {description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  {title}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close className="rounded-full p-1 text-[var(--a-muted)] transition-colors hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]">
              <X className="size-4" strokeWidth={1.75} />
            </DialogPrimitive.Close>
          </div>
          <div className="px-6 py-5">{children}</div>
          {footer && (
            <div className="flex justify-end gap-2 border-t border-[var(--a-border)] px-6 py-3.5">
              {footer}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
