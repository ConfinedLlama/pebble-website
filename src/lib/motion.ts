/*
  Motion for the whole site, without a library.

  Every scroll-linked section shares one scroll listener and one animation frame. Each frame reads all
  positions first and writes afterwards, so sections never force each other to re-measure. The loop sleeps
  when nothing is moving, and values are written straight to the DOM, so scrolling renders no React.
*/
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (t: number) => t * t * (3 - 2 * t)
/** Where v sits between a and b, from 0 to 1. */
export const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a))

const REDUCED = '(prefers-reduced-motion: reduce)'
/** Below the large breakpoint: phones and small tablets. */
export const COMPACT = '(max-width: 1023.98px)'
/** A phone on its side. Matches the `short` variant in index.css. */
export const SHORT = '(orientation: landscape) and (max-height: 500px)'

export const prefersReducedMotion = () => matchMedia(REDUCED).matches

export function useMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const q = matchMedia(query)
      q.addEventListener('change', notify)
      return () => q.removeEventListener('change', notify)
    },
    () => matchMedia(query).matches,
    () => false,
  )
}
export const useReducedMotion = () => useMedia(REDUCED)

type Tracked = { el: HTMLElement; mode: ScrollMode; write: (p: number) => void; now: number; target: number }
/**
 * pin: 0 when the section reaches the top, 1 when its sticky child lets go.
 * pass: 0 when the top edge enters at the bottom of the screen, 1 when the section has left the top.
 * enter: 0 when the top edge enters at the bottom, 1 when it reaches the top.
 */
export type ScrollMode = 'pin' | 'pass' | 'enter'

const tracked = new Set<Tracked>()
let frame = 0
let last = 0

function measure({ el, mode }: Tracked) {
  const r = el.getBoundingClientRect()
  const vh = window.innerHeight
  // Measured against the pinned child, not the window, so Safari's address bar coming and going changes nothing.
  if (mode === 'pin') return clamp(-r.top / Math.max(1, r.height - ((el.firstElementChild as HTMLElement)?.offsetHeight || vh)))
  if (mode === 'enter') return clamp((vh - r.top) / vh)
  return clamp((vh - r.top) / (vh + r.height))
}

function loop(time: number) {
  frame = 0
  const dt = Math.min(0.05, (time - last) / 1000 || 0.016)
  last = time
  for (const t of tracked) t.target = measure(t)
  // A finger already moves smoothly. Easing on top of it would only make the page feel behind.
  const direct = matchMedia('(pointer: coarse)').matches
  let moving = false
  for (const t of tracked) {
    if (t.now === t.target) continue
    const gap = t.target - t.now
    // Ease towards the scroll so a mouse wheel's jumps look continuous; snap across long jumps.
    t.now = direct || Math.abs(gap) < 0.0004 || Math.abs(gap) > 0.6 ? t.target : t.now + gap * (1 - Math.exp(-dt * 11))
    t.write(t.now)
    if (t.now !== t.target) moving = true
  }
  if (moving) wake()
}
function wake() {
  if (!frame) {
    if (performance.now() - last > 100) last = performance.now()
    frame = requestAnimationFrame(loop)
  }
}

/** Calls write with the section's scroll progress whenever it changes. */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, mode: ScrollMode, write: (p: number) => void, enabled = true) {
  const latest = useRef(write)
  latest.current = write
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    const entry: Tracked = { el, mode, write: (p) => latest.current(p), now: 0, target: 0 }
    entry.now = entry.target = measure(entry)
    entry.write(entry.now)
    if (tracked.size === 0) {
      addEventListener('scroll', wake, { passive: true })
      addEventListener('resize', wake)
    }
    tracked.add(entry)
    return () => {
      tracked.delete(entry)
      if (tracked.size === 0) {
        removeEventListener('scroll', wake)
        removeEventListener('resize', wake)
      }
    }
  }, [ref, mode, enabled])
}

/** Runs a frame callback only while the element is on screen. */
export function useTicker(ref: RefObject<Element | null>, tick: (dt: number, elapsed: number) => void, enabled = true) {
  const latest = useRef(tick)
  latest.current = tick
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let raf = 0
    let then = 0
    let elapsed = 0
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - then) / 1000)
      then = now
      elapsed += dt
      latest.current(dt, elapsed)
      raf = requestAnimationFrame(step)
    }
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (!e.isIntersecting) return
      then = performance.now()
      raf = requestAnimationFrame(step)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [ref, enabled])
}

/** True once the element has come into view. */
export function useSeen(ref: RefObject<Element | null>, amount = 0.2, margin = '0px') {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: amount, rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, seen, amount, margin])
  return seen
}

/** Glides a list of numbers to new values, for charts and counters. */
export function useTween(target: number[], ms = 600) {
  const [shown, setShown] = useState(target)
  const current = useRef(target)
  const key = target.join()
  useEffect(() => {
    const to = key.split(',').map(Number)
    const from = current.current
    const set = (v: number[]) => {
      current.current = v
      setShown(v)
    }
    if (prefersReducedMotion() || from.length !== to.length) return set(to)
    if (from.join() === key) return
    const start = performance.now()
    let raf = requestAnimationFrame(function step(now) {
      const t = clamp((now - start) / ms)
      const e = 1 - (1 - t) ** 4
      set(to.map((v, i) => lerp(from[i], v, e)))
      if (t < 1) raf = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(raf)
  }, [key, ms])
  return shown
}
