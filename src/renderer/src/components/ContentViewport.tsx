import { useRef, type ReactNode } from 'react'
import { useViewportSync } from '@/hooks/useViewportSync'
import { cn } from '@/lib/utils'

/**
 * 原生网页视图的主舞台占位区域。主进程会把账号的 WebContentsView 精确覆盖在此处；
 * 沉浸全屏时自动取消圆角与边框，100% 铺满屏幕边缘。
 */
export function ContentViewport({
  children,
  fullscreen = false
}: {
  children?: ReactNode
  fullscreen?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useViewportSync(ref)
  return (
    <div
      ref={ref}
      className={cn(
        'relative min-h-0 flex-1 overflow-hidden bg-[var(--a-surface)]',
        !fullscreen && 'rounded-[18px] border border-[var(--a-border)] shadow-[var(--a-shadow-card)]'
      )}
    >
      {children}
    </div>
  )
}
