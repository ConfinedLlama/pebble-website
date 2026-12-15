import { useState, type ReactNode } from 'react'
import { caseload } from '@/components/product/sample'
import { Container } from '@/components/ui/Container'
import { LineChart } from '@/components/ui/LineChart'
import { Reveal } from '@/components/ui/Reveal'
import { Segmented } from '@/components/ui/Segmented'
import { useTween } from '@/lib/motion'
import { LIMITS } from '@/lib/pose'
import { cn } from '@/lib/utils'

/** Four small tools, each one usable, each showing a single thing the dashboard is for. */
export function ForClinics() {
  return (
    <section id="for-clinics" className="bg-white py-20 sm:py-36">
      <Container>
        <Reveal>
          <h2 className="t-title max-w-[13ch] text-sparrow-ink">See the other six days of the week.</h2>
          <p className="t-lead mt-5 max-w-[42ch] text-sparrow-slate">You no longer have to ask patients how their home rehab went.</p>
        </Reveal>
        <div className="mt-9 grid gap-3 sm:mt-16 lg:gap-4 lg:grid-cols-12">
          <Tile className="lg:col-span-5" title="Your caseload on one screen" body="See who is keeping up and who has gone quiet.">
            <Caseload />
          </Tile>
          <Tile className="lg:col-span-7" delay={80} title="Form quality over time" body="Follow a movement week to week, not from one rep in front of you.">
            <LineChart name="Squat form score" values={[54, 58, 57, 66, 70, 69, 78, 84, 88]} labels={Array.from({ length: 9 }, (_, i) => `Week ${i + 1}`)} min={35} band={[80, 95]} className="mt-10 min-h-56 flex-1" />
          </Tile>
          <Tile className="lg:col-span-7" title="Every flagged rep" body="Choose a rep to see exactly where it changed.">
            <Reps />
          </Tile>
          <Tile className="lg:col-span-5" delay={80} title="Adjust from the data" body="Change sets, reps or days, and the week updates.">
            <Dose />
          </Tile>
        </div>
      </Container>
    </section>
  )
}

function Tile({ title, body, delay, className, children }: { title: string; body: string; delay?: number; className?: string; children: ReactNode }) {
  return (
    <Reveal delay={delay} className={cn('flex min-w-0 flex-col rounded-[2rem] bg-sparrow-paper p-6 sm:p-9', className)}>
      <h3 className="t-tile text-sparrow-ink">{title}</h3>
      <p className="mt-2 text-[17px] leading-relaxed text-sparrow-slate">{body}</p>
      {children}
    </Reveal>
  )
}

const VIEWS = [
  { value: 'name', label: 'By name' },
  { value: 'attention', label: 'Needs attention' },
] as const
const ROW = 72

