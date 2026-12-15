import { useRef, type CSSProperties } from 'react'
import { PEBBLE_SILHOUETTE, PEBBLE_VIEWBOX } from '@/components/brand/pebble-paths'
import { Container } from '@/components/ui/Container'
import { range, useReducedMotion, useScrollProgress } from '@/lib/motion'
import { cn } from '@/lib/utils'

const HOURS = 7 * 24
const APPOINTMENT = 24 + 10 // Tuesday, 10am
const { width, height } = PEBBLE_VIEWBOX

/**
 * A week drawn as 168 pebbles, one per hour. Scrolling lets the week pass from the appointment onwards.
 * Each pebble works out its own opacity in CSS from a single variable, so a frame costs one style write.
 */
export function WeekGap() {
  const section = useRef<HTMLElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const closing = useRef<HTMLParagraphElement>(null)
  const reduced = useReducedMotion()

  useScrollProgress(
    section,
    'pin',
    (p) => {
      const t = reduced ? 1 : range(p, 0.06, 0.8)
      section.current!.style.setProperty('--t', t.toFixed(4))
      count.current!.textContent = String(Math.round(t * (HOURS - 1)))
      const c = reduced ? 1 : range(p, 0.78, 0.92)
      closing.current!.style.opacity = String(c)
      closing.current!.style.transform = `translateY(${(1 - c) * 16}px)`
    },
  )

  return (
    <section ref={section} className={reduced ? 'py-28' : 'h-[190svh] md:h-[260svh]'} style={{ '--t': 0 } as CSSProperties}>
      <div className={cn('flex flex-col justify-center', !reduced && 'sticky top-0 h-svh pt-13')}>
        <Container>
          <h2 className="t-title text-sparrow-ink">
            One hour with you.
            <br />
            <span className="tnum text-sparrow-slate">
              <span className="sr-only">167</span>
              <span ref={count} aria-hidden="true">0</span> without.
            </span>
          </h2>
          <svg aria-hidden="true" className="absolute h-0 w-0">
            <path id="week-pebble" d={PEBBLE_SILHOUETTE} />
          </svg>
          <div aria-hidden="true" className="mt-[4svh] grid grid-cols-12 gap-[clamp(3px,0.6vw,9px)] md:grid-cols-24">
            {Array.from({ length: HOURS }, (_, i) => {
              const since = (i - APPOINTMENT + HOURS) % HOURS
              return (
                <svg
                  key={i}
                  // Safari gives an SVG without a width and a viewBox its default 300 by 150 pixels.
                  viewBox={`0 0 ${width} ${height}`}
                  className={cn('block h-auto w-full min-w-0', since ? 'text-sparrow-seafoam' : 'scale-125 text-sparrow-pine')}
                  style={{
                    rotate: `${((i * 47) % 41) - 20}deg`,
                    opacity: since ? `clamp(0.16, calc((var(--t) * 1.06 - ${(since / HOURS).toFixed(4)}) * 22), 1)` : 1,
                  }}
                  fill="currentColor"
                >
                  <use href="#week-pebble" />
                </svg>
              )
            })}
          </div>
          <p ref={closing} className="t-lead mt-[4svh] max-w-[46ch] text-sparrow-slate">
            See a patient for an hour a week and the rest of it happens without you. <span className="text-sparrow-ink">Pebble covers that part.</span>
          </p>
        </Container>
      </div>
    </section>
  )
}
