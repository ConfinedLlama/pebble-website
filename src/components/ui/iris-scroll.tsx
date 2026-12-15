import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PEBBLE_CORE, PEBBLE_LOGO_LEFT, PEBBLE_LOGO_RIGHT, PEBBLE_SILHOUETTE, PEBBLE_VIEWBOX } from '@/components/brand/pebble-paths'
import { PebbleMark } from '@/components/brand/PebbleMark'
import { clamp, COMPACT, range, smooth, useReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

type Props = {
  /** The line of text. */
  text: string
  /** Which word the pebble sits in front of (0 is the first). Defaults to after the last word. */
  at?: number
  /** Classes for the scene the pebble opens onto, such as its background. */
  sceneClassName?: string
  /** What stands in the scene. It is told when the scene has fully opened, so it can wait until then to move. */
  inside: (open: boolean) => ReactNode
  /** How far the inside slides sideways as the scene opens on large screens, as a share of the width. */
  shift?: number
  /** Shown over the scene once it fills the screen. */
  children?: ReactNode
  /** How much page scroll the opening takes, in screen heights. */
  length?: number
  /** How far through that scroll the window is fully open. The rest holds the finished scene. Phones hold it longer. */
  openBy?: number
  openByCompact?: number
  className?: string
}

const { width: VW, height: VH } = PEBBLE_VIEWBOX
const ASPECT = VH / VW
const GROUND = '#ffffff'
const INK = '#0e2a24'
const MARK = '#0b0f0e'
const POP = 800 // milliseconds the pebble takes to arrive

const backOut = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2

/**
 * A line of text with the Pebble mark set into it like a word of its own. Scrolling cracks the pebble open
 * along its seam and grows a pebble-shaped window from where it sat until the scene behind fills the screen.
 *
 * How it stays smooth: the scene is drawn once and never touched. In front of it lies a sheet in the page's
 * colour, on a canvas, with a pebble-shaped hole; a frame redraws that one shape and nothing else. The layers
 * around it only ever change transform and opacity, so the browser never lays out or repaints while it moves,
 * and nothing in the scene animates until it has fully opened.
 */
export function IrisScroll({ text, at, sceneClassName = '', inside, shift = 0, children, length = 1.6, openBy = 0.84, openByCompact = 0.66, className = '' }: Props) {
  const host = useRef<HTMLElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLSpanElement>(null)
  const line = useRef<HTMLParagraphElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLCanvasElement>(null)
  const hint = useRef<HTMLParagraphElement>(null)
  const outro = useRef<HTMLDivElement>(null)
  const [arrived, setArrived] = useState(false)
  const words = text.split(' ')
  const slot = clamp(at ?? words.length, 0, words.length)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return
    const el = host.current!
    const frame = frameRef.current!
    const canvas = sheet.current!
    const ctx = canvas.getContext('2d')!
    const hole = new Path2D(PEBBLE_SILHOUETTE)
    const halves = [new Path2D(PEBBLE_LOGO_LEFT), new Path2D(PEBBLE_LOGO_RIGHT)]
    const compactly = matchMedia(COMPACT)

    // Everything that needs measuring, taken once and again only when the layout changes.
    let w = 0
    let h = 0
    let dpr = 1
    let travel = 1
    let start = { x: 0, y: 0, size: 1 }
    let p = -1
    let raf = 0
    let then = 0
    let onScreen = false
    let landed = false
    let popped = 0
    let settle: ReturnType<typeof setTimeout> | undefined

    const measure = () => {
      w = frame.clientWidth
      h = frame.clientHeight
      dpr = Math.min(devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      travel = Math.max(1, el.offsetHeight - h)
      const f = frame.getBoundingClientRect()
      const d = dot.current!.getBoundingClientRect()
      start = { x: d.left - f.left + PEBBLE_CORE.cx * d.width, y: d.top - f.top + PEBBLE_CORE.cy * d.width * ASPECT, size: d.width }
      p = -1
      wake()
    }

    const draw = (k: number, pop: number) => {
      // The window drifts to the middle as it opens and grows by the same share each step, so it feels even.
      // It ends when the circle that fits inside the pebble covers the whole screen.
      const drift = smooth(k)
      const x = start.x + (w / 2 - start.x) * drift
      const y = start.y + (h / 2 - start.y) * drift
      const full = (Math.hypot(w / 2, h / 2) + 4) / PEBBLE_CORE.r
      const size = start.size * (full / start.size) ** (k * 0.8 + k * k * 0.2) * pop
      const unit = (size / VW) * dpr
      const left = (x - PEBBLE_CORE.cx * size) * dpr
      const top = (y - PEBBLE_CORE.cy * size * ASPECT) * dpr

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      if (k >= 1) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        return
      }
      ctx.fillStyle = GROUND
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(unit, 0, 0, unit, left, top)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fill(hole)
      ctx.globalCompositeOperation = 'source-over'

      // The mark rides on top of the window and cracks open: the halves part along the seam and fade.
      const crack = smooth(clamp(k / 0.16))
      if (crack >= 1) return
      ctx.globalAlpha = 1 - crack
      ctx.fillStyle = MARK
      halves.forEach((half, i) => {
        const side = i ? 1 : -1
        const [cx, cy] = [VW * (i ? 0.66 : 0.34), VH / 2]
        ctx.save()
        ctx.translate(cx + side * 70 * crack, cy - side * 20 * crack)
        ctx.rotate(side * 0.16 * crack)
        ctx.translate(-cx, -cy)
        ctx.fill(half, 'evenodd')
        ctx.restore()
      })
    }

    const tick = (now: number) => {
      raf = 0
      if (!onScreen) return
      const dt = Math.min(0.05, (now - then) / 1000 || 0.016)
      then = now
      const target = clamp(-el.getBoundingClientRect().top / travel)
      // A light glide. Scroll positions arrive in uneven steps, above all under a finger, and following them
      // exactly is what reads as stutter. This trails by about a twentieth of a second and evens them out.
      const gap = target - p
      p = p < 0 || Math.abs(gap) > 0.5 || Math.abs(gap) < 0.0002 ? target : p + gap * (1 - Math.exp(-dt * 18))

      if (!popped) popped = now + 350
      const pop = clamp((now - popped) / POP)
      const compact = compactly.matches
      const k = clamp(p / (compact ? openByCompact : openBy))
      draw(k, p > 0 ? 1 : pop <= 0 ? 0.0001 : Math.max(0.0001, backOut(pop)))

      line.current!.style.opacity = (1 - range(k, 0.05, 0.36)).toFixed(3)
      hint.current!.style.opacity = (0.75 * (1 - range(p, 0, 0.05))).toFixed(3)
      // A counter-zoom about the middle: a window opening onto the scene, not a picture being blown up.
      scene.current!.style.transform = `scale(${(1.16 - 0.16 * smooth(k)).toFixed(4)})`
      stage.current!.style.opacity = compact ? range(k, 0.38, 0.62).toFixed(3) : '1'
      stage.current!.style.transform = compact ? 'none' : `translate3d(${(smooth(range(k, 0.5, 1)) * shift * w).toFixed(1)}px, 0, 0)`

      if (landed !== (landed ? k > 0.9 : k >= 0.98)) {
        landed = !landed
        // The words appear at once, by one attribute. What is heavier, the moving phone and the navigation
        // bar's change of tone, waits a moment so it never lands in the same frame as the last of the opening.
        outro.current!.dataset.arrived = String(landed)
        clearTimeout(settle)
        settle = setTimeout(() => setArrived(landed), landed ? 140 : 0)
      }
      if (p !== target || pop < 1) wake()
    }
    const wake = () => {
      if (!raf && onScreen) raf = requestAnimationFrame(tick)
    }

    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      then = performance.now()
      wake()
    })
    io.observe(el)
    const size = new ResizeObserver(measure)
    size.observe(frame)
    size.observe(line.current!)
    void document.fonts?.ready.then(measure)
    addEventListener('scroll', wake, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(settle)
      io.disconnect()
      size.disconnect()
      removeEventListener('scroll', wake)
    }
  }, [text, slot, reduced, openBy, openByCompact, shift])

  // Tell the navigation bar when the dark scene has reached it.
  useEffect(() => void dispatchEvent(new Event('backdrop')), [arrived])

  const size = 'max-w-[15ch] text-balance font-semibold tracking-[-0.05em] leading-[1.06] text-[clamp(2.375rem,11vw,3.25rem)] sm:text-[clamp(2.6rem,7vw,7rem)]'

  // Without motion: the line, then the finished scene, one after the other.
  if (reduced) {
    return (
      <section className={className}>
        <p className={cn('mx-auto px-5 py-24 text-center', size)} style={{ color: INK }}>
          {words.slice(0, slot).join(' ')} <PebbleMark className="inline-block h-[0.66em] w-auto align-[-0.04em]" style={{ color: MARK }} /> {words.slice(slot).join(' ')}
        </p>
        <div data-nav="dark" className="relative h-svh overflow-hidden">
          <div className={cn('absolute inset-0', sceneClassName)}>
            <div className="absolute inset-0" style={{ transform: `translateX(${matchMedia(COMPACT).matches ? 0 : shift * 100}%)` }}>
              {inside(true)}
            </div>
          </div>
          <div className="absolute inset-0">{children}</div>
        </div>
      </section>
    )
  }

  return (
    <section ref={host} data-nav={arrived ? 'dark' : undefined} className={cn('relative', className)} style={{ height: `calc(${length * 100}svh + 100lvh)` }}>
      <div ref={frameRef} className="sticky top-0 h-lvh overflow-hidden">
        <div ref={scene} className={cn('absolute inset-0 will-change-transform', sceneClassName)}>
          <div ref={stage} className="absolute inset-x-0 top-0 h-svh will-change-[transform,opacity]">
            {inside(arrived)}
          </div>
        </div>
        <canvas ref={sheet} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
        <p ref={line} className="absolute inset-x-0 top-0 flex h-[84svh] items-center justify-center px-5 text-center will-change-[opacity] lg:h-svh lg:px-[6vw]" style={{ color: INK }}>
          <span className={size}>
            {words.map((word, i) => (
              <span key={i}>
                {i === slot && <Space refs={dot} />}
                <span className="word">
                  <span style={{ animationDelay: `${0.1 + i * 0.06}s` }}>{word}</span>
                </span>
                {i < words.length - 1 ? ' ' : null}
              </span>
            ))}
            {slot >= words.length && <Space refs={dot} />}
          </span>
        </p>
        <p ref={hint} aria-hidden="true" className="pointer-events-none absolute top-[calc(95svh-3rem)] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[14px] font-medium will-change-[opacity] short:hidden" style={{ color: INK, opacity: 0.75 }}>
          Scroll
          <span className="iris-nudge block h-6 w-px bg-current opacity-60" />
        </p>
        <div ref={outro} inert={!arrived} className="iris-outro pointer-events-none absolute inset-x-0 top-0 z-10 h-svh [&_a,&_button]:pointer-events-auto">
          {children}
        </div>
      </div>
      <style>{`
        .iris-nudge { transform-origin: top; animation: iris-nudge 1.8s cubic-bezier(0.65, 0, 0.35, 1) 1.4s infinite; }
        @keyframes iris-nudge { 0% { transform: scaleY(0); } 50% { transform: scaleY(1); } 100% { transform: scaleY(1); opacity: 0; } }
        .iris-outro { opacity: 0; transition: opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1); }
        .iris-outro[data-arrived="true"] { opacity: 1; }
        .iris-outro :is(h2, p, a) { transform: translateY(16px); opacity: 0; transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1); }
        .iris-outro[data-arrived="true"] :is(h2, p, a) { transform: none; opacity: 1; }
        .iris-outro[data-arrived="true"] :is(p, a) { transition-delay: 0.07s; }
      `}</style>
    </section>
  )
}

/** An empty space the size of the mark. The mark itself is drawn on the canvas, in the place measured from this. */
function Space({ refs }: { refs: React.Ref<HTMLSpanElement> }) {
  return (
    <>
      <span ref={refs} aria-hidden="true" className="inline-block h-[0.66em] align-[-0.04em]" style={{ width: `${(0.66 / ASPECT).toFixed(3)}em` }} />{' '}
    </>
  )
}

export default IrisScroll
