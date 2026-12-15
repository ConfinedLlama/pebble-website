import { useRef, type CSSProperties, type ReactNode } from 'react'
import { useSeen } from '@/lib/motion'
import { cn } from '@/lib/utils'

/** Lets its children rise into place the first time they are seen. Delay is in milliseconds. */
export function Reveal({ delay = 0, className, children }: { delay?: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useSeen(ref, 0, '0px 0px 4% 0px')
  return (
    <div ref={ref} data-seen={seen} className={cn('rise', className)} style={{ '--delay': `${delay}ms` } as CSSProperties}>
      {children}
    </div>
  )
}
