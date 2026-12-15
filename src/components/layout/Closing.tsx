import { useRef } from 'react'
import { PEBBLE_SILHOUETTE, PEBBLE_VIEWBOX } from '@/components/brand/pebble-paths'
import { PebbleBuddy } from '@/components/helper/PebbleBuddy'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { links } from '@/config/site.js'
import { useSeen } from '@/lib/motion'

const stones = [
  { w: 250, fill: 'var(--sparrow-tide)', tilt: 2, flip: true },
  { w: 190, fill: 'var(--sparrow-seafoam)', tilt: -5, flip: false },
]

/** A small cairn builds itself, with Pebble landing on top, then the ask. */
export function Closing({ title, body, action }: { title: string; body: string; action: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useSeen(ref, 0.5)
  return (
    <section className="overflow-x-clip bg-white py-24 text-center sm:py-36">
      <Container>
        <div ref={ref} aria-hidden="true" data-seen={seen} className="cairn mx-auto flex h-[370px] w-[270px] flex-col-reverse items-center">
          {stones.map((s, i) => (
            <div key={i} className="stone -mt-3 shrink-0" style={{ width: s.w, animationDelay: `${i * 160}ms` }}>
              <svg viewBox={`0 0 ${PEBBLE_VIEWBOX.width} ${PEBBLE_VIEWBOX.height}`} preserveAspectRatio="none" style={{ height: s.w * 0.5, width: s.w, transform: `rotate(${s.tilt}deg) scaleX(${s.flip ? -1 : 1})` }}>
                <path d={PEBBLE_SILHOUETTE} fill={s.fill} />
              </svg>
            </div>
          ))}
          <div className="stone -mt-3" style={{ animationDelay: '360ms' }}>
            <PebbleBuddy track className="w-[158px]" />
          </div>
        </div>
        <h2 className="t-title mx-auto mt-10 max-w-[16ch] text-sparrow-ink">{title}</h2>
        <p className="t-lead mx-auto mt-5 max-w-[42ch] text-sparrow-slate">{body}</p>
        <div className="mt-8">
          <Button href={links.demo}>{action}</Button>
        </div>
      </Container>
    </section>
  )
}
