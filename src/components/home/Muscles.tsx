import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { EXERCISES, GROUPS, groupOf, PARTS, type Group } from '@/components/anatomy/exercises'
import type { Anatomy, JointName } from '@/components/anatomy/scene'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { Segmented } from '@/components/ui/Segmented'
import { range, useReducedMotion, useScrollProgress } from '@/lib/motion'
import { cn } from '@/lib/utils'

const JOINTS: { name: JointName; label: string }[] = [
  { name: 'hip', label: 'Hip' },
  { name: 'knee', label: 'Knee' },
  { name: 'ankle', label: 'Ankle' },
]
const GROUP_OF = PARTS.map((_, i) => groupOf(i))

/**
 * The body behind one exercise. The 3D scene and its model are fetched only when this section is close, and
 * drawn only while it is on screen. Everything a pointer can do is also possible with the buttons.
 */
export function Muscles() {
  const section = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const dots = useRef<(HTMLButtonElement | null)[]>([])
  const lines = useRef<(SVGPolylineElement | null)[]>([])
  const anatomy = useRef<Anatomy | null>(null)
  const seen = useRef(0)
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const reduced = useReducedMotion()

  const [status, setStatus] = useState<'waiting' | 'ready' | 'failed'>('waiting')
  const [exercise, setExercise] = useState(EXERCISES[0].value)
  const [focus, setFocus] = useState<Group | null>(null)
  const [joint, setJoint] = useState<JointName | null>(null)
  const [hovered, setHovered] = useState<number | null>(null)

  const { work } = EXERCISES.find((e) => e.value === exercise)!
  const groups = Object.keys(work) as Group[]
  const { worked, focused } = useMemo(() => {
    const all = new Set<number>()
    const some = new Set<number>()
    GROUP_OF.forEach((g, i) => {
      if (!g || !work[g]) return
      all.add(i)
      if (g === focus) some.add(i)
    })
    return { worked: all, focused: focus ? some : null }
  }, [work, focus])

  useEffect(() => {
    const el = frame.current!
    let gone = false
    const near = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        try {
          const { createAnatomy } = await import('@/components/anatomy/scene')
          const made = await createAnatomy({
            canvas: canvas.current!,
            parts: PARTS.length,
            still: reduced,
            onHover: setHovered,
            onFrame: (points) => {
              points.forEach((p, i) => {
                const dot = dots.current[i]
                if (dot) {
                  dot.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`
                  dot.dataset.front = String(p.front)
                }
              })
              for (const s of [0, 1]) {
                lines.current[s]?.setAttribute('points', points.slice(s * 3, s * 3 + 3).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '))
              }
            },
          })
          if (gone) return made.dispose()
          anatomy.current = made
          made.reveal(seen.current)
          setStatus('ready')
        } catch (error) {
          console.warn('The anatomy diagram could not start.', error)
          if (!gone) setStatus('failed')
        }
      },
      { rootMargin: '900px 0px' },
    )
    near.observe(el)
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
    on.observe(frame.current!)
    return () => on.disconnect()
  }, [status])

  useEffect(() => anatomy.current?.light(worked, focused), [worked, focused, status])

  useScrollProgress(frame, 'enter', (p) => {
    seen.current = range(p, 0.35, 0.95)
    anatomy.current?.reveal(seen.current)
  })

  const choose = (g: Group) => {
    const next = g === focus ? null : g
    setFocus(next)
    setJoint(null)
    anatomy.current?.point(null)
    anatomy.current?.look(next ? { yaw: GROUPS[next].face } : {})
  }
  const zoom = (j: JointName) => {
    const next = j === joint ? null : j
    setJoint(next)
    anatomy.current?.point(null)
    anatomy.current?.look(next ? { joint: next } : {})
  }

  const at = (e: PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const onMove = (e: PointerEvent) => {
    const p = press.current
    if (p) {
      const dx = e.clientX - p.x
      if (!p.moved && Math.abs(dx) < 5) return
      p.moved = true
      p.x = e.clientX
      anatomy.current?.turn(dx)
    } else if (e.pointerType !== 'touch') anatomy.current?.point(at(e))
  }
  const onUp = (e: PointerEvent) => {
    const p = press.current
    press.current = null
    anatomy.current?.release()
    if (p && !p.moved) anatomy.current?.point(at(e))
  }

  const group = hovered === null ? focus : (GROUP_OF[hovered] ?? null)
  const title = hovered !== null ? PARTS[hovered].name : focus ? GROUPS[focus].label : null
  const role = group ? work[group] : undefined

  return (
    <section ref={section} id="muscles" className="relative overflow-hidden bg-sparrow-ink text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_50%_60%_at_66%_48%,#1b4a3e,transparent_72%)]" />
      <Container className="relative grid grid-cols-1 pt-20 pb-14 lg:min-h-[max(100svh,820px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:content-center lg:py-16">
        <Reveal className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <h2 className="t-title max-w-[11ch] text-white">A lot happens in one rep.</h2>
          <p className="t-lead mt-5 max-w-[32ch] text-white/70">
            <span className="pointer-coarse:hidden">Hover over a muscle to name it.</span>
            <span className="pointer-fine:hidden">Tap a muscle to name it.</span> Drag to turn the body.
          </p>
        </Reveal>

        <div className="max-lg:order-3 lg:col-start-1 lg:row-start-2">
          <Segmented
            label="Exercise"
            dark
            options={EXERCISES}
            value={exercise}
            onChange={(v) => {
              setExercise(v)
              setFocus(null)
              setJoint(null)
              anatomy.current?.point(null)
              anatomy.current?.look({})
            }}
            className="max-w-[400px] lg:mt-8"
          />
          <ul className="swipe mt-3 gap-2 max-lg:-mx-5 max-lg:px-5 max-lg:[scroll-snap-type:none] sm:max-lg:-mx-8 sm:max-lg:px-8 lg:mt-7 lg:block lg:max-w-[400px] lg:overflow-visible">
            {groups.map((g) => (
              <li key={g} className="lg:border-b lg:border-white/10">
                <button
                  type="button"
                  aria-pressed={g === focus}
                  onClick={() => choose(g)}
                  className={cn(
                    'flex min-h-11 w-full items-center gap-3 text-left text-[15px] font-medium transition-colors max-lg:rounded-full max-lg:bg-white/10 max-lg:px-4 lg:min-h-13 lg:text-[17px]',
                    g === focus ? 'text-[#7df0c8] max-lg:bg-white/20' : 'text-white/80 hover:text-white',
                    group === g && 'text-[#7df0c8]',
                  )}
                >
                  <span className={cn('h-2 w-2 shrink-0 rounded-full transition-transform duration-300', group === g ? 'scale-150 bg-[#7df0c8]' : 'bg-sparrow-seafoam/70')} />
                  {GROUPS[g].label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div ref={frame} className="relative h-[min(62svh,620px)] max-lg:order-2 max-lg:-mx-5 max-lg:my-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[min(90svh,880px)]">
          <canvas
            ref={canvas}
            role="img"
            aria-label="A turning 3D body. The muscles this exercise works are lit."
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              press.current = { x: e.clientX, y: e.clientY, moved: false }
            }}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={() => {
              press.current = null
              anatomy.current?.release()
            }}
            onPointerLeave={(e) => e.pointerType !== 'touch' && anatomy.current?.point(null)}
            className={cn('absolute inset-0 h-full w-full cursor-grab touch-pan-y [mask-image:linear-gradient(transparent,#000_9%,#000_91%,transparent),linear-gradient(90deg,transparent,#000_9%,#000_91%,transparent)] [mask-composite:intersect] transition-opacity duration-1000 active:cursor-grabbing', status === 'ready' ? 'opacity-100' : 'opacity-0')}
          />
          {status === 'ready' && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <svg aria-hidden="true" className="absolute inset-0 h-full w-full">
                {[0, 1].map((s) => (
                  <polyline key={s} ref={(n) => void (lines.current[s] = n)} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="2 6" strokeLinecap="round" />
                ))}
              </svg>
              {[0, 1].flatMap((side) =>
                JOINTS.map((j, i) => (
                  <button
                    key={`${side}${j.name}`}
                    ref={(n) => void (dots.current[side * 3 + i] = n)}
                    type="button"
                    tabIndex={side ? -1 : undefined}
                    aria-hidden={side ? true : undefined}
                    aria-pressed={joint === j.name}
                    onClick={() => zoom(j.name)}
                    className="node group pointer-events-auto absolute top-0 left-0 -mt-[22px] -ml-[22px] flex h-11 w-11 items-center justify-center"
                  >
                    <span className={cn('h-3.5 w-3.5 rounded-full border-2 border-white transition-[background-color,scale] duration-300 group-hover:scale-125', joint === j.name ? 'scale-125 bg-white' : 'bg-sparrow-pine')} />
                    {side === 0 && <span className="node-label absolute left-9 rounded-full bg-sparrow-ink/75 px-2.5 py-1 text-[13px] font-medium whitespace-nowrap">{j.label}</span>}
                  </button>
                )),
              )}
            </div>
          )}
          {status === 'failed' && <p className="absolute inset-0 flex items-center justify-center text-white/70">The 3D view needs WebGL, which this browser has turned off.</p>}
          <div
            aria-live="polite"
            className={cn(
              'pointer-events-none absolute inset-x-5 bottom-2 rounded-2xl bg-white/95 p-4 text-sparrow-ink transition-[opacity,transform] duration-300 sm:inset-x-auto sm:right-4 sm:bottom-auto sm:top-[16%] sm:w-60 xl:-right-6',
              title ? 'opacity-100' : 'translate-y-2 opacity-0',
            )}
          >
            <p className="text-[17px] font-semibold tracking-[-0.02em]">{title}</p>
            {role && <p className="mt-1 text-[15px] leading-snug text-sparrow-slate">{role}</p>}
          </div>
        </div>
      </Container>
    </section>
  )
}
