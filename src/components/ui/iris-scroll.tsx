import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  PEBBLE_CORE,
  PEBBLE_LOGO_LEFT,
  PEBBLE_LOGO_RIGHT,
  PEBBLE_SILHOUETTE,
  PEBBLE_VIEWBOX,
} from '@/components/brand/pebble-paths'
import { PebbleMark } from '@/components/brand/PebbleMark'
import { COMPACT, useReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

type Props = {
  /** The line of text. */
  text: string
  /** Which word the pebble sits in front of (0 is the first). Defaults to after the last word. */
  at?: number
  /** What the pebble opens onto. Fills the screen once the opening is complete. */
  scene: ReactNode
  /** Classes for the scene layer, such as its background. */
  sceneClassName?: string
  /** Shown over the scene once it fills the screen. */
  children?: ReactNode
  /** How much page scroll the opening takes, in screen heights. */
  length?: number
  /** How far through that scroll the window is fully open. The rest holds the finished scene. Phones hold it longer. */
  openBy?: number
  openByCompact?: number
  /** The plain ground behind the text, the text colour, and the pebble's colour. */
  ground?: string
  ink?: string
  mark?: string
  /** Font weight of the line. */
  weight?: number
  className?: string
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smooth = (t: number) => t * t * (3 - 2 * t)

const { width: VW, height: VH } = PEBBLE_VIEWBOX
const ASPECT = VH / VW
/** Room around the outline in the mask, because the traced shape touches and slightly crosses its own box. */
const EDGE = 4
const SILHOUETTE_URL = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-EDGE} ${-EDGE} ${VW + EDGE * 2} ${VH + EDGE * 2}"><path d="${PEBBLE_SILHOUETTE}"/></svg>`,
)}")`

function setMask(el: HTMLElement, size: string, position: string) {
  const s = el.style
  s.setProperty('mask-size', size)
  s.setProperty('-webkit-mask-size', size)
  s.setProperty('mask-position', position)
  s.setProperty('-webkit-mask-position', position)
}

/**
 * A line of text on a plain ground with the Pebble mark set into it like a word of its own. Scrolling
 * cracks the pebble open along its seam: the two halves drift apart and fade, and a pebble-shaped window
 * grows from where it sat and drifts to the middle until the scene behind it fills the screen. The words
 * turn white where the window passes over them and fade as they are covered.
 */
