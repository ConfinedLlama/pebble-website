import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { bodyCode } from '@/components/anatomy/body-file'
import { EXERCISES, GROUPS, groupOf, PARTS, type Group } from '@/components/anatomy/exercises'
import type { JointName } from '@/components/anatomy/rig'
import type { Anatomy } from '@/components/anatomy/scene'
import { Container } from '@/components/ui/Container'
import { Segmented } from '@/components/ui/Segmented'
import { COMPACT, range, useMedia, useReducedMotion, useScrollProgress, useSeen } from '@/lib/motion'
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
  const compact = useMedia(COMPACT)
  const inView = useSeen(frame, 0.5)

  const [status, setStatus] = useState<'waiting' | 'ready' | 'failed'>('waiting')
  const [exercise, setExercise] = useState(EXERCISES[0].value)
  const [focus, setFocus] = useState<Group | null>(null)
  const [joint, setJoint] = useState<JointName | null>(null)
  const [hovered, setHovered] = useState<number | null>(null)
  const [shown, setShown] = useState(9) // how many of the exercise's groups have lit up so far

  const { work } = EXERCISES.find((e) => e.value === exercise)!
  const groups = Object.keys(work) as Group[]
  const { worked, focused } = useMemo(() => {
    const all = new Set<number>()
    const some = new Set<number>()
    GROUP_OF.forEach((g, i) => {
      if (!g || !work[g] || groups.indexOf(g) >= shown) return
      all.add(i)
      if (g === focus) some.add(i)
    })
    return { worked: all, focused: focus ? some : null }
    // groups follows work
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work, focus, shown])

  useEffect(() => {
    const el = frame.current!
    let gone = false
    const near = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        try {
          const { createAnatomy } = await bodyCode()
          const made = await createAnatomy({
            canvas: canvas.current!,
            parts: PARTS.length,
            still: reduced,
            markers: ([1, -1] as const).flatMap((side) => JOINTS.map((j) => ({ joint: j.name, side }))),
            onHover: setHovered,
            onFrame: (points) => {
              points.forEach((p, i) => {
                const dot = dots.current[i]
                if (dot) {
                  dot.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`
                  dot.dataset.front = String(p.front)
                  dot.dataset.side = p.x < canvas.current!.clientWidth / 2 ? 'left' : 'right'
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
      // Only once the opening pebble above is done. Setting up 3D in the middle of it would cost it frames.
      { rootMargin: '110% 0px' },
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

  // With room beside the text the muscles climb as you scroll. A phone shows the body for less of the scroll,
  // so there they sweep up by themselves as soon as it is in view.
  useScrollProgress(
    frame,
    'enter',
    (p) => {
      seen.current = range(p, 0.35, 0.95)
      anatomy.current?.reveal(seen.current)
    },
    !compact,
  )
  useEffect(() => {
    if (!compact) return
    seen.current = inView ? 1 : 0
    anatomy.current?.reveal(seen.current)
  }, [compact, inView])

  // A new exercise turns to its leading muscles, then lights its groups one after another.
  const change = (value: string) => {
    const first = Object.keys(EXERCISES.find((e) => e.value === value)!.work)[0] as Group
    setExercise(value)
    setFocus(null)
    setJoint(null)
    anatomy.current?.point(null)
    anatomy.current?.look({ yaw: GROUPS[first].face })
    if (reduced) return
    setShown(0)
  }
  useEffect(() => {
    if (shown >= groups.length) return
    const t = setTimeout(() => setShown((n) => n + 1), shown ? 160 : 380)
    return () => clearTimeout(t)
  }, [shown, groups.length])

  const whole = () => {
    setFocus(null)
    setJoint(null)
    anatomy.current?.point(null)
    anatomy.current?.look({})
  }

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
    setFocus(null)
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

  const caption = hovered !== null || focus !== null
  return (
    <section ref={section} id="muscles" data-nav="dark" className="relative overflow-hidden bg-sparrow-ink text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_80%_45%_at_50%_48%,#1b4a3e,transparent_72%)] lg:bg-[radial-gradient(ellipse_50%_60%_at_66%_48%,#1b4a3e,transparent_72%)]" />
      <Container className="relative flex min-h-[calc(100svh-3.25rem)] flex-col pt-7 pb-5 lg:grid lg:min-h-[max(100svh,820px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:content-center lg:py-16 short:grid short:grid-cols-2 short:gap-x-8">
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <h2 className="t-title max-w-[11ch] text-white">A lot happens in one rep.</h2>
          <p className="t-lead mt-5 max-w-[32ch] text-white/70 max-lg:hidden">Hover over a muscle to name it. Drag to turn the body.</p>
        </div>

        <div className="max-lg:order-3 lg:col-start-1 lg:row-start-2 short:order-none short:col-start-1">
          {/* On phones the name of a muscle goes here, under the body, so it never covers what it describes. */}
          <div aria-live="polite" className="flex min-h-[3.75rem] flex-col justify-center text-center lg:hidden">
            {caption ? (
              <>
                <p className="text-[17px] leading-tight font-semibold tracking-[-0.02em]">{title}</p>
                <p className="mt-0.5 text-[15px] leading-tight text-white/70">{role ?? 'Not one of the main muscles here.'}</p>
              </>
            ) : (
              <p className="text-[15px] text-white/70">{status === 'ready' ? 'Tap a muscle to name it. Drag to turn.' : status === 'waiting' ? 'Loading the body' : ''}</p>
            )}
          </div>
          <Segmented label="Exercise" dark options={EXERCISES} value={exercise} onChange={change} className="mt-1 max-w-[400px] max-lg:mx-auto lg:mt-8" />
          <ul className="swipe mt-2.5 gap-2 max-lg:-mx-5 max-lg:px-5 max-lg:[scroll-snap-type:none] sm:max-lg:-mx-8 sm:max-lg:px-8 lg:mt-7 lg:block lg:max-w-[400px] lg:overflow-visible">
            {groups.map((g) => (
              <li key={g} className="lg:border-b lg:border-white/10">
                <button
                  type="button"
                  aria-pressed={g === focus}
                  onClick={() => choose(g)}
                  className={cn(
                    'flex min-h-11 w-full items-center gap-3 text-left text-[15px] font-medium transition-colors max-lg:rounded-full max-lg:px-4 lg:min-h-13 lg:text-[17px]',
                    g === focus ? 'text-[#7df0c8] max-lg:bg-[#7df0c8] max-lg:text-sparrow-ink' : 'text-white/80 hover:text-white max-lg:bg-white/10',
                    group === g && g !== focus && 'text-[#7df0c8]',
                  )}
                >
                  <span className={cn('h-2 w-2 shrink-0 rounded-full transition-transform duration-300 max-lg:hidden', group === g ? 'scale-150 bg-[#7df0c8]' : 'bg-sparrow-seafoam/70')} />
                  {GROUPS[g].label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div
          ref={frame}
          className="relative min-h-[14.5rem] flex-1 max-lg:order-2 max-lg:-mx-5 max-lg:mt-1 sm:max-lg:-mx-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[min(90svh,880px)] short:order-none short:col-start-2 short:row-span-2 short:row-start-1 short:mx-0"
        >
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
            className={cn(
              'absolute inset-0 h-full w-full cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing lg:[mask-image:linear-gradient(transparent,#000_9%,#000_91%,transparent),linear-gradient(90deg,transparent,#000_9%,#000_91%,transparent)] lg:[mask-composite:intersect]',
              joint && 'max-lg:[mask-image:linear-gradient(transparent,#000_12%,#000_88%,transparent)]',
              status === 'ready' ? 'opacity-100' : 'opacity-0',
            )}
          />
          {status === 'waiting' && (
            <span aria-hidden="true" className="absolute top-1/2 left-1/2 -mt-5 -ml-5 h-10 w-10 animate-spin rounded-full border-[3px] border-white/15 border-t-sparrow-mint motion-reduce:animate-none" />
          )}
          {status === 'ready' && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <svg aria-hidden="true" width="100%" height="100%" className="absolute inset-0">
                {[0, 1].map((s) => (
                  <polyline key={s} ref={(n) => void (lines.current[s] = n)} className={s ? 'max-lg:hidden' : undefined} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="2 6" strokeLinecap="round" />
                ))}
              </svg>
              {/* A mouse can use the dot. A finger uses the label beside the body, so taps on the body reach the muscles. */}
              {[0, 1].flatMap((side) =>
                JOINTS.map((j, i) => (
                  <button
                    key={`${side}${j.name}`}
                    ref={(n) => void (dots.current[side * 3 + i] = n)}
                    type="button"
                    tabIndex={side ? -1 : undefined}
                    aria-hidden={side ? true : undefined}
                    aria-label={side ? undefined : `Look closer at the ${j.name}`}
                    aria-pressed={joint === j.name}
                    onClick={() => zoom(j.name)}
                    className={cn('node group absolute top-0 left-0 h-0 w-0', side && 'max-lg:hidden')}
                  >
                    <span className="absolute -top-[22px] -left-[22px] flex h-11 w-11 items-center justify-center pointer-fine:pointer-events-auto">
                      <span className={cn('h-3.5 w-3.5 rounded-full border-2 border-white transition-[background-color,scale] duration-300 group-hover:scale-125', joint === j.name ? 'scale-125 bg-white' : 'bg-sparrow-pine')} />
                    </span>
                    {side === 0 && (
                      <span className={cn('node-label pointer-events-auto absolute -top-[22px] flex h-11 items-center px-2', focus && 'max-lg:pointer-events-none max-lg:opacity-0')}>
                        <span className="rounded-full bg-sparrow-ink/75 px-2.5 py-1 text-[13px] font-medium whitespace-nowrap">{j.label}</span>
                      </span>
                    )}
                  </button>
                )),
              )}
            </div>
          )}
          {(joint || focus) && (
            <button type="button" onClick={whole} className="absolute top-2 right-5 z-10 min-h-11 rounded-full bg-white/15 px-4 text-sm font-medium backdrop-blur-md transition-colors hover:bg-white/25 sm:right-8 lg:hidden">
              Whole body
            </button>
          )}
          {status === 'failed' && <p className="absolute inset-0 flex items-center justify-center px-8 text-center text-white/70">The 3D view needs WebGL, which this browser has turned off.</p>}
          <div
            aria-hidden={compact || undefined}
            aria-live={compact ? undefined : 'polite'}
            className={cn(
              'pointer-events-none absolute top-[16%] right-4 w-60 rounded-2xl bg-white/95 p-4 text-sparrow-ink transition-[opacity,transform] duration-300 max-lg:hidden xl:-right-6',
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
