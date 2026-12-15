import { useEffect, useRef } from 'react'
import { PEBBLE_SILHOUETTE, PEBBLE_VIEWBOX } from '@/components/brand/pebble-paths'
import { cn } from '@/lib/utils'

type Props = {
  /** idle: looks at the cursor and blinks. thinking: glances up and sways while an answer is on its way. */
  mood?: 'idle' | 'thinking'
  /** Follow the pointer with its eyes. */
  track?: boolean
  className?: string
}

const { width: VW, height: VH } = PEBBLE_VIEWBOX
const EYES = [
  { x: 312, y: 330 },
  { x: 512, y: 330 },
]
const REACH = 16

/** Pebble, the little helper: the logo's silhouette in Pine with a face. Purely decorative. */
export function PebbleBuddy({ mood = 'idle', track = false, className }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const pupils = useRef<SVGGElement>(null)

  useEffect(() => {
    if (!track || mood !== 'idle') return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let px = 0
    let py = 0
    const onMove = (e: PointerEvent) => {
      px = e.clientX
      py = e.clientY
      if (!frame) frame = requestAnimationFrame(look)
    }
    function look() {
      frame = 0
      const r = svg.current?.getBoundingClientRect()
      const g = pupils.current
      if (!r || !g) return
      const dx = px - (r.left + r.width / 2)
      const dy = py - (r.top + r.height * 0.48)
      const len = Math.hypot(dx, dy) || 1
      const pull = Math.min(1, len / 240)
      g.style.transform = `translate(${((dx / len) * REACH * pull).toFixed(1)}px, ${((dy / len) * REACH * pull).toFixed(1)}px)`
    }
    addEventListener('pointermove', onMove, { passive: true })
    return () => {
      removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame)
      if (pupils.current) pupils.current.style.transform = ''
    }
  }, [track, mood])

  return (
    <svg
      ref={svg}
      viewBox={`-20 -20 ${VW + 40} ${VH + 40}`}
      aria-hidden="true"
      data-mood={mood}
      className={cn('pebble-buddy overflow-visible', className)}
    >
      <g className="pebble-buddy-body">
        {/* the pale edge keeps Pebble visible on dark sections */}
        <path d={PEBBLE_SILHOUETTE} fill="var(--sparrow-pine)" stroke="#fff" strokeWidth="26" strokeLinejoin="round" paintOrder="stroke" />
        {/* soft shine, top left */}
        <ellipse cx="250" cy="170" rx="120" ry="62" transform="rotate(-28 250 170)" fill="var(--sparrow-mint)" opacity="0.28" />
        {/* cheeks */}
        <ellipse cx="208" cy="448" rx="58" ry="32" fill="var(--sparrow-mint)" opacity="0.6" />
        <ellipse cx="616" cy="448" rx="58" ry="32" fill="var(--sparrow-mint)" opacity="0.6" />
        {/* eyes */}
        <g className="pebble-buddy-eyes">
          {EYES.map((e) => (
            <ellipse key={e.x} cx={e.x} cy={e.y} rx="66" ry="78" fill="var(--sparrow-paper)" />
          ))}
          <g ref={pupils} className="pebble-buddy-pupils">
            {EYES.map((e) => (
              <g key={e.x}>
                <circle cx={e.x + 4} cy={e.y + 10} r="38" fill="var(--sparrow-ink)" />
                <circle cx={e.x + 18} cy={e.y - 6} r="12" fill="var(--sparrow-paper)" />
              </g>
            ))}
          </g>
        </g>
        {/* smile */}
        <path d="M376 462 Q412 500 448 462" fill="none" stroke="var(--sparrow-paper)" strokeWidth="18" strokeLinecap="round" />
      </g>
      <style>{`
        .pebble-buddy-body { transform-box: fill-box; transform-origin: 50% 100%; }
        .pebble-buddy-eyes { transform-box: fill-box; transform-origin: center; animation: pebble-blink 5s infinite; }
        .pebble-buddy-pupils { transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1); }
        .pebble-buddy[data-mood="thinking"] .pebble-buddy-pupils { transform: translate(10px, -16px); }
        .pebble-buddy[data-mood="thinking"] .pebble-buddy-body { animation: pebble-sway 1.4s ease-in-out infinite; }
        @keyframes pebble-blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.1); } }
        @keyframes pebble-sway { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
        @media (prefers-reduced-motion: reduce) { .pebble-buddy-eyes, .pebble-buddy-body { animation: none !important; } }
      `}</style>
    </svg>
  )
}

export default PebbleBuddy
