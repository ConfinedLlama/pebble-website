import { useRef, useState, type ReactNode } from 'react'
import { LivePhone } from '@/components/product/LivePhone'
import { Container } from '@/components/ui/Container'
import { clamp, range, useReducedMotion, useScrollProgress } from '@/lib/motion'
import { cn } from '@/lib/utils'

const steps: { title: string; body: string; phone?: boolean; scene: ReactNode }[] = [
  { title: 'Prescribe', body: 'The physiotherapist builds a programme and assigns it to the patient.', scene: <Programme /> },
  { title: 'Perform', body: 'The patient props up a phone at home. Pebble reads their joint angles and cues every rep.', phone: true, scene: <LivePhone className="shrink-0 lg:scale-[min(1.1,calc(68svh/530px))]" /> },
  { title: 'Review', body: 'Adherence, form scores and flagged reps are ready before the next session.', scene: <Summary /> },
]

/** Three steps. Large screens pin one stage and scroll through it; phones get cards to swipe. */
export function HowItWorks() {
  const section = useRef<HTMLDivElement>(null)
  const bars = useRef<(HTMLSpanElement | null)[]>([])
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()

  useScrollProgress(section, 'pin', (p) => {
    const at = clamp(Math.floor(p * steps.length), 0, steps.length - 1)
    setActive(at)
    bars.current.forEach((b, i) => b && (b.style.transform = `scaleX(${range(p * steps.length, i, i + 1)})`))
  })

  const go = (i: number) => {
    const el = section.current!
    const travel = el.offsetHeight - window.innerHeight
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + (travel * (i + 0.5)) / steps.length, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <section id="how-it-works" className="bg-white">
      <div className="py-20 lg:hidden">
        <Container>
          <h2 className="t-title text-sparrow-ink">From the clinic to home and back.</h2>
        </Container>
        <ol className="swipe mt-9 gap-3 px-5 sm:px-8">
          {steps.map((s) => (
            <li key={s.title} className="sparrow-mint-bg flex h-[560px] w-[min(84vw,380px)] flex-col overflow-hidden rounded-[2rem] p-6">
              <h3 className="t-tile text-sparrow-ink">{s.title}</h3>
              <p className="mt-2 text-[17px] leading-snug text-sparrow-ink/80">{s.body}</p>
              <div aria-hidden="true" className={s.phone ? 'mt-6 flex justify-center' : 'mt-auto'}>
                {s.scene}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div ref={section} className="h-[340svh] max-lg:hidden">
        <div className="sticky top-0 flex h-svh flex-col pt-13">
          <Container className="grid min-h-0 flex-1 grid-cols-[minmax(0,5fr)_minmax(0,7fr)] content-center items-center gap-x-16 py-6">
            <div>
              <h2 className="t-title text-sparrow-ink">From the clinic to home and back.</h2>
              <ol className="mt-10">
                {steps.map((s, i) => (
                  <li key={s.title}>
                    <button type="button" onClick={() => go(i)} aria-current={i === active ? 'step' : undefined} className="group block w-full py-4 text-left">
                      <span className={cn('t-tile block transition-colors duration-500', i === active ? 'text-sparrow-ink' : 'text-sparrow-ink/35 group-hover:text-sparrow-ink/60')}>{s.title}</span>
                      <span className={cn('grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]', i === active ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                        <span className="overflow-hidden">
                          <span className="block max-w-[38ch] pt-2 text-[17px] leading-relaxed text-sparrow-slate">{s.body}</span>
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <div aria-hidden="true" className="mt-3 flex max-w-xs gap-2">
                {steps.map((s, i) => (
                  <span key={s.title} className="h-1 flex-1 overflow-hidden rounded-full bg-sparrow-mist">
                    <span ref={(n) => void (bars.current[i] = n)} className="block h-full origin-left rounded-full bg-sparrow-pine" style={{ transform: 'scaleX(0)' }} />
                  </span>
                ))}
              </div>
            </div>
            <div aria-hidden="true" className="sparrow-mint-bg relative h-[min(74svh,640px)] overflow-hidden rounded-[2.75rem]">
              {steps.map((s, i) => (
                <div
                  key={s.title}
                  className={cn(
                    'absolute inset-0 flex items-center justify-center p-5 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    i === active ? 'opacity-100' : i < active ? '-translate-y-10 scale-95 opacity-0' : 'translate-y-14 scale-95 opacity-0',
                  )}
                >
                  {s.scene}
                </div>
              ))}
            </div>
          </Container>
        </div>
      </div>
    </section>
  )
}

function Programme() {
  return (
    <div className="w-full max-w-sm rounded-[1.6rem] bg-white p-6 shadow-[0_30px_70px_-30px_rgba(14,42,36,0.4)]">
      <p className="text-sm text-sparrow-slate">Programme for A. Lim</p>
      <p className="mt-0.5 text-xl font-semibold tracking-[-0.02em] text-sparrow-ink">ACL rehab, week 6</p>
      <ul className="mt-5 divide-y divide-sparrow-ink/[0.07]">
        {[
          ['Bodyweight squat', '3 × 12'],
          ['Sit to stand', '3 × 10'],
          ['Heel slide', '2 × 15'],
        ].map(([name, dose]) => (
          <li key={name} className="flex items-center justify-between py-3.5 text-[15px]">
            <span className="font-medium text-sparrow-ink">{name}</span>
            <span className="tnum text-sparrow-slate">{dose}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 rounded-full bg-sparrow-pine py-3 text-center text-[15px] font-medium text-white">Assign to patient</div>
    </div>
  )
}

function Summary() {
  return (
    <div className="w-full max-w-sm rounded-[1.6rem] bg-white p-6 shadow-[0_30px_70px_-30px_rgba(14,42,36,0.4)]">
      <p className="text-sm text-sparrow-slate">Since the last session</p>
      <div className="mt-4 flex items-center gap-5">
        <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90">
          <circle cx="60" cy="60" r="50" fill="none" stroke="var(--sparrow-mist)" strokeWidth="13" />
          <circle cx="60" cy="60" r="50" fill="none" stroke="var(--sparrow-pine)" strokeWidth="13" strokeLinecap="round" pathLength="100" strokeDasharray="84 100" />
        </svg>
        <div>
          <p className="tnum text-[2.75rem] leading-none font-semibold tracking-[-0.04em] text-sparrow-ink">84%</p>
          <p className="mt-1.5 text-[15px] text-sparrow-slate">of sessions done</p>
        </div>
      </div>
      <dl className="mt-5 divide-y divide-sparrow-ink/[0.07] text-[15px]">
        {[
          ['Form score', '86, up from 79'],
          ['Flagged reps', '12 to review'],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between py-3.5">
            <dt className="text-sparrow-slate">{k}</dt>
            <dd className="tnum font-medium text-sparrow-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
