import { cn, initialOf } from '@/lib/utils'

interface Props {
  name: string
  color: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = {
  sm: 'size-6 text-[11px] rounded-lg',
  md: 'size-9 text-xs rounded-xl',
  lg: 'size-12 text-lg rounded-2xl'
}

/** 账号头像：Apple 纯色圆角徽标 + 名称首字 */
export function AccountAvatar({ name, color, size = 'md', className }: Props) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center font-semibold text-white shadow-xs',
        sizes[size],
        className
      )}
      style={{ background: color }}
    >
      {initialOf(name)}
    </div>
  )
}
