import { useLayoutEffect, type RefObject } from 'react'
import { api } from '@/lib/api'

/**
 * 测量内容区占位元素的位置大小，上报给主进程，
 * 主进程据此把原生 WebContentsView 精确覆盖在该区域上。
 */
export function useViewportSync(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    const report = (): void => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        api.view.setBounds({
          x: Math.round(r.left),
          y: Math.round(r.top),
          width: Math.max(0, Math.round(r.width)),
          height: Math.max(0, Math.round(r.height))
        })
      })
    }
    const ro = new ResizeObserver(report)
    ro.observe(el)
    window.addEventListener('resize', report)
    report()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('resize', report)
    }
  }, [ref])
}
