import { useRef, useState, type ReactNode } from 'react'
import { FitPhone } from '@/components/product/FitPhone'
import { Container } from '@/components/ui/Container'
import { SwipeRow } from '@/components/ui/SwipeRow'
import { clamp, range, useReducedMotion, useScrollProgress } from '@/lib/motion'
import { cn } from '@/lib/utils'

/** scene is for the large pinned stage, card for the smaller panel on phones. */
const steps: { title: string; body: string; brief: string; scene: ReactNode; card: ReactNode }[] = [
  {
    title: 'Prescribe',
    body: 'The physiotherapist builds a programme and assigns it to the patient.',
    brief: 'The physiotherapist builds the programme.',
    scene: <Programme />,
    card: <Programme />,
  },
  {
    title: 'Perform',
    body: 'The patient props up a phone at home. Pebble reads their joint angles and cues every rep.',
    brief: 'Pebble reads joint angles and cues every rep.',
    scene: <FitPhone className="h-full w-full" max={1.1} />,
    card: <SetCard />,
  },
  {
    title: 'Review',
    body: 'Adherence, form scores and flagged reps are ready before the next session.',
    brief: 'Scores and flagged reps, before the next visit.',
    scene: <Summary />,
    card: <Summary />,
  },
]

/** Three steps. Large screens pin one stage and scroll through it; phones get cards to swipe. */
export function HowItWorks() {
  const section = useRef<HTMLDivElement>(null)
  const bars = useRef<(HTMLSpanElement | null)[]>([])
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()

  useScrollProgress(section, 'pin', (p) => {
    setActive(clamp(Math.floor(p * steps.length), 0, steps.length - 1))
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
      <div className="py-14 lg:hidden">
        <Container>
          <h2 className="t-title text-sparrow-ink">From the clinic to home and back.</h2>
        </Container>
        <SwipeRow label="How Pebble works" ordered className="mt-6">
          {steps.map((s, i) => (
            <div key={s.title} className="sparrow-mint-bg flex h-[min(27rem,calc(100svh-9.5rem))] min-h-[26rem] w-[min(80vw,360px)] flex-col justify-between gap-4 overflow-hidden rounded-[2rem] p-5">
              <div>
                <h3 className="t-tile text-sparrow-ink">
                  <span className="mr-2 text-sparrow-pine">{i + 1}</span>
                  {s.title}
                </h3>
                <p className="mt-1.5 text-[17px] leading-snug text-sparrow-ink/80">{s.brief}</p>
              </div>
              <div aria-hidden="true">{s.card}</div>
            </div>
          ))}
        </SwipeRow>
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
                    'absolute inset-0 flex items-center justify-center p-6 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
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

const panel = 'w-full max-w-sm rounded-[1.4rem] bg-white p-5 shadow-[0_30px_70px_-30px_rgba(14,42,36,0.4)] lg:rounded-[1.6rem] lg:p-6'
const row = 'flex items-center justify-between py-2.5 text-[15px] lg:py-3.5'

function Programme() {
  return (
    <div className={panel}>
      <p className="text-sm text-sparrow-slate">Programme for A. Lim</p>
      <p className="mt-0.5 text-xl font-semibold tracking-[-0.02em] text-sparrow-ink">ACL rehab, week 6</p>
      <ul className="mt-3 divide-y divide-sparrow-ink/[0.07] lg:mt-5">
        {[
          ['Bodyweight squat', '3 × 12'],
          ['Sit to stand', '3 × 10'],
          ['Heel slide', '2 × 15'],
        ].map(([name, dose]) => (
          <li key={name} className={row}>
            <span className="font-medium text-sparrow-ink">{name}</span>
            <span className="tnum text-sparrow-slate">{dose}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex items-center justify-center gap-2 rounded-2xl bg-sparrow-paper py-2.5 text-[15px] font-medium text-sparrow-pine lg:mt-4 lg:py-3">
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 8.5 3.2 3.2L13 4.8" />
        </svg>
        Assigned to A. Lim
      </p>
    </div>
  )
}

/** The patient's set in progress, in words and numbers. The ring has its own section. */
function SetCard() {
  return (
    <div className={panel}>
      <div className="flex justify-between text-sm text-sparrow-slate">
        <span>Bodyweight squat</span>
        <span>Set 2 of 3</span>
      </div>
      <p className="mt-5 text-[1.75rem] leading-none font-semibold tracking-[-0.03em] text-sparrow-pine">A little lower</p>
      <p className="tnum mt-6 text-[3.5rem] leading-none font-semibold tracking-[-0.05em] text-sparrow-ink">
        8 <span className="text-xl tracking-[-0.02em] text-sparrow-slate">of 12 reps</span>
      </p>
      <div className="mt-5 flex gap-1">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className={cn('h-2.5 flex-1 rounded-full', i < 8 ? 'bg-sparrow-pine' : 'bg-sparrow-mist')} />
        ))}
      </div>
    </div>
  )
}

function Summary() {
  return (
    <div className={panel}>
      <p className="text-sm text-sparrow-slate">Since the last session</p>
      <p className="tnum mt-3 text-[3.25rem] leading-none font-semibold tracking-[-0.05em] text-sparrow-ink lg:text-[4rem]">
        84% <span className="text-base tracking-[-0.01em] text-sparrow-slate">of sessions</span>
      </p>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-sparrow-mist">
        <div className="h-full w-[84%] rounded-full bg-sparrow-pine" />
      </div>
      <dl className="mt-3 divide-y divide-sparrow-ink/[0.07] lg:mt-5">
        {[
          ['Form score', '86, up from 79'],
          ['Flagged reps', '12 to review'],
        ].map(([k, v]) => (
          <div key={k} className={row}>
            <dt className="text-sparrow-slate">{k}</dt>
            <dd className="tnum font-medium text-sparrow-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
