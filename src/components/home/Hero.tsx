import { useRef } from 'react'
import { FitPhone } from '@/components/product/FitPhone'
import { LivePhone } from '@/components/product/LivePhone'
import { ProductDashboard } from '@/components/product/ProductDashboard'
import { Button } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Headline } from '@/components/ui/Headline'
import { Reveal } from '@/components/ui/Reveal'
import { links } from '@/config/site.js'
import { range, smooth, useReducedMotion, useScrollProgress } from '@/lib/motion'

/** The promise, then both halves of the product. The screen starts tipped back and settles flat as you scroll. */
export function Hero() {
  const stage = useRef<HTMLDivElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const phone = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useScrollProgress(
    stage,
    'enter',
    (p) => {
      const k = smooth(range(p, 0.25, 0.85))
      screen.current!.style.transform = `perspective(1800px) rotateX(${(22 * (1 - k)).toFixed(2)}deg) scale(${(0.92 + 0.08 * k).toFixed(4)})`
      phone.current!.style.transform = `translateY(${(90 * (1 - k)).toFixed(1)}px)`
    },
    !reduced,
  )

  return (
    <section className="overflow-x-clip pt-9 sm:pt-[clamp(3.5rem,9vh,7rem)]">
      <Container className="text-center">
        <Headline text="Rehab doesn’t stop when the appointment does." className="mx-auto max-w-[16ch]" />
        <Reveal delay={120}>
          <p className="t-lead mx-auto mt-4 max-w-[34ch] text-sparrow-slate sm:mt-7 sm:max-w-[44ch]">
            Pebble coaches patients through their exercises at home, and shows their physiotherapist how it went.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
            <Button href={links.demo}>Book a demo</Button>
            <Button href="#how-it-works" variant="text">
              See how it works
            </Button>
          </div>
        </Reveal>
      </Container>

      <div ref={stage} className="mx-auto mt-6 max-w-[1360px] px-3 sm:mt-20 sm:px-6">
        <div className="sparrow-mint-bg overflow-hidden rounded-[2.25rem] md:hidden">
          <FitPhone className="h-[474px] py-6" max={0.82} />
        </div>
        <div className="sparrow-mint-bg rounded-[2.75rem] px-10 pt-16 pb-20 max-md:hidden">
          <div className="relative mx-auto max-w-[1120px]">
            <div ref={screen} className="origin-top will-change-transform xl:mr-[232px]">
              <ProductDashboard />
            </div>
            <div ref={phone} className="absolute right-0 -bottom-8 will-change-transform max-xl:hidden">
              <LivePhone className="scale-[0.94]" />
            </div>
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-sparrow-slate max-md:hidden">Try it: choose a patient, or move across the chart. Sample data.</p>
      </div>
    </section>
  )
}
