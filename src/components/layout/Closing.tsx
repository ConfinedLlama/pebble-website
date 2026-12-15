import { useRef } from 'react'
import { PEBBLE_LOGO_LEFT, PEBBLE_LOGO_RIGHT, PEBBLE_VIEWBOX } from '@/components/brand/pebble-paths'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { contact, links } from '@/config/site.js'
import { COMPACT, range, smooth, useMedia, useReducedMotion, useScrollProgress } from '@/lib/motion'

/** The two halves of the mark start apart and meet as you arrive: the gap closes. */
export function Closing({ title, body, action, href = links.demo }: { title: string; body: string; action: string; href?: string }) {
  const section = useRef<HTMLElement>(null)
  const mark = useRef<SVGSVGElement>(null)
  const left = useRef<SVGPathElement>(null)
  const right = useRef<SVGPathElement>(null)
  const reduced = useReducedMotion()
  const compact = useMedia(COMPACT)
  useScrollProgress(
    section,
    'enter',
    (p) => {
      const gap = 1 - smooth(range(p, 0.3, 0.8))
      // Closer together on a phone, so they always read as two halves of one thing.
      const far = compact ? 180 : 520
      left.current!.style.transform = `translate(${(-far * gap).toFixed(1)}px, ${(90 * gap).toFixed(1)}px) rotate(${(-28 * gap).toFixed(2)}deg)`
      right.current!.style.transform = `translate(${(far * gap).toFixed(1)}px, ${(-90 * gap).toFixed(1)}px) rotate(${(28 * gap).toFixed(2)}deg)`
      mark.current!.style.opacity = range(p, 0.12, 0.35).toFixed(3)
    },
    !reduced,
  )
  return (
    <section ref={section} className="overflow-x-clip bg-sparrow-paper py-18 text-center sm:py-40">
      <Container>
        <svg ref={mark} aria-hidden="true" viewBox={`0 0 ${PEBBLE_VIEWBOX.width} ${PEBBLE_VIEWBOX.height}`} className="mx-auto w-24 overflow-visible text-sparrow-mark sm:w-36" fill="currentColor">
          <path ref={left} d={PEBBLE_LOGO_LEFT} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
          <path ref={right} d={PEBBLE_LOGO_RIGHT} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        </svg>
        <h2 className="t-title mx-auto mt-8 max-w-[16ch] text-sparrow-ink max-sm:text-[2.625rem] sm:mt-12">{title}</h2>
        <p className="t-lead mx-auto mt-4 max-w-[42ch] text-sparrow-slate sm:mt-5">{body}</p>
        <div className="mt-6 sm:mt-8">
          <Button href={href}>{action}</Button>
        </div>
        <p className="mt-3 text-[15px] text-sparrow-slate">
          or write to <span className="select-all">{contact.email}</span>
        </p>
      </Container>
    </section>
  )
}
