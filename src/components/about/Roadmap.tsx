import { useRef, type CSSProperties } from 'react'
import { PebbleMark } from '@/components/brand/PebbleMark'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { range, useReducedMotion, useScrollProgress } from '@/lib/motion'

const stages = [
  { when: 'Now', title: 'Teaching the model to see a movement', body: 'Form analysis on a first set of exercises.' },
  { when: 'Next', title: 'The clinic dashboard, then the patient app', body: 'First programmes, adherence and form trends. Then the app that sends the data.' },
  { when: 'After that', title: 'More movements, chosen with clinics', body: 'The exercises physiotherapists prescribe, in the order clinics need them.' },
]

/** The plan as a path. The line draws itself and each pebble fills as it is reached. The closing section below shares its colour and supplies the gap. */
export function Roadmap() {
  const list = useRef<HTMLOListElement>(null)
  const reduced = useReducedMotion()
  useScrollProgress(list, 'pass', (p) => list.current!.style.setProperty('--t', String(range(p, 0.18, 0.55))), !reduced)
  return (
    <section className="bg-sparrow-paper pt-14 sm:pt-36">
      <Container>
        <Reveal>
          <h2 className="t-title max-w-[14ch] text-sparrow-ink">What we are building, in order.</h2>
        </Reveal>
        <ol ref={list} className="relative mt-8 grid gap-9 sm:mt-20 md:grid-cols-3 md:gap-8" style={{ '--t': reduced ? 1 : 0 } as CSSProperties}>
          <li aria-hidden="true" className="absolute top-2 bottom-2 left-[15px] w-0.5 bg-sparrow-line md:top-[13px] md:right-0 md:bottom-auto md:left-0 md:h-0.5 md:w-auto">
            <span className="block h-full w-full origin-top-left bg-sparrow-pine max-md:[transform:scaleY(var(--t))] md:[transform:scaleX(var(--t))]" />
          </li>
          {stages.map((s, i) => (
            <li key={s.when} className="relative max-md:pl-14">
              <span className="flex h-7 w-8 items-center justify-center bg-sparrow-paper text-sparrow-line max-md:absolute max-md:left-0 md:w-12 md:justify-start">
                <PebbleMark className="h-6 w-auto" />
                <PebbleMark className="absolute h-6 w-auto text-sparrow-pine" style={{ opacity: `clamp(0, calc((var(--t) - ${i * 0.333}) * 14), 1)` }} />
              </span>
              <p className="text-[15px] font-medium text-sparrow-pine md:mt-7">{s.when}</p>
              <h3 className="t-tile mt-2 max-w-[18ch] text-sparrow-ink">{s.title}</h3>
              <p className="mt-3 max-w-[32ch] text-[17px] leading-relaxed text-sparrow-slate">{s.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}
