import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { bodyCode } from '@/components/anatomy/body-file'
import { groupOf, PARTS } from '@/components/anatomy/exercises'
import type { Anatomy, Marker, Projected, View } from '@/components/anatomy/scene'
import { Container } from '@/components/ui/Container'
import { clamp, range, smooth, useReducedMotion, useScrollProgress } from '@/lib/motion'
import { squatPose } from '@/lib/pose'
import { cn } from '@/lib/utils'

const stages = [
  { title: 'First, it finds the joints.', body: 'A pose model locates the body joints in every frame of the camera feed.', brief: 'A pose model locates them in every frame of the camera feed.' },
  { title: 'Then it measures the angles.', body: 'Those points become the joint angles that define a movement, such as the knee, hip and trunk.', brief: 'Knee, hip and trunk, all the way through the movement.' },
  { title: 'Then it judges the rep.', body: 'The models learn from correct and incorrect versions of the same exercise, labelled the way a clinician would judge them.', brief: 'It learns from correct and incorrect reps, labelled the way a clinician would.' },
]

/* The body faces the words, side on, so its near side carries the markers. */
const NAMES = ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'] as const
const MARKERS: Marker[] = NAMES.map((joint) => ({ joint, side: 1 }))
const LINKS = [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5]]
const ORDER = [5, 4, 3, 0, 1, 2] // found from the floor up
const VIEW: View = { yaw: 1.12, target: [0, 0.84, 0.02], distance: 4.15 }
/** For the last step: back far enough for the whole squat to sit inside the ring, and clear of the label on small screens. */
const inRing = ({ clientWidth: w, clientHeight: h }: HTMLElement): View => {
  const small = Math.min(w, h) < 480
  return { yaw: 1.12, target: [0, small ? 0.5 : 0.66, 0.08], distance: (small ? 4.7 : 3.75) * Math.max(1, h / w) }
}
const DEPTH = 0.84
const WORKED = new Set(PARTS.flatMap((_, i) => (['quads', 'glutes', 'hamstrings', 'adductors', 'calves'].includes(groupOf(i) ?? '') ? [i] : [])))
const NONE = new Set<number>()

/**
 * The product's three steps on a real body, driven by scroll: its joints are found, it squats while they are
 * measured, and the ring closes on a good rep. The markers are placed by the same rules that bend the body.
 */
