import { Children, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Cards to swipe through, with dots that show how many there are and which one is in front. Phones only. */
export function SwipeRow({ label, ordered = false, className, children }: { label: string; ordered?: boolean; className?: string; children: ReactNode }) {
  const row = useRef<HTMLElement>(null)
  const [at, setAt] = useState(0)
  const items = Children.toArray(children)
  const List = ordered ? 'ol' : 'ul'

  const onScroll = () => {
    const el = row.current!
    const end = el.scrollWidth - el.clientWidth
    setAt(Math.round((el.scrollLeft / Math.max(1, end)) * (items.length - 1)))
  }
  return (
    <div className={cn('lg:hidden', className)}>
      <List ref={row as never} aria-label={label} onScroll={onScroll} className="swipe gap-3 px-5 sm:px-8">
        {items.map((c, i) => (
          <li key={i}>{c}</li>
        ))}
      </List>
      <div aria-hidden="true" className="mt-5 flex justify-center gap-2">
        {items.map((_, i) => (
          <span key={i} className={cn('h-2 rounded-full transition-[width,background-color] duration-300', i === at ? 'w-6 bg-sparrow-pine' : 'w-2 bg-sparrow-line')} />
        ))}
      </div>
    </div>
  )
}
