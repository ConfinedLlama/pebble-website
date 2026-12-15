import { useRef, type CSSProperties } from 'react'
import { PEBBLE_SILHOUETTE, PEBBLE_VIEWBOX } from '@/components/brand/pebble-paths'
import { Container } from '@/components/ui/Container'
import { range, SHORT, useMedia, useReducedMotion, useScrollProgress } from '@/lib/motion'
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
  const reduced = useReducedMotion()
  const short = useMedia(SHORT)
  const still = reduced || short

  useScrollProgress(section, 'pin', (p) => section.current!.style.setProperty('--t', (still ? 1 : range(p, 0.02, 0.8)).toFixed(4)))

  return (
    <section ref={section} className={still ? 'py-16 sm:py-28 short:py-10' : 'h-[170svh] md:h-[260svh]'} style={{ '--t': still ? 1 : 0 } as CSSProperties}>
      <div className={cn('flex flex-col justify-center overflow-hidden', !still && 'sticky top-0 h-svh pt-13')}>
        <Container className="short:grid short:grid-cols-2 short:items-center short:gap-x-8">
          <div>
            <h2 className="t-title text-sparrow-ink">
              One hour with you.
              <br />
              167 <span className="text-sparrow-slate">without.</span>
            </h2>
            <p className="t-lead mt-5 hidden text-sparrow-slate short:block">Pebble covers that part.</p>
          </div>
          <svg aria-hidden="true" className="absolute h-0 w-0">
            <path id="week-pebble" d={PEBBLE_SILHOUETTE} />
          </svg>
          <div aria-hidden="true" className="mt-5 grid grid-cols-14 gap-[clamp(3px,0.6vw,9px)] md:mt-[4svh] md:grid-cols-24 short:mt-0 short:grid-cols-14">
            {Array.from({ length: HOURS }, (_, i) => {
              const since = (i - APPOINTMENT + HOURS) % HOURS
              return (
                <svg
                  key={i}
                  // Safari gives an SVG without a width and a viewBox its default 300 by 150 pixels.
                  viewBox={`0 0 ${width} ${height}`}
                  className={cn('block h-auto w-full min-w-0 overflow-visible', since ? 'text-sparrow-seafoam' : 'scale-125 text-sparrow-pine')}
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
          <p className="t-lead mt-5 max-w-[46ch] text-sparrow-slate md:mt-[4svh] short:hidden">
            See a patient for an hour a week and the rest of it happens without you. <span className="text-sparrow-ink">Pebble covers that part.</span>
          </p>
        </Container>
      </div>
    </section>
  )
}