export function Technology() {
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const dots = useRef<(SVGGElement | null)[]>([])
  const links = useRef<(SVGLineElement | null)[]>([])
  const wedge = useRef<SVGPathElement>(null)
  const number = useRef<HTMLParagraphElement>(null)
  const ring = useRef<SVGCircleElement>(null)
  const anatomy = useRef<Anatomy | null>(null)
  const at = useRef(0) // scroll progress, read by the frame below
  const [active, setActive] = useState(0)
  const [status, setStatus] = useState<'waiting' | 'ready' | 'failed'>('waiting')
  const reduced = useReducedMotion()

  useScrollProgress(section, 'pin', (raw) => {
    const p = reduced ? 1 : raw
    at.current = p
    setActive(clamp(Math.floor(p * 3), 0, 2))
    anatomy.current?.squat(DEPTH * smooth(range(p, 0.36, 0.64)))
    anatomy.current?.light(p > 0.7 ? WORKED : NONE, null)
    anatomy.current?.look(p > 0.64 ? inRing(stage.current!) : VIEW)
    ring.current!.style.strokeDashoffset = String(100 - 100 * smooth(range(p, 0.68, 0.84)))
    const s = stage.current!.style
    s.setProperty('--angle', String(range(p, 0.35, 0.42)))
    s.setProperty('--ring', String(range(p, 0.66, 0.7)))
    s.setProperty('--done', String(smooth(range(p, 0.8, 0.88))))
  })

  // Runs with every drawn frame, so the markers never drift from the body.
  const mark = useRef((points: Projected[]) => {
    const p = at.current
    const found = ORDER.map((_, i) => smooth(range(p, i * 0.035, 0.07 + i * 0.035)))
    points.forEach((q, i) => {
      const f = found[ORDER.indexOf(i)]
      dots.current[i]?.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${(0.4 + 0.6 * f).toFixed(3)})`)
      dots.current[i]?.setAttribute('opacity', f.toFixed(3))
    })
    LINKS.forEach(([a, b], i) => {
      const l = links.current[i]
      if (!l) return
      l.x1.baseVal.value = points[a].x
      l.y1.baseVal.value = points[a].y
      l.x2.baseVal.value = points[b].x
      l.y2.baseVal.value = points[b].y
      l.setAttribute('opacity', Math.min(found[ORDER.indexOf(a)], found[ORDER.indexOf(b)]).toFixed(3))
    })
    const [hip, knee, ankle] = [points[3], points[4], points[5]]
    const r = Math.hypot(hip.x - knee.x, hip.y - knee.y) * 0.36
    const on = (q: Projected) => {
      const l = Math.hypot(q.x - knee.x, q.y - knee.y) || 1
      return [knee.x + ((q.x - knee.x) / l) * r, knee.y + ((q.y - knee.y) / l) * r].map((v) => v.toFixed(1)).join(' ')
    }
    const sweep = (hip.x - knee.x) * (ankle.y - knee.y) - (hip.y - knee.y) * (ankle.x - knee.x) > 0 ? 1 : 0
    wedge.current?.setAttribute('d', `M${knee.x.toFixed(1)} ${knee.y.toFixed(1)}L${on(hip)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${sweep} ${on(ankle)}Z`)
    if (number.current) {
      number.current.style.transform = `translate(${knee.x.toFixed(1)}px, ${knee.y.toFixed(1)}px)`
      number.current.firstElementChild!.textContent = `${Math.round(squatPose(DEPTH * smooth(range(p, 0.36, 0.64))).angles.knee)}°`
    }
  })

  useEffect(() => {
    let gone = false
    const near = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        try {
          const { createAnatomy } = await bodyCode()
          const made = await createAnatomy({ canvas: canvas.current!, parts: PARTS.length, still: reduced, markers: MARKERS, view: VIEW, sway: false, onFrame: (q) => mark.current(q) })
          if (gone) return made.dispose()
          anatomy.current = made
          made.reveal(1)
          made.squat(DEPTH * smooth(range(at.current, 0.36, 0.64)))
          made.light(at.current > 0.7 ? WORKED : NONE, null)
          if (at.current > 0.64) made.look(inRing(stage.current!))
          setStatus('ready')
        } catch (error) {
          console.warn('The body could not be drawn.', error)
          if (!gone) setStatus('failed')
        }
      },
      { rootMargin: '90% 0px' },
    )
    near.observe(section.current!)
    return () => {
      gone = true
      near.disconnect()
      anatomy.current?.dispose()
      anatomy.current = null
    }
  }, [reduced])

  useEffect(() => {
    if (status !== 'ready') return
    const on = new IntersectionObserver(([e]) => anatomy.current?.run(e.isIntersecting))
    on.observe(stage.current!)
    return () => on.disconnect()
  }, [status])

  // Links to this section land a little way in, where it is pinned and the joints have been found.
  return (
    <section ref={section} id="technology" data-nav="dark" className={cn('bg-sparrow-ink text-white', reduced ? 'py-24' : 'h-[260svh] scroll-mt-[calc(-45svh-3.25rem)] lg:h-[360svh] lg:scroll-mt-[calc(-65svh-3.25rem)]')}>
      <div className={cn('relative', !reduced && 'sticky top-0 flex h-svh flex-col overflow-hidden pt-13')}>
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_80%_45%_at_50%_36%,#1b4a3e,transparent_72%)] lg:bg-[radial-gradient(ellipse_50%_60%_at_70%_50%,#1b4a3e,transparent_72%)] short:bg-[radial-gradient(ellipse_50%_70%_at_74%_50%,#1b4a3e,transparent_72%)]" />
        <Container className="relative grid min-h-0 flex-1 items-center gap-x-10 gap-y-3 pt-2 pb-7 max-lg:grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:py-6 short:grid-cols-2 short:grid-rows-[minmax(0,1fr)] short:py-3">
          <div
            ref={stage}
            aria-hidden="true"
            className={cn('relative min-h-0 w-full max-lg:-mx-5 max-lg:w-[calc(100%+2.5rem)] lg:order-2 short:order-2 short:mx-0 short:w-full', reduced ? 'h-[480px]' : 'h-full max-h-[760px]')}
            style={{ '--angle': 0, '--ring': 0, '--done': 0 } as CSSProperties}
          >
            <svg viewBox="0 0 200 200" width="100%" height="100%" className="absolute inset-0" style={{ opacity: 'var(--ring)' }}>
              <circle cx="100" cy="100" r="93" fill="none" stroke="#fff" strokeOpacity="0.09" strokeWidth="7" />
              <circle ref={ring} cx="100" cy="100" r="93" fill="none" stroke="#7df0c8" strokeWidth="7" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset="100" transform="rotate(-90 100 100)" />
            </svg>
            <canvas ref={canvas} className={cn('absolute inset-0 h-full w-full transition-opacity duration-700', status === 'ready' ? 'opacity-100' : 'opacity-0')} />
            {status === 'ready' && (
              <>
                <svg width="100%" height="100%" className="absolute inset-0 overflow-visible">
                  <path ref={wedge} fill="#fff" fillOpacity="0.3" style={{ opacity: 'var(--angle)' }} />
                  <g stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
                    {LINKS.map((_, i) => (
                      <line key={i} ref={(n) => void (links.current[i] = n)} opacity="0" />
                    ))}
                  </g>
                  {MARKERS.map((m, i) => (
                    <g key={m.joint} ref={(n) => void (dots.current[i] = n)} opacity="0">
                      <circle r="13" fill="#7df0c8" fillOpacity="0.25" />
                      <circle r="6.5" fill="#0f6b57" stroke="#fff" strokeWidth="2.5" />
                    </g>
                  ))}
                </svg>
                <p ref={number} className="absolute top-0 left-0 h-0 w-0" style={{ opacity: 'calc(var(--angle) * (1 - var(--done)))' }}>
                  <span className="tnum absolute right-6 bottom-1 rounded-2xl bg-sparrow-ink/70 px-2.5 text-[clamp(1.75rem,4vw,3rem)] leading-tight font-semibold tracking-[-0.04em]" />
                </p>
              </>
            )}
            <p
              className="absolute bottom-[3%] left-1/2 flex items-center gap-2 rounded-full bg-[#7df0c8] py-2 pr-5 pl-4 text-[17px] font-semibold whitespace-nowrap text-sparrow-ink"
              style={{ opacity: 'var(--done)', transform: 'translate(-50%, calc((1 - var(--done)) * 12px))' }}
            >
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3 8.5 3.2 3.2L13 4.8" />
              </svg>
              Good rep
            </p>
          </div>
          <div className="lg:order-1 short:order-1">
            <h2 className="text-[17px] font-medium text-sparrow-mint">How the form analysis works</h2>
            <div className={cn('grid', reduced ? 'gap-10 pt-4' : 'pt-2 lg:pt-3')}>
              {stages.map((s, i) => (
                <div
                  key={s.title}
                  className={cn(
                    'transition-[opacity,transform] duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    !reduced && 'col-start-1 row-start-1',
                    !reduced && i !== active && (i < active ? '-translate-y-8 opacity-0' : 'translate-y-8 opacity-0'),
                  )}
                >
                  <h3 className="t-title max-w-[12ch] text-white">{s.title}</h3>
                  <p className="t-lead mt-3 max-w-[36ch] text-white/70 lg:mt-4">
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
