import { useRef, useState } from 'react'
import { useReducedMotion, useTicker } from '@/lib/motion'
import { cueFor, newRepState, squatDepth, squatPose, stepRep, type Cue } from '@/lib/pose'
import { PoseFigure, type FigureHandle } from './PoseFigure'
import { cn } from '@/lib/utils'

const GOAL = 12
const still = squatPose(0.8)

/** The patient's view: a phone following a squat. The angle, cue and count are all worked out from the figure. */
export function LivePhone({ dark = false, className }: { dark?: boolean; className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  const figure = useRef<FigureHandle>(null)
  const angle = useRef<HTMLSpanElement>(null)
  const state = useRef(newRepState())
  const [cue, setCue] = useState<Cue>(() => cueFor(still.angles))
  const [reps, setReps] = useState(7)
  const reduced = useReducedMotion()

  useTicker(
    root,
    (_, t) => {
      const pose = squatPose(squatDepth(t))
      figure.current?.draw(pose)
      if (angle.current) angle.current.textContent = `${Math.round(pose.angles.knee)}°`
      const next = cueFor(pose.angles)
      setCue((c) => (c.text === next.text ? c : next))
      const before = state.current.reps.length
      state.current = stepRep(state.current, pose.angles)
      if (state.current.reps.length > before) setReps((r) => (r >= GOAL ? 1 : r + 1))
    },
    !reduced,
  )

  return (
    <div
      ref={root}
      aria-hidden="true"
      className={cn('w-[260px] rounded-[2.9rem] bg-sparrow-mark p-[9px] shadow-[0_40px_80px_-30px_rgba(14,42,36,0.55),inset_0_0_0_1.5px_rgba(255,255,255,0.16)]', className)}
    >
      <div className={cn('relative overflow-hidden rounded-[2.35rem]', dark ? 'bg-sparrow-ink text-white' : 'bg-white text-sparrow-ink')}>
        <span className="absolute top-2.5 left-1/2 z-10 h-[22px] w-[76px] -translate-x-1/2 rounded-full bg-sparrow-mark" />
        <div
          className={cn(
            'relative h-[350px]',
            dark
              ? 'bg-[linear-gradient(180deg,#2f7563,#1d5446_62%,#174a3d_62.2%,var(--sparrow-ink))] [--fig-body:var(--sparrow-seafoam)] [--fig-joint:var(--sparrow-ink)] [--fig-line:#ffffff]'
              : 'bg-[linear-gradient(180deg,var(--sparrow-sky),var(--sparrow-mist)_62%,var(--sparrow-mint)_62.2%,var(--sparrow-paper))] [--fig-body:#ffffff]',
          )}
        >
          <PoseFigure ref={figure} pose={still} className="absolute inset-x-0 bottom-7 mx-auto h-[244px]" />
          <span className="tnum absolute top-11 left-1/2 -translate-x-1/2 rounded-full bg-white/85 px-3 py-1 text-[13px] font-semibold text-sparrow-ink">
            Knee <span ref={angle}>{Math.round(still.angles.knee)}°</span>
          </span>
        </div>
        <div className="px-5 pt-4 pb-6">
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            <span className={cn('h-2 w-2 rounded-full transition-colors', cue.tone === 'good' ? (dark ? 'bg-sparrow-mint' : 'bg-sparrow-pine') : 'bg-sparrow-slate/50')} />
            {cue.text}
          </div>
          <div className="mt-3 flex items-end justify-between">
            <span className={cn('text-xs', dark ? 'text-white/70' : 'text-sparrow-slate')}>Squat, set 2 of 3</span>
            <span className="tnum text-xs font-medium">
              {reps} of {GOAL}
            </span>
          </div>
          <div className="mt-2 flex gap-1">
            {Array.from({ length: GOAL }, (_, i) => (
              <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors duration-500', i < reps ? (dark ? 'bg-sparrow-mint' : 'bg-sparrow-pine') : dark ? 'bg-white/15' : 'bg-sparrow-mist')} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
