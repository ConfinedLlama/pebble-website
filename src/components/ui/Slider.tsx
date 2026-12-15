import { useRef, type PointerEvent, type Ref } from 'react'
import { clamp } from '@/lib/motion'

const THUMB = 34

type Props = {
  ref?: Ref<HTMLInputElement>
  label: string
  /** Called with 0 to 1 whenever a person moves it. */
  onMove: (value: number) => void
}

/** Moves the thumb and the filled part of the track, from outside React. */
export function setSlider(input: HTMLInputElement | null, value: number) {
  if (!input) return
  input.value = String(Math.round(value * 100))
  // The fill follows the thumb's centre, which stops half a thumb short of each end.
  input.style.setProperty('--v', `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${value.toFixed(3)})`)
}

/**
 * A slider that takes a finger anywhere along its track. Safari on iPhone only starts a drag on the thumb
 * itself, so the wrapper reads the pointer and the real input stays for the keyboard and screen readers.
 * Vertical swipes that begin here still scroll the page.
 */
export function Slider({ ref, label, onMove }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const press = useRef<{ x: number; y: number; held: boolean } | null>(null)

  const take = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    const value = clamp((e.clientX - r.left - THUMB / 2) / (r.width - THUMB))
    setSlider(box.current!.querySelector('input'), value)
    onMove(value)
  }
  return (
    <div
      ref={box}
      onPointerDown={(e) => {
        press.current = { x: e.clientX, y: e.clientY, held: e.pointerType === 'mouse' }
        if (!press.current.held) return
        e.currentTarget.setPointerCapture(e.pointerId)
        take(e)
      }}
      onPointerMove={(e) => {
        const p = press.current
        if (!p) return
        if (!p.held) {
          if (Math.abs(e.clientX - p.x) < 4) return
          p.held = true
          e.currentTarget.setPointerCapture(e.pointerId)
        }
        take(e)
      }}
      onPointerUp={(e) => {
        if (press.current) take(e)
        press.current = null
      }}
      onPointerCancel={() => (press.current = null)}
      className="cursor-pointer touch-pan-y select-none"
    >
      <input
        ref={ref}
        type="range"
        min="0"
        max="100"
        defaultValue="0"
        aria-label={label}
        onChange={(e) => {
          const value = Number(e.target.value) / 100
          setSlider(e.target, value)
          onMove(value)
        }}
        className="range"
      />
    </div>
  )
}
