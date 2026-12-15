import { useImperativeHandle, useRef, type Ref } from 'react'
import { POSE_VIEW, type Joint, type Point, type Pose } from '@/lib/pose'
import { cn } from '@/lib/utils'

export type FigureHandle = {
  /** Moves the figure. scatter throws the joints off their places: 1 is fully loose, 0 is locked on. */
  draw: (pose: Pose, scatter?: number) => void
}

type Limb = [Joint, Joint, number]
const BODY: Limb[] = [
  ['ankle', 'toe', 15],
  ['knee', 'ankle', 25],
  ['hip', 'knee', 33],
  ['shoulder', 'hip', 41],
  ['shoulder', 'elbow', 17],
  ['elbow', 'wrist', 14],
]
const BONES: [Joint, Joint][] = [
  ['head', 'shoulder'],
  ['shoulder', 'elbow'],
  ['elbow', 'wrist'],
  ['shoulder', 'hip'],
  ['hip', 'knee'],
  ['knee', 'ankle'],
  ['ankle', 'toe'],
]
const DOTS: Joint[] = ['head', 'shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle', 'toe']
/* Fixed offsets, so the scattered points look random but are the same every time. */
const LOOSE: Record<Joint, Point> = {
  head: { x: -74, y: 30 },
  shoulder: { x: 84, y: -62 },
  elbow: { x: 66, y: 58 },
  wrist: { x: -120, y: -44 },
  hip: { x: -70, y: 62 },
  knee: { x: 92, y: 24 },
  ankle: { x: -84, y: -54 },
  toe: { x: 58, y: -92 },
}

/** Wedge between two limbs meeting at b. */
function arc(a: Point, b: Point, c: Point, r: number) {
  const on = (p: Point) => {
    const l = Math.hypot(p.x - b.x, p.y - b.y) || 1
    return { x: b.x + ((p.x - b.x) / l) * r, y: b.y + ((p.y - b.y) / l) * r }
  }
  const s = on(a)
  const e = on(c)
  const sweep = (s.x - b.x) * (e.y - b.y) - (s.y - b.y) * (e.x - b.x) > 0 ? 1 : 0
  return `M${b.x} ${b.y}L${s.x} ${s.y}A${r} ${r} 0 0 ${sweep} ${e.x} ${e.y}Z`
}

/**
 * The figure used everywhere on the site. It is moved through its handle, straight on the SVG nodes, so a
 * moving figure never re-renders React. Colours and layers are set with CSS variables on any ancestor:
 * --fig-body, --fig-line, --fig-joint, and --body, --bone, --arc for each layer's opacity.
 */
export function PoseFigure({ ref, pose, className }: { ref?: Ref<FigureHandle>; pose: Pose; className?: string }) {
  const body = useRef<(SVGLineElement | null)[]>([])
  const bones = useRef<(SVGLineElement | null)[]>([])
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const head = useRef<SVGCircleElement>(null)
  const wedge = useRef<SVGPathElement>(null)

  useImperativeHandle(ref, () => ({
    draw(next, scatter = 0) {
      const at = (j: Joint): Point =>
        scatter ? { x: next[j].x + LOOSE[j].x * scatter, y: next[j].y + LOOSE[j].y * scatter } : next[j]
      const line = (el: SVGLineElement | null, a: Point, b: Point) => {
        if (!el) return
        el.x1.baseVal.value = a.x
        el.y1.baseVal.value = a.y
        el.x2.baseVal.value = b.x
        el.y2.baseVal.value = b.y
      }
      BODY.forEach(([a, b], i) => line(body.current[i], next[a], next[b]))
      BONES.forEach(([a, b], i) => line(bones.current[i], at(a), at(b)))
      DOTS.forEach((j, i) => {
        const p = at(j)
        dots.current[i]!.cx.baseVal.value = p.x
        dots.current[i]!.cy.baseVal.value = p.y
      })
      head.current!.cx.baseVal.value = next.head.x
      head.current!.cy.baseVal.value = next.head.y
      wedge.current!.setAttribute('d', arc(next.hip, next.knee, next.ankle, 34))
    },
  }))

  return (
    <svg aria-hidden="true" viewBox={`0 0 ${POSE_VIEW.width} ${POSE_VIEW.height}`} className={cn('overflow-visible', className)}>
      <g stroke="var(--fig-body, var(--sparrow-mint))" strokeLinecap="round" style={{ opacity: 'var(--body, 1)' }}>
        {BODY.map(([a, b, w], i) => (
          <line key={i} ref={(n) => void (body.current[i] = n)} x1={pose[a].x} y1={pose[a].y} x2={pose[b].x} y2={pose[b].y} strokeWidth={w} />
        ))}
        <circle ref={head} cx={pose.head.x} cy={pose.head.y} r="21" stroke="none" fill="var(--fig-body, var(--sparrow-mint))" />
      </g>
      <path ref={wedge} d={arc(pose.hip, pose.knee, pose.ankle, 34)} fill="var(--fig-line, var(--sparrow-pine))" fillOpacity="0.28" style={{ opacity: 'var(--arc, 1)' }} />
      <g stroke="var(--fig-line, var(--sparrow-pine))" strokeWidth="2.5" strokeLinecap="round" style={{ opacity: 'var(--bone, 1)' }}>
        {BONES.map(([a, b], i) => (
          <line key={i} ref={(n) => void (bones.current[i] = n)} x1={pose[a].x} y1={pose[a].y} x2={pose[b].x} y2={pose[b].y} />
        ))}
      </g>
      <g fill="var(--fig-joint, #fff)" stroke="var(--fig-line, var(--sparrow-pine))" strokeWidth="2.5">
        {DOTS.map((j, i) => (
          <circle key={j} ref={(n) => void (dots.current[i] = n)} cx={pose[j].x} cy={pose[j].y} r={j === 'knee' ? 6.5 : 5} />
        ))}
      </g>
    </svg>
  )
}