function Caseload() {
  const [view, setView] = useState<'name' | 'attention'>('name')
  const order = caseload.map((_, i) => i).sort((a, b) => (view === 'name' ? a - b : caseload[a].adherence - caseload[b].adherence))
  return (
    <>
      <Segmented label="Sort patients" options={VIEWS} value={view} onChange={setView} className="mt-7" />
      <ul className="relative mt-4" style={{ height: ROW * caseload.length }}>
        {caseload.map((c, i) => (
          <li
            key={c.name}
            className="absolute inset-x-0 flex items-center gap-3 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ height: ROW, transform: `translateY(${order.indexOf(i) * ROW}px)` }}
          >
            <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold', c.quiet ? 'bg-[#ffe3b8] text-[#6b4300]' : 'bg-sparrow-mint text-sparrow-ink')}>{c.initials}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium text-sparrow-ink">{c.name}</span>
              <span className="block truncate text-sm text-sparrow-slate">{c.last}</span>
            </span>
            <span className="tnum text-[15px] font-medium text-sparrow-ink">{c.adherence}%</span>
          </li>
        ))}
      </ul>
    </>
  )
}

const ATTEMPTS = [88, 91, 87, 93, 90, 112, 95, 92, 118, 96, 114, 94]
/** The shape of one rep: standing, down to its deepest angle, back up. */
const shape = (deepest: number) => Array.from({ length: 13 }, (_, i) => Math.round(176 - (176 - deepest) * Math.sin((i / 12) * Math.PI) ** 1.6))

function Reps() {
  const [chosen, setChosen] = useState(8)
  const deepest = ATTEMPTS[chosen]
  const short = deepest > LIMITS.target
  return (
    <div className="mt-8 flex flex-1 flex-col">
      <LineChart name={`Knee angle in rep ${chosen + 1}`} values={shape(deepest)} labels={Array.from({ length: 13 }, (_, i) => `${(i * 0.25).toFixed(2)}s`)} min={60} max={185} band={[80, LIMITS.target]} unit="°" className="min-h-44 flex-1" />
      <p aria-live="polite" className="mt-5 text-[15px] text-sparrow-slate">
        <span className="font-medium text-sparrow-ink">Rep {chosen + 1}.</span> Deepest knee angle {deepest}°. {short ? `Stopped short of the ${LIMITS.target}° target.` : 'Reached the target.'}
      </p>
      <div role="group" aria-label="Choose a rep" className="mt-4 grid grid-cols-6 gap-1.5 sm:grid-cols-12">
        {ATTEMPTS.map((a, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === chosen}
            aria-label={`Rep ${i + 1}${a > LIMITS.target ? ', flagged' : ''}`}
            onClick={() => setChosen(i)}
            className={cn(
              'tnum h-11 rounded-xl text-sm font-medium transition-[background-color,box-shadow] duration-200 aria-pressed:shadow-[0_0_0_2px_var(--sparrow-paper),0_0_0_4px_var(--sparrow-pine)]',
              a > LIMITS.target ? 'bg-[#ffe3b8] text-[#6b4300] hover:bg-[#ffd79a]' : 'bg-sparrow-mint text-sparrow-ink hover:bg-sparrow-seafoam',
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}

function Dose() {
  const [dose, setDose] = useState({ Sets: 3, Reps: 12, Days: 4 })
  const most = { Sets: 6, Reps: 20, Days: 7 }
  const [total] = useTween([dose.Sets * dose.Reps * dose.Days], 450)
  return (
    <div className="mt-6 flex flex-1 flex-col">
      <div className="divide-y divide-sparrow-ink/[0.08]">
        {(Object.keys(dose) as (keyof typeof dose)[]).map((k) => (
          <div key={k} className="flex items-center justify-between py-3">
            <span className="text-[17px] text-sparrow-ink">{k}</span>
            <span className="flex items-center gap-1.5">
              <Step label={`Fewer ${k.toLowerCase()}`} disabled={dose[k] <= 1} onClick={() => setDose({ ...dose, [k]: dose[k] - 1 })} />
              <span aria-live="polite" className="tnum w-9 text-center text-lg font-semibold text-sparrow-ink">{dose[k]}</span>
              <Step plus label={`More ${k.toLowerCase()}`} disabled={dose[k] >= most[k]} onClick={() => setDose({ ...dose, [k]: dose[k] + 1 })} />
            </span>
          </div>
        ))}
      </div>
      <div className="mt-auto pt-8">
        <p className="tnum text-[clamp(3rem,6vw,4.5rem)] leading-none font-semibold tracking-[-0.05em] text-sparrow-ink">{Math.round(total)}</p>
        <p className="mt-2 text-[15px] text-sparrow-slate">reps a week</p>
      </div>
    </div>
  )
}

function Step({ label, plus, ...rest }: { label: string; plus?: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-sparrow-ink shadow-[0_1px_4px_rgba(14,42,36,0.1)] transition-[transform,background-color] hover:bg-sparrow-mint active:scale-90 disabled:opacity-40" {...rest}>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d={plus ? 'M8 3v10M3 8h10' : 'M3 8h10'} />
      </svg>
    </button>
  )
}
