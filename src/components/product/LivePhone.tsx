import { useRef, useState } from 'react'
import { useReducedMotion, useTicker } from '@/lib/motion'
import { cueFor, newRepState, squatDepth, squatPose, stepRep, type Cue } from '@/lib/pose'
import { RepRing, type RingHandle } from './RepRing'
import { cn } from '@/lib/utils'

const GOAL = 12
const still = squatPose(0.8).angles

/** What the patient sees mid-set: the ring, one cue, and the count. All of it is worked out live. */
export function LivePhone({ dark = false, playing = true, className }: { dark?: boolean; playing?: boolean; className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  const ring = useRef<RingHandle>(null)
  const state = useRef(newRepState())
  const [cue, setCue] = useState<Cue>(() => cueFor(still))
  const [reps, setReps] = useState(7)
  const reduced = useReducedMotion()

  useTicker(
    root,
    (_, t) => {
      const { angles } = squatPose(squatDepth(t))
      ring.current?.draw(angles)
      const next = cueFor(angles)
      setCue((c) => (c.text === next.text ? c : next))
      const before = state.current.reps.length
      state.current = stepRep(state.current, angles)
      if (state.current.reps.length > before) setReps((r) => (r >= GOAL ? 1 : r + 1))
    },
    playing && !reduced,
  )

  return (
    <div
      ref={root}
      aria-hidden="true"
      className={cn('w-[260px] rounded-[2.9rem] bg-sparrow-mark p-[9px] shadow-[0_40px_80px_-30px_rgba(14,42,36,0.55),inset_0_0_0_1.5px_rgba(255,255,255,0.16)]', className)}
    >
      <div className={cn('relative flex h-[512px] flex-col items-center overflow-hidden rounded-[2.35rem] px-5 pt-14 pb-7', dark ? 'bg-sparrow-ink text-white' : 'bg-white text-sparrow-ink')}>
        <span className="absolute top-2.5 left-1/2 h-[22px] w-[76px] -translate-x-1/2 rounded-full bg-sparrow-mark" />
        <p className="text-xl font-semibold tracking-[-0.02em]">Squat</p>
        <p className={cn('text-sm', dark ? 'text-white/65' : 'text-sparrow-slate')}>Set 2 of 3</p>
        <RepRing ref={ring} angles={still} dark={dark} className="mt-7 w-[188px]" />
        <p className="mt-7 text-lg font-semibold tracking-[-0.015em]">{cue.text}</p>
        <div className="mt-auto w-full">
          <p className="tnum text-center text-sm font-medium">
            {reps} <span className={dark ? 'text-white/65' : 'text-sparrow-slate'}>of {GOAL} reps</span>
          </p>
          <div className="mt-2.5 flex gap-1">
            {Array.from({ length: GOAL }, (_, i) => (
              <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors duration-500', i < reps ? (dark ? 'bg-sparrow-mint' : 'bg-sparrow-pine') : dark ? 'bg-white/15' : 'bg-sparrow-mist')} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
