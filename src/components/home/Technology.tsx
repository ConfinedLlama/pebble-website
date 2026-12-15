import { useRef, useState, type CSSProperties } from 'react'
import { Container } from '@/components/ui/Container'
import { clamp, lerp, range, smooth, useReducedMotion, useScrollProgress } from '@/lib/motion'
import { squatPose } from '@/lib/pose'
import { cn } from '@/lib/utils'

const stages = [
  { title: 'First, it finds the joints.', body: 'A pose model locates the body joints in every frame of the camera feed.', brief: 'A pose model locates them in every frame of the camera feed.' },
  { title: 'Then it measures the angles.', body: 'Those points become the joint angles that define a movement, such as the knee, hip and trunk.', brief: 'Knee, hip and trunk, all the way through the movement.' },
  { title: 'Then it judges the rep.', body: 'The models learn from correct and incorrect versions of the same exercise, labelled the way a clinician would judge them.', brief: 'It learns from correct and incorrect reps, labelled the way a clinician would.' },
]

/* A camera frame as a grid of points. Three of them turn out to be a hip, a knee and an ankle. */
const COLS = 13
const ROWS = 13
const GAP = 30
const SIZE = (COLS - 1) * GAP
const grid = Array.from({ length: COLS * ROWS }, (_, i) => ({ x: (i % COLS) * GAP, y: Math.floor(i / COLS) * GAP }))
const START = [
  { x: 6 * GAP, y: 2 * GAP },
  { x: 6 * GAP, y: 6 * GAP },
  { x: 6 * GAP, y: 10 * GAP },
]
const R = 58

