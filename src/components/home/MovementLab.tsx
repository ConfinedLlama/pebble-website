import { useRef, useState, type ReactNode } from 'react'
import { RepRing, type RingHandle } from '@/components/product/RepRing'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { Segmented } from '@/components/ui/Segmented'
import { setSlider, Slider } from '@/components/ui/Slider'
import { clamp, COMPACT, lerp, useMedia, useReducedMotion, useSeen, useTicker } from '@/lib/motion'
import { cueFor, LIMITS, newRepState, squatDepth, squatPose, stepRep, type Cue, type RepState } from '@/lib/pose'
import { cn } from '@/lib/utils'

const PERIOD = 3.6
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

/** A squat the visitor controls. The ring, cue and count all run on the engine in lib/pose.ts. */
export function MovementLab() {
  const root = useRef<HTMLDivElement>(null)
  const ring = useRef<RingHandle>(null)
  const trunk = useRef<HTMLSpanElement>(null)
  const trace = useRef<SVGPolylineElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const history = useRef<number[]>(Array(SAMPLES).fill(176))
  const since = useRef(0)
  const depth = useRef({ now: 0, target: 0 })
  const tilt = useRef(0)
  const state = useRef<RepState>(newRepState())
  const reduced = useReducedMotion()

  const compact = useMedia(COMPACT)
  const seen = useSeen(root, 0.5)
  const clock = useRef(0)

  /* loop repeats until someone takes over. once plays a single rep and stops: on a phone, a handle that kept
     sliding by itself would run away from the finger. */
  const [play, setPlay] = useState<'loop' | 'once' | 'off'>(() => (reduced ? 'off' : matchMedia(COMPACT).matches ? 'once' : 'loop'))
  const [form, setForm] = useState<'good' | 'lean'>('good')
  const [cue, setCue] = useState<Cue>({ text: 'Ready when you are', tone: 'neutral' })
  const [reps, setReps] = useState<RepState['reps']>([])

  useTicker(root, (dt) => {
    const d = depth.current
    const playing = play === 'loop' || (play === 'once' && seen)
    if (playing) {
      clock.current += dt
      if (play === 'once' && clock.current >= PERIOD) {
        d.target = 0
        setPlay('off')
      } else d.target = squatDepth(clock.current, PERIOD)
    }
    d.now = lerp(d.now, d.target, 1 - Math.exp(-dt * 16))
    tilt.current = lerp(tilt.current, form === 'lean' ? 1 : 0, 1 - Math.exp(-dt * 6))
    const pose = squatPose(d.now, tilt.current)
    ring.current?.draw(pose.angles)
    trunk.current!.textContent = String(Math.round(pose.angles.trunk))
    if (playing) setSlider(slider.current, d.now)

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
    setPlay('off')
    depth.current.target = clamp(value)
  }
  const start = (mode: 'loop' | 'once') => {
    clock.current = 0
    setPlay(mode)
  }
  // Standing up, good form and leaning look alike, so choosing one plays a rep to show the difference.
  const choose = (next: 'good' | 'lean') => {
    setForm(next)
    if (play === 'off' && !reduced && depth.current.target < 0.15) start('once')
  }
  const reset = () => {
    state.current = newRepState()
    setReps([])
  }

  const recent = reps.slice(-12)
  const bars = (className: string) => (
    <div aria-hidden="true" className={cn('flex gap-1.5', className)}>
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className={cn('h-full flex-1 rounded-md transition-colors duration-500', recent[i] === 'clean' ? 'bg-sparrow-mint' : recent[i] ? 'bg-[#ffd79a]' : 'bg-white/10')} />
      ))}
    </div>
  )
  return (
    <section id="for-patients" data-nav="dark" className="bg-sparrow-ink pt-12 pb-12 text-white sm:py-36 short:py-8">
      <Container>
        <Reveal>
          <h2 className="t-title max-w-[14ch] text-white max-sm:max-w-none">Like having someone in the room.</h2>
          <p className="t-lead mt-3 max-w-[44ch] text-white/70 sm:mt-5">
            Slide to squat.<span className="max-sm:hidden"> Reach the right depth and the ring closes.</span>
            <span className="sm:hidden"> Close the ring.</span>
          </p>
        </Reveal>

        <div ref={root} className="mt-5 grid gap-3 sm:mt-16 lg:grid-cols-[1.25fr_1fr] lg:gap-4">
          <div className="flex flex-col lg:rounded-[2rem] lg:bg-white/[0.07] lg:p-9 short:grid short:grid-cols-2 short:items-center short:gap-x-8">
            <div className="flex flex-1 flex-col items-center justify-center">
              <RepRing ref={ring} angles={squatPose(0).angles} dark className="w-[min(56vw,29svh,340px)] lg:w-[min(36svh,340px)] short:w-[46svh]" />
              <p aria-live={play === 'loop' ? 'off' : 'polite'} className={cn('t-tile mt-3.5 text-center transition-colors duration-300 lg:mt-6', TONES[cue.tone])}>
                {cue.text}
              </p>
            </div>
            <div>
              <div className="mt-3 flex items-center gap-3 lg:hidden">
                <p className="tnum w-14 text-[15px] text-white/70">
                  <span className="font-semibold text-white">{reps.length}</span> {reps.length === 1 ? 'rep' : 'reps'}
                </p>
                {bars('h-3 flex-1')}
              </div>
              <div className="mt-1 lg:mt-5">
                <p aria-hidden="true" className="text-sm text-white/70 max-lg:hidden">Squat depth</p>
                <Slider ref={slider} label="Squat depth" onMove={take} />
              </div>
              <div className="mt-1 flex items-center gap-3 lg:mt-3">
                <Segmented label="Form" dark options={FORMS} value={form} onChange={choose} className="min-w-0 flex-1" />
                {!reduced && (
                  <button
                    type="button"
                    onClick={() => (play === 'off' ? start(compact ? 'once' : 'loop') : setPlay('off'))}
                    className="min-h-13 shrink-0 rounded-full bg-white/10 px-5 text-sm font-medium transition-colors hover:bg-white/20"
                  >
                    {play !== 'off' ? 'Pause' : compact ? 'Play rep' : 'Play reps'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 max-lg:hidden lg:grid-rows-[auto_1fr_auto]">
            <Tile className="col-span-2">
              <p className="text-sm text-white/70">Trunk lean</p>
              <p className="tnum mt-1 text-[clamp(2.5rem,5vw,3.75rem)] leading-none font-semibold tracking-[-0.04em]">
                <span ref={trunk}>4</span>°
              </p>
            </Tile>
            <Tile className="col-span-2 flex flex-col">
              <div className="flex justify-between text-sm text-white/70">
                <span>Knee angle, last 5 seconds</span>
                <span>Target {LIMITS.target}°</span>
              </div>
              <svg aria-hidden="true" viewBox={`0 0 ${TRACE.w} ${TRACE.h}`} preserveAspectRatio="none" className="mt-4 min-h-24 w-full flex-1 overflow-visible">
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
              {bars('mt-4 h-7')}
              <p className="mt-3 text-sm text-white/70">
                {reps.filter((r) => r === 'clean').length} clean, {reps.filter((r) => r !== 'clean').length} flagged
              </p>
            </Tile>
          </div>
        </div>

        <div className="mt-16 hidden gap-10 sm:mt-24 md:grid md:grid-cols-3 short:hidden">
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

function Tile({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-[1.6rem] bg-white/[0.07] p-5 sm:p-6', className)}>{children}</div>
}
