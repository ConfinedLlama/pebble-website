import { useRef, useState, type PointerEvent } from 'react'
import { PoseFigure, type FigureHandle } from '@/components/product/PoseFigure'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { Segmented } from '@/components/ui/Segmented'
import { clamp, lerp, useReducedMotion, useTicker } from '@/lib/motion'
import { cueFor, LIMITS, newRepState, squatDepth, squatPose, stepRep, type Cue, type RepState } from '@/lib/pose'
import { cn } from '@/lib/utils'

const SAMPLES = 150
const TRACE = { w: 300, h: 90 }
const traceY = (knee: number) => ((180 - knee) / 115) * TRACE.h
const FORMS = [
  { value: 'good', label: 'Good form' },
  { value: 'lean', label: 'Leaning' },
] as const

const TONES = { neutral: 'text-white', good: 'text-sparrow-mint', warn: 'text-[#ffd79a]' }

const facts = [
  { title: 'Corrected during the rep', body: 'A cue comes the moment a joint angle drifts out of range.' },
  { title: 'Counted for them', body: 'Sets, reps and hold times are logged as they happen.' },
  { title: 'Nothing to wear', body: 'A phone camera and enough floor space. No straps or sensors.' },
]

/** A squat the visitor controls. The angle, cue and count all run on the engine in lib/pose.ts. */
export function MovementLab() {
  const root = useRef<HTMLDivElement>(null)
  const figure = useRef<FigureHandle>(null)
  const angle = useRef<HTMLSpanElement>(null)
  const trunk = useRef<HTMLSpanElement>(null)
  const trace = useRef<SVGPolylineElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const history = useRef<number[]>(Array(SAMPLES).fill(176))
  const since = useRef(0)
  const depth = useRef({ now: 0, target: 0 })
  const tilt = useRef(0)
  const drag = useRef<{ y: number; from: number } | null>(null)
  const state = useRef<RepState>(newRepState())
  const reduced = useReducedMotion()

  const [auto, setAuto] = useState(!reduced)
  const [form, setForm] = useState<'good' | 'lean'>('good')
  const [cue, setCue] = useState<Cue>({ text: 'Ready when you are', tone: 'neutral' })
  const [reps, setReps] = useState<RepState['reps']>([])

  useTicker(root, (dt, t) => {
    const d = depth.current
    if (auto) d.target = squatDepth(t)
    d.now = lerp(d.now, d.target, 1 - Math.exp(-dt * 16))
    tilt.current = lerp(tilt.current, form === 'lean' ? 1 : 0, 1 - Math.exp(-dt * 6))
    const pose = squatPose(d.now, tilt.current)
    figure.current?.draw(pose)
    angle.current!.textContent = String(Math.round(pose.angles.knee))
    trunk.current!.textContent = String(Math.round(pose.angles.trunk))
    if (auto) slider.current!.value = String(Math.round(d.now * 100))

    const next = cueFor(pose.angles)
    setCue((c) => (c.text === next.text ? c : next))
    const before = state.current
    state.current = stepRep(before, pose.angles)
    if (state.current.reps !== before.reps) setReps(state.current.reps)

    // Sample on a fixed clock so the trace moves at the same speed on every screen.
    since.current += dt
    if (since.current < 1 / 30) return
    since.current = 0
    const h = history.current
    h.push(pose.angles.knee)
    h.shift()
    trace.current!.setAttribute('points', h.map((k, i) => `${((i / (SAMPLES - 1)) * TRACE.w).toFixed(1)},${traceY(k).toFixed(1)}`).join(' '))
  })

  const take = (value: number) => {
    setAuto(false)
    depth.current.target = clamp(value)
  }
  // A mouse can also pull the figure itself. Touch is left alone so it never traps the page's scroll.
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y: e.clientY, from: depth.current.now }
    take(depth.current.now)
  }
  const onMove = (e: PointerEvent) => {
    if (!drag.current) return
    const v = clamp(drag.current.from + (e.clientY - drag.current.y) / 170)
    take(v)
    slider.current!.value = String(Math.round(v * 100))
  }
  const reset = () => {
    state.current = newRepState()
    setReps([])
  }

  const recent = reps.slice(-12)
  return (
    <section id="for-patients" className="bg-sparrow-ink py-24 text-white sm:py-36">
      <Container>
        <Reveal>
          <h2 className="t-title max-w-[14ch] text-white">Like having someone in the room.</h2>
          <p className="t-lead mt-5 max-w-[44ch] text-white/70">
            Use the slider to squat. Every number here is worked out live from the figure's joints.
          </p>
        </Reveal>

        <div ref={root} className="mt-12 grid gap-4 sm:mt-16 lg:grid-cols-[1.25fr_1fr]">
          <div className="relative flex flex-col rounded-[2rem] bg-[radial-gradient(ellipse_at_50%_30%,#1d4a3f,#12362e_75%)] p-5 [--fig-body:#2d6253] [--fig-joint:#0e2a24] [--fig-line:var(--sparrow-mint)] sm:p-8">
            <p aria-hidden="true" className={cn('mb-4 text-xl font-semibold tracking-[-0.02em] transition-colors duration-300 lg:hidden', TONES[cue.tone])}>
              {cue.text}
            </p>
            <div
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              className="relative flex-1 cursor-grab select-none active:cursor-grabbing max-lg:mx-auto max-lg:w-[74%]"
            >
              <PoseFigure ref={figure} pose={squatPose(0)} className="mx-auto h-[clamp(260px,44svh,440px)] max-w-full" />
            </div>
            <label className="mt-5 block text-sm text-white/70">
              Squat depth
              <input
                ref={slider}
                type="range"
                min="0"
                max="100"
                defaultValue="0"
                onChange={(e) => take(Number(e.target.value) / 100)}
                className="range mt-1 w-full"
              />
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Segmented label="Form" dark options={FORMS} value={form} onChange={setForm} className="min-w-[180px] flex-1" />
              {!reduced && (
                <button type="button" onClick={() => setAuto((a) => !a)} className="min-h-13 rounded-full bg-white/10 px-5 text-sm font-medium transition-colors hover:bg-white/20">
                  {auto ? 'Pause' : 'Play reps'}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Tile className="col-span-2 max-lg:hidden">
              <p className="text-sm text-white/70">Right now</p>
              <p
                aria-live={auto ? 'off' : 'polite'}
                className={cn('t-tile mt-2 transition-colors duration-300', TONES[cue.tone])}
              >
                {cue.text}
              </p>
            </Tile>
            <Tile>
              <p className="text-sm text-white/70">Knee</p>
              <p className="tnum mt-1 text-[clamp(2.5rem,5vw,3.75rem)] leading-none font-semibold tracking-[-0.04em]">
                <span ref={angle}>176</span>°
              </p>
            </Tile>
            <Tile>
              <p className="text-sm text-white/70">Trunk</p>
              <p className="tnum mt-1 text-[clamp(2.5rem,5vw,3.75rem)] leading-none font-semibold tracking-[-0.04em]">
                <span ref={trunk}>4</span>°
              </p>
            </Tile>
            <Tile className="col-span-2">
              <div className="flex justify-between text-sm text-white/70">
                <span>Knee angle, last 5 seconds</span>
                <span>Target {LIMITS.target}°</span>
              </div>
              <svg aria-hidden="true" viewBox={`0 0 ${TRACE.w} ${TRACE.h}`} preserveAspectRatio="none" className="mt-4 h-24 w-full overflow-visible">
                <line x1="0" x2={TRACE.w} y1={traceY(LIMITS.target)} y2={traceY(LIMITS.target)} stroke="#fff" strokeOpacity="0.3" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
                <polyline ref={trace} fill="none" stroke="var(--sparrow-mint)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
            </Tile>
            <Tile className="col-span-2">
              <div className="flex items-center justify-between">
                <p className="text-sm text-white/70">
                  Reps <span className="tnum ml-1 font-medium text-white">{reps.length}</span>
                </p>
                <button type="button" onClick={reset} disabled={!reps.length} className="-my-3 -mr-2 min-h-11 px-2 text-sm text-white/70 transition-colors hover:text-white disabled:opacity-40">
                  Reset
                </button>
              </div>
              <div aria-hidden="true" className="mt-4 flex gap-1.5">
                {Array.from({ length: 12 }, (_, i) => (
                  <span
                    key={i}
                    className={cn('h-7 flex-1 rounded-md transition-colors duration-500', recent[i] === 'clean' ? 'bg-sparrow-mint' : recent[i] ? 'bg-[#ffd79a]' : 'bg-white/10')}
                  />
                ))}
              </div>
              <p className="mt-3 text-sm text-white/70">
                {reps.filter((r) => r === 'clean').length} clean, {reps.filter((r) => r !== 'clean').length} flagged
              </p>
            </Tile>
          </div>
        </div>
        <p className="mt-4 text-sm text-white/60">A demonstration, not clinical guidance.</p>

        <div className="mt-16 grid gap-10 sm:mt-24 md:grid-cols-3">
          {facts.map((f, i) => (
            <Reveal key={f.title} delay={i * 90}>
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-white">{f.title}</h3>
              <p className="mt-2 max-w-[32ch] text-[17px] leading-relaxed text-white/70">{f.body}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}

function Tile({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('rounded-[1.6rem] bg-white/[0.07] p-5 sm:p-6', className)}>{children}</div>
}
