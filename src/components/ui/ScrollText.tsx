import { useRef, type CSSProperties } from 'react'
import { range, useReducedMotion, useScrollProgress } from '@/lib/motion'
import { cn } from '@/lib/utils'

/** A statement whose words darken one by one as you read down the page. One style write per frame. */
export function ScrollText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const reduced = useReducedMotion()
  const words = text.split(' ')
  useScrollProgress(ref, 'pass', (p) => ref.current!.style.setProperty('--t', String(range(p, 0.16, 0.56))), !reduced)
  return (
    <p ref={ref} className={cn('t-title text-sparrow-ink', className)} style={{ '--t': reduced ? 1 : 0 } as CSSProperties}>
      {words.map((w, i) => (
        <span key={i} style={{ opacity: `clamp(0.18, calc((var(--t) * 1.15 - ${(i / words.length).toFixed(3)}) * 7), 1)` }}>
          {w}{' '}
        </span>
      ))}
    </p>
  )
}
