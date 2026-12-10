import { useEffect } from 'react'
import { api } from '@/lib/api'

/** 当前窗口内打开的弹窗数量；任意弹窗打开时隐藏原生视图（否则会盖住 DOM 弹窗） */
let openCount = 0

export function useModalViewGuard(open: boolean): void {
  useEffect(() => {
    if (!open) return
    openCount++
    if (openCount === 1) api.view.setVisible(false)
    return () => {
      openCount--
      if (openCount === 0) api.view.setVisible(true)
    }
  }, [open])
}
