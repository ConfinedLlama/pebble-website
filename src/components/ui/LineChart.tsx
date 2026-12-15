import { useRef, useState, type PointerEvent } from 'react'
import { monotonePath } from '@/lib/curve'
import { clamp, useTween } from '@/lib/motion'
import { cn } from '@/lib/utils'

type Props = {
  values: number[]
  labels: string[]
  /** What the numbers are, for the tooltip and for screen readers. */
  name: string
  min?: number
  max?: number
  /** A shaded target range. */
  band?: [number, number]
  unit?: string
  className?: string
}

const W = 600
const H = 200

/** A line chart you can read by moving across it. Changing the values glides the line to its new shape. */
export function LineChart({ values, labels, name, min = 0, max = 100, band, unit = '', className }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<number | null>(null)
  const shown = useTween(values)
  const x = (i: number) => (i / (values.length - 1)) * W
  const y = (v: number) => H - clamp((v - min) / (max - min)) * H
  const line = monotonePath(shown.map((v, i) => [x(i), y(v)]))
  const active = at ?? values.length - 1

  const onMove = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    setAt(Math.round(clamp((e.clientX - r.left) / r.width) * (values.length - 1)))
  }

  return (
    <div className={cn('flex flex-col', className)}>
      <div
        ref={box}
        role="img"
        aria-label={`${name}: ${labels.map((l, i) => `${l} ${values[i]}${unit}`).join(', ')}`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setAt(null)}
        className="relative min-h-28 flex-1 cursor-crosshair touch-pan-y"
      >
        <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
          {band && <rect x="0" width={W} y={y(band[1])} height={y(band[0]) - y(band[1])} fill="var(--sparrow-mint)" opacity="0.35" rx="6" />}
          <path d={`${line}L${W} ${H}L0 ${H}Z`} fill="var(--sparrow-mint)" opacity="0.22" />
          <path d={line} fill="none" stroke="var(--sparrow-pine)" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div aria-hidden="true" className="absolute inset-y-0 w-px bg-sparrow-line transition-[left] duration-200" style={{ left: `${(x(active) / W) * 100}%`, opacity: at === null ? 0 : 1 }} />
        <div aria-hidden="true" className="absolute transition-[left,top] duration-200" style={{ left: `${(x(active) / W) * 100}%`, top: `${(y(shown[active] ?? 0) / H) * 100}%` }}>
          <span className="absolute -top-1.5 -left-1.5 h-3 w-3 rounded-full border-[2.5px] border-sparrow-pine bg-white" />
          <span
            className={cn(
              'tnum absolute bottom-3.5 rounded-lg bg-sparrow-ink px-2.5 py-1 text-xs font-medium whitespace-nowrap text-white',
              active < 1 ? 'left-0' : active > values.length - 2 ? 'right-0' : '-translate-x-1/2',
            )}
          >
            {labels[active]} · {values[active]}
            {unit}
          </span>
        </div>
      </div>
      <div aria-hidden="true" className="mt-3 flex justify-between text-xs text-sparrow-slate">
        <span>{labels[0]}</span>
        <span>{labels[labels.length - 1]}</span>
      </div>
    </div>
  )
}
