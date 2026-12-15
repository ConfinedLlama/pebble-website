import { useImperativeHandle, useRef, type Ref } from 'react'
import { range } from '@/lib/motion'
import { LIMITS, type Pose } from '@/lib/pose'
import { cn } from '@/lib/utils'

export type RingHandle = { draw: (angles: Pose['angles']) => void }

const START = 174
/** How far round the ring is for a knee angle: empty when standing, closed at the target depth. */
const filled = (knee: number) => range(START - knee, 0, START - LIMITS.target)

type Props = {
  ref?: Ref<RingHandle>
  angles: Pose['angles']
  dark?: boolean
  label?: string
  className?: string
}

/**
 * One rep as a ring. It fills as the knee bends, closes at the target depth, and turns amber if the chest
 * drops. Moved through its handle, straight on the SVG, so it never re-renders React while it moves.
 */
export function RepRing({ ref, angles, dark = false, label = 'Knee angle', className }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const arc = useRef<SVGCircleElement>(null)
  const number = useRef<HTMLSpanElement>(null)

  useImperativeHandle(ref, () => ({
    draw(a) {
      const f = filled(a.knee)
      arc.current!.style.strokeDashoffset = String(100 - f * 100)
      arc.current!.style.opacity = f < 0.012 ? '0' : '1'
      number.current!.textContent = String(Math.round(a.knee))
      root.current!.dataset.state = a.trunk > LIMITS.trunk ? 'warn' : f >= 1 ? 'closed' : 'open'
    },
  }))

  const f = filled(angles.knee)
  return (
    <div ref={root} aria-hidden="true" data-state={f >= 1 ? 'closed' : 'open'} className={cn('rep-ring relative aspect-square', dark ? 'rep-ring-dark text-white' : 'text-sparrow-ink', className)} style={{ containerType: 'inline-size' }}>
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90 overflow-visible">
        <circle cx="100" cy="100" r="86" fill="none" strokeWidth="21" className="rep-ring-track" />
        <circle ref={arc} cx="100" cy="100" r="86" fill="none" strokeWidth="21" strokeLinecap="round" pathLength="100" className="rep-ring-arc" style={{ strokeDasharray: 100, strokeDashoffset: 100 - f * 100 }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="tnum relative -translate-x-[2.5cqw] text-[25cqw] leading-none font-semibold tracking-[-0.055em]">
          <span ref={number}>{Math.round(angles.knee)}</span>
          <span className="absolute left-full">°</span>
        </p>
        <p className="mt-[2.5cqw] text-[max(6.4cqw,11px)] font-medium opacity-65">{label}</p>
      </div>
    </div>
  )
}