export function IrisScroll({
  text,
  at,
  scene,
  sceneClassName = '',
  children,
  length = 1.6,
  openBy = 0.84,
  openByCompact = 0.62,
  ground = 'var(--sparrow-paper)',
  ink = 'var(--sparrow-ink)',
  mark = 'var(--sparrow-mark)',
  weight = 600,
  className = '',
}: Props) {
  const host = useRef<HTMLElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLSpanElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const pebble = useRef<SVGSVGElement>(null)
  const halves = useRef<(SVGPathElement | null)[]>([])
  const lines = useRef<(HTMLParagraphElement | null)[]>([])
  const hint = useRef<HTMLParagraphElement>(null)
  const [arrived, setArrived] = useState(false)
  const words = text.split(' ')
  const slot = clamp(at ?? words.length, 0, words.length)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return
    const el = host.current!
    const compactly = matchMedia(COMPACT)
    const finger = matchMedia('(pointer: coarse)').matches
    let p = 0
    let frame = 0
    let landed = false
    let then = performance.now()
    // The loop runs only while the section is on screen and the opening is still catching up with the
    // scroll; it sleeps once it has arrived and wakes on scroll or resize.
    let onScreen = false
    let running = false
    const wake = () => {
      if (running || !onScreen) return
      running = true
      then = performance.now()
      frame = requestAnimationFrame(tick)
    }
    addEventListener('scroll', wake, { passive: true })
    addEventListener('resize', wake)
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      wake()
    })
    io.observe(el)

    function tick() {
      if (!onScreen) {
        running = false
        return
      }
      const now = performance.now()
      const dt = Math.min(0.05, (now - then) / 1000)
      then = now
      const b = el.getBoundingClientRect()
      // The frame's own size, which stays put while Safari's address bar comes and goes.
      const w = frameRef.current!.clientWidth
      const h = frameRef.current!.clientHeight
      const compact = compactly.matches
      const target = clamp(-b.top / Math.max(1, b.height - h), 0, 1)
      const gap = Math.abs(target - p)
      p = finger || gap > 0.5 || gap < 0.0001 ? target : p + (target - p) * (1 - Math.exp(-dt * 7))
      const k = clamp(p / (compact ? openByCompact : openBy), 0, 1)

      // Where the pebble sits in the line. The text never moves, only fades, so this is stable.
      const f = frameRef.current!.getBoundingClientRect()
      const d = dot.current!.getBoundingClientRect()
      const w0 = d.width
      const xs = d.left - f.left + PEBBLE_CORE.cx * w0
      const ys = d.top - f.top + PEBBLE_CORE.cy * w0 * ASPECT
      // The window drifts to the middle as it opens, and grows evenly to the eye: the same share bigger
      // each step. It ends when the circle that fits inside the pebble covers the whole screen.
      const m = smooth(k)
      const xc = xs + (w / 2 - xs) * m
      const yc = ys + (h / 2 - ys) * m
      const wEnd = (Math.hypot(w / 2, h / 2) + 4) / PEBBLE_CORE.r
      const size = w0 * (wEnd / w0) ** (k * 0.75 + k * k * 0.25)
      const left = xc - PEBBLE_CORE.cx * size
      const top = yc - PEBBLE_CORE.cy * size * ASPECT
      const unit = size / VW
      setMask(
        layer.current!,
        `${(size + unit * EDGE * 2).toFixed(2)}px ${(size * ASPECT + unit * EDGE * 2).toFixed(2)}px`,
        `${(left - unit * EDGE).toFixed(2)}px ${(top - unit * EDGE).toFixed(2)}px`,
      )

      // The mark itself rides on top of the window and cracks open: the halves part along the seam and fade.
      const crack = clamp(k / 0.14, 0, 1)
      const svg = pebble.current!
      svg.style.width = `${size.toFixed(2)}px`
      svg.style.height = `${(size * ASPECT).toFixed(2)}px`
      svg.style.transform = `translate(${left.toFixed(2)}px, ${top.toFixed(2)}px)`
      svg.style.opacity = (1 - smooth(crack)).toFixed(3)
      const apart = smooth(crack)
      halves.current[0]!.style.transform = `translate(${(-60 * apart).toFixed(1)}px, ${(18 * apart).toFixed(1)}px) rotate(${(-9 * apart).toFixed(2)}deg)`
      halves.current[1]!.style.transform = `translate(${(60 * apart).toFixed(1)}px, ${(-18 * apart).toFixed(1)}px) rotate(${(9 * apart).toFixed(2)}deg)`

      // A counter-zoom: the scene eases back as the window opens, about the window's own centre, so it
      // reads as a window opening onto the scene rather than the scene being blown up.
      const sc = sceneRef.current!
      // The scene can move with the opening too, through --open.
      sc.style.setProperty('--open', smooth(clamp((k - 0.55) / 0.45, 0, 1)).toFixed(4))
      sc.style.transformOrigin = `${xc.toFixed(1)}px ${yc.toFixed(1)}px`
      sc.style.transform = `scale(${(1.28 - 0.28 * (k * 0.6 + m * 0.4)).toFixed(4)})`
      // On a small screen the window starts as a plain shape, and what is inside arrives once there is room for it.
      sc.style.setProperty('--inside', compact ? smooth(clamp((k - 0.45) / 0.2, 0, 1)).toFixed(3) : '1')
      // The words fade as they are covered: the white copy inside the window first, then the rest. A small
      // screen has no room for both, so there the line simply leaves early.
      lines.current[0]!.style.opacity = (1 - (compact ? clamp((k - 0.05) / 0.25, 0, 1) : clamp((k - 0.3) / 0.4, 0, 1))).toFixed(3)
      lines.current[1]!.style.opacity = compact ? '0' : (1 - clamp((k - 0.2) / 0.35, 0, 1)).toFixed(3)
      hint.current!.style.opacity = (0.75 * (1 - clamp(p / 0.05, 0, 1))).toFixed(3)

      if (!landed && k >= 0.97) {
        landed = true
        setArrived(true)
      } else if (landed && k < 0.9) {
        landed = false
        setArrived(false)
      }
      // Arrived: the frame just drawn is final until the scroll moves again.
      if (p === target) {
        running = false
        return
      }
      frame = requestAnimationFrame(tick)
    }
    return () => {
      cancelAnimationFrame(frame)
      io.disconnect()
      removeEventListener('scroll', wake)
      removeEventListener('resize', wake)
    }
  }, [text, slot, reduced, openBy, openByCompact])

  // Tell the navigation bar when the dark scene has reached it.
  useEffect(() => void dispatchEvent(new Event('backdrop')), [arrived])

  // An empty space the size of the mark. The mark is drawn on its own layer, measured from this.
  const space = (copy: number) => (
    <span
      ref={copy === 0 ? dot : undefined}
      aria-hidden="true"
      className="inline-block h-[0.66em] align-[-0.04em]"
      style={{ width: `${(0.66 / ASPECT).toFixed(3)}em` }}
    />
  )

  // The line, drawn twice in the same place: dark on the ground, white inside the window.
  const line = (copy: number) => (
    <p
      ref={(node) => {
        lines.current[copy] = node
      }}
      aria-hidden={copy === 1 || undefined}
      className="absolute inset-x-0 top-0 flex h-svh items-center justify-center px-5 text-center lg:px-[6vw]"
      style={{ color: copy === 0 ? ink : '#ffffff' }}
    >
      <span
        className="max-w-[15ch] text-[clamp(2.375rem,11vw,3.25rem)] leading-[1.02] sm:text-[clamp(2.6rem,7vw,7rem)] tracking-[-0.05em] text-balance"
        style={{ fontWeight: weight }}
      >
        {words.map((word, i) => (
          <span key={i}>
            {i === slot && (
              <>
                {space(copy)}{' '}
              </>
            )}
            <span className="inline-block py-[0.08em] [clip-path:inset(0_-0.5em)]">
              <span className="iris-rise inline-block" style={{ animationDelay: `${0.15 + i * 0.06}s` }}>
                {word}
              </span>
            </span>
            {i < words.length - 1 ? ' ' : null}
          </span>
        ))}
        {slot >= words.length && (
          <>
            {' '}
            {space(copy)}
          </>
        )}
      </span>
    </p>
  )

  const maskBase: CSSProperties = {
    maskImage: SILHOUETTE_URL,
    WebkitMaskImage: SILHOUETTE_URL,
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
    maskSize: '0px 0px',
    WebkitMaskSize: '0px 0px',
  }

  // Without motion: the line, then the finished scene, one after the other.
  if (reduced) {
    return (
      <section className={className}>
        <p className="mx-auto max-w-[15ch] px-5 py-24 text-center text-[clamp(2.375rem,7vw,7rem)] leading-[1.05] tracking-[-0.05em]" style={{ color: ink, fontWeight: weight }}>
          {words.slice(0, slot).join(' ')} <PebbleMark className="inline-block h-[0.66em] w-auto align-[-0.04em]" style={{ color: mark }} /> {words.slice(slot).join(' ')}
        </p>
        <div data-nav="dark" className="relative h-svh overflow-hidden">
          <div className={cn('absolute inset-0', sceneClassName)} style={{ '--open': 1, '--inside': 1 } as CSSProperties}>
            {scene}
          </div>
          <div className="absolute inset-0">{children}</div>
        </div>
      </section>
    )
  }

  return (
    <section
      ref={host}
      data-nav={arrived ? 'dark' : undefined}
      className={cn('relative', className)}
      style={{ height: `calc(${length * 100}svh + 100lvh)`, background: ground }}
    >
      <div ref={frameRef} className="sticky top-0 h-lvh overflow-hidden">
        {line(0)}
        <div ref={layer} className="iris-open absolute inset-0" style={maskBase}>
          <div ref={sceneRef} className={cn('absolute inset-0 will-change-transform', sceneClassName)}>
            {scene}
          </div>
          {line(1)}
        </div>
        <svg
          ref={pebble}
          aria-hidden="true"
          viewBox={`0 0 ${VW} ${VH}`}
          className="pointer-events-none absolute left-0 top-0 overflow-visible"
          style={{ width: 0, color: mark }}
        >
          <g className="iris-pebble-pop" fill="currentColor">
            {[PEBBLE_LOGO_LEFT, PEBBLE_LOGO_RIGHT].map((d, i) => (
              <path
                key={i}
                ref={(node) => {
                  halves.current[i] = node
                }}
                d={d}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
            ))}
          </g>
        </svg>
        <p
          ref={hint}
          aria-hidden="true"
          className="pointer-events-none absolute top-[calc(95svh-3rem)] left-1/2 flex short:hidden -translate-x-1/2 flex-col items-center gap-2 text-[14px] font-medium"
          style={{ color: ink, opacity: 0.75 }}
        >
          Scroll
          <span className="iris-nudge block h-6 w-px bg-current opacity-60" />
        </p>
        <div
          data-arrived={arrived}
          inert={!arrived}
          className="iris-outro pointer-events-none absolute inset-x-0 top-0 z-10 h-svh [&_a,&_button]:pointer-events-auto"
        >
          {children}
        </div>
      </div>
      <style>{`
        .iris-rise { animation: iris-up 1.1s cubic-bezier(0.22, 1, 0.36, 1) backwards; }
        .iris-open { animation: iris-fade 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.55s backwards; }
        .iris-pebble-pop { transform-box: fill-box; transform-origin: center; animation: iris-pop 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) 0.45s backwards; }
        .iris-nudge { transform-origin: top; animation: iris-nudge 1.8s cubic-bezier(0.65, 0, 0.35, 1) 1.4s infinite; }
        @keyframes iris-up { from { transform: translateY(110%); } }
        @keyframes iris-fade { from { opacity: 0; } }
        @keyframes iris-pop { from { transform: scale(0) rotate(-24deg); } }
        @keyframes iris-nudge { 0% { transform: scaleY(0); } 50% { transform: scaleY(1); } 100% { transform: scaleY(1); opacity: 0; } }
        .iris-outro { opacity: 0; transition: opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1); }
        .iris-outro[data-arrived="true"] { opacity: 1; }
        .iris-outro :is(h2, h3, p, a, button) { transform: translateY(32px); opacity: 0; transition: transform 1.1s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1); }
        .iris-outro[data-arrived="true"] :is(h2, h3, p, a, button) { transform: none; opacity: 1; }
        .iris-outro[data-arrived="true"] :is(p) { transition-delay: 0.2s; }
        .iris-outro[data-arrived="true"] :is(a, button) { transition-delay: 0.32s; }
        @media (width < 64rem) {
          .iris-outro, .iris-outro :is(h2, h3, p, a, button) { transition-duration: 0.45s; }
          .iris-outro :is(h2, h3, p, a, button) { transform: translateY(14px); }
          .iris-outro[data-arrived="true"] :is(p, a, button) { transition-delay: 0.07s; }
        }
      `}</style>
    </section>
  )
}

export default IrisScroll