/** The product's three steps, driven by scroll: points are found, they become an angle, the ring closes. */
export function Technology() {
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const joints = useRef<(SVGCircleElement | null)[]>([])
  const limbs = useRef<SVGPolylineElement>(null)
  const wedge = useRef<SVGPathElement>(null)
  const ring = useRef<SVGCircleElement>(null)
  const number = useRef<SVGTextElement>(null)
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()

  useScrollProgress(section, 'pin', (raw) => {
    const p = reduced ? 1 : raw
    setActive(clamp(Math.floor(p * 3), 0, 2))
    const bend = smooth(range(p, 0.34, 0.62))
    const pose = squatPose(0.84 * bend)
    // Hip and ankle swing around the knee, which stays in the middle of the frame.
    const limb = 4 * GAP
    const to = (from: { x: number; y: number }) => {
      const l = Math.hypot(from.x - pose.knee.x, from.y - pose.knee.y)
      return { x: START[1].x + ((from.x - pose.knee.x) / l) * limb, y: START[1].y + ((from.y - pose.knee.y) / l) * limb }
    }
    const mix = range(p, 0.28, 0.36)
    const at = [to(pose.hip), START[1], to(pose.ankle)].map((q, i) => ({ x: lerp(START[i].x, q.x, mix), y: lerp(START[i].y, q.y, mix) }))
    at.forEach((q, i) => {
      const c = joints.current[i]!
      c.cx.baseVal.value = q.x
      c.cy.baseVal.value = q.y
      c.r.baseVal.value = lerp(6, 13, smooth(range(p, i * 0.04, 0.08 + i * 0.04)))
    })
    limbs.current!.setAttribute('points', at.map((q) => `${q.x},${q.y}`).join(' '))
    const [h, k, a] = at
    const on = (q: typeof h) => {
      const l = Math.hypot(q.x - k.x, q.y - k.y)
      return `${k.x + ((q.x - k.x) / l) * R} ${k.y + ((q.y - k.y) / l) * R}`
    }
    const sweep = (h.x - k.x) * (a.y - k.y) - (h.y - k.y) * (a.x - k.x) > 0 ? 1 : 0
    wedge.current!.setAttribute('d', `M${on(h)}A${R} ${R} 0 0 ${sweep} ${on(a)}`)
    number.current!.textContent = `${Math.round(pose.angles.knee)}°`
    ring.current!.style.strokeDashoffset = String(100 - 100 * smooth(range(p, 0.68, 0.84)))
    const s = stage.current!.style
    s.setProperty('--found', String(range(p, 0, 0.2)))
    s.setProperty('--limb', String(range(p, 0.28, 0.36)))
    s.setProperty('--arc', String(range(p, 0.36, 0.44)))
    s.setProperty('--ring', String(range(p, 0.66, 0.7)))
    s.setProperty('--clear', String(range(p, 0.7, 0.78)))
    s.setProperty('--done', String(smooth(range(p, 0.8, 0.88))))
  })

  return (
    <section ref={section} id="technology" className={cn('bg-sparrow-paper', reduced ? 'py-24' : 'h-[240svh] lg:h-[360svh]')}>
      <div className={cn(!reduced && 'sticky top-0 flex h-svh flex-col overflow-hidden pt-13')}>
        <Container className="grid min-h-0 flex-1 items-center gap-x-16 gap-y-5 pt-5 pb-7 max-lg:grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-2 lg:py-6 short:grid-cols-2 short:grid-rows-[minmax(0,1fr)] short:py-4">
          <div ref={stage} aria-hidden="true" className="h-full max-h-[560px] min-h-0 w-full lg:order-2 short:order-2" style={{ '--found': 0, '--limb': 0, '--arc': 0, '--ring': 0, '--clear': 0, '--done': 0 } as CSSProperties}>
            <svg viewBox={`-30 -30 ${SIZE + 60} ${SIZE + 60}`} className="h-full w-full overflow-visible">
              <g fill="var(--sparrow-pine)" style={{ opacity: 'calc(0.42 - var(--found) * 0.14 - var(--ring) * 0.28)' }}>
                {grid.map((g, i) => (
                  <circle key={i} cx={g.x} cy={g.y} r="2.6" />
                ))}
              </g>
              <circle cx={SIZE / 2} cy={SIZE / 2} r="178" fill="none" stroke="var(--sparrow-mist)" strokeWidth="26" style={{ opacity: 'var(--ring)' }} />
              <circle ref={ring} cx={SIZE / 2} cy={SIZE / 2} r="178" fill="none" stroke="var(--sparrow-pine)" strokeWidth="26" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset="100" transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`} style={{ opacity: 'var(--ring)' }} />
              <g style={{ opacity: 'calc(1 - var(--clear))' }}>
                <polyline ref={limbs} fill="none" stroke="var(--sparrow-pine)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 'var(--limb)' }} />
                <path ref={wedge} fill="none" stroke="var(--sparrow-seafoam)" strokeWidth="9" strokeLinecap="round" style={{ opacity: 'var(--arc)' }} />
                {START.map((j, i) => (
                  <circle key={i} ref={(n) => void (joints.current[i] = n)} cx={j.x} cy={j.y} r="3" fill="#fff" stroke="var(--sparrow-pine)" strokeWidth="6" />
                ))}
                <text ref={number} x={SIZE / 2 + 34} y={SIZE / 2 + 12} fontSize="46" fontWeight="600" letterSpacing="-2" fill="var(--sparrow-ink)" style={{ opacity: 'var(--arc)' }} />
              </g>
              <g style={{ opacity: 'var(--done)' }} textAnchor="middle">
                <path d={`M${SIZE / 2 - 34} ${SIZE / 2 - 26}l24 25 45-50`} fill="none" stroke="var(--sparrow-pine)" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
                <text x={SIZE / 2} y={SIZE / 2 + 64} fontSize="38" fontWeight="600" letterSpacing="-1.2" fill="var(--sparrow-ink)">
                  Good rep
                </text>
              </g>
            </svg>
          </div>
          <div className="lg:order-1 short:order-1">
            <h2 className="text-[17px] font-medium text-sparrow-pine">How the form analysis works</h2>
            <div className={cn('grid', reduced ? 'gap-10 pt-4' : 'pt-3')}>
              {stages.map((s, i) => (
                <div
                  key={s.title}
                  className={cn(
                    'transition-[opacity,transform] duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    !reduced && 'col-start-1 row-start-1',
                    !reduced && i !== active && (i < active ? '-translate-y-8 opacity-0' : 'translate-y-8 opacity-0'),
                  )}
                >
                  <h3 className="t-title max-w-[12ch] text-sparrow-ink">{s.title}</h3>
                  <p className="t-lead mt-3 max-w-[36ch] text-sparrow-slate lg:mt-4">
                    <span className="max-lg:hidden">{s.body}</span>
                    <span className="lg:hidden">{s.brief}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </div>
    </section>
  )
}
