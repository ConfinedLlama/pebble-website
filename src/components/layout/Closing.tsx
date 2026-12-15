import { useRef } from 'react'
import { PEBBLE_LOGO_LEFT, PEBBLE_LOGO_RIGHT, PEBBLE_VIEWBOX } from '@/components/brand/pebble-paths'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { links } from '@/config/site.js'
import { range, smooth, useReducedMotion, useScrollProgress } from '@/lib/motion'

/** The two halves of the mark start apart and meet as you arrive: the gap closes. */
export function Closing({ title, body, action }: { title: string; body: string; action: string }) {
  const section = useRef<HTMLElement>(null)
  const left = useRef<SVGPathElement>(null)
  const right = useRef<SVGPathElement>(null)
  const reduced = useReducedMotion()
  useScrollProgress(
    section,
    'enter',
    (p) => {
      const gap = 1 - smooth(range(p, 0.3, 0.8))
      left.current!.style.transform = `translate(${(-520 * gap).toFixed(1)}px, ${(90 * gap).toFixed(1)}px) rotate(${(-28 * gap).toFixed(2)}deg)`
      right.current!.style.transform = `translate(${(520 * gap).toFixed(1)}px, ${(-90 * gap).toFixed(1)}px) rotate(${(28 * gap).toFixed(2)}deg)`
    },
    !reduced,
  )
  return (
    <section ref={section} className="overflow-x-clip bg-white py-28 text-center sm:py-44">
      <Container>
        <svg aria-hidden="true" viewBox={`0 0 ${PEBBLE_VIEWBOX.width} ${PEBBLE_VIEWBOX.height}`} className="mx-auto w-28 overflow-visible text-sparrow-mark sm:w-36" fill="currentColor">
          <path ref={left} d={PEBBLE_LOGO_LEFT} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
          <path ref={right} d={PEBBLE_LOGO_RIGHT} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        </svg>
        <h2 className="t-title mx-auto mt-12 max-w-[16ch] text-sparrow-ink">{title}</h2>
        <p className="t-lead mx-auto mt-5 max-w-[42ch] text-sparrow-slate">{body}</p>
        <div className="mt-8">
          <Button href={links.demo}>{action}</Button>
        </div>
      </Container>
    </section>
  )
}
