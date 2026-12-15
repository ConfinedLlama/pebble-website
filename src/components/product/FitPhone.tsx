import { useLayoutEffect, useRef } from 'react'
import { LivePhone } from './LivePhone'
import { cn } from '@/lib/utils'

const HEIGHT = 530

/** The phone, sized to whatever height its box has. Measured in code because CSS cannot turn a length into a scale on older iPhones. */
export function FitPhone({ dark, playing, max = 1, className }: { dark?: boolean; playing?: boolean; max?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const phone = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const fit = () => {
      const s = getComputedStyle(box.current!)
      const room = box.current!.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)
      phone.current!.style.transform = `scale(${Math.min(max, room / HEIGHT).toFixed(3)})`
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [max])
  return (
    <div ref={box} className={cn('flex items-center justify-center', className)}>
      <div ref={phone} className="shrink-0">
        <LivePhone dark={dark} playing={playing} />
      </div>
    </div>
  )
}
