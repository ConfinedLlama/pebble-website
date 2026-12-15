import { useState } from 'react'
import { PebbleMark } from '@/components/brand/PebbleMark'
import { LineChart } from '@/components/ui/LineChart'
import { useTween } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { caseload } from './sample'

const WEEKS = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6']
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/** A working sketch of the physiotherapist's dashboard. Choosing a patient moves every number and line. */
export function ProductDashboard({ className }: { className?: string }) {
  const [chosen, setChosen] = useState(0)
  const p = caseload[chosen]
  const [adherence, form, flagged] = useTween([p.adherence, p.form[p.form.length - 1], p.flagged])
  const days = useTween(p.week)

  return (
    <div
      role="group"
      aria-label="Interactive dashboard preview with sample patients"
      className={cn('grid overflow-hidden rounded-[1.4rem] bg-white text-left shadow-[0_50px_100px_-40px_rgba(14,42,36,0.45),0_0_0_1px_rgba(14,42,36,0.06)] md:grid-cols-[232px_1fr]', className)}
    >
      <div className="min-w-0 border-sparrow-ink/[0.07] bg-sparrow-paper/70 max-md:border-b md:border-r">
        <div className="flex items-center gap-2 px-5 pt-5 pb-3 text-[15px] font-semibold text-sparrow-ink max-md:hidden">
          <PebbleMark className="h-4 w-auto" /> Patients
        </div>
        <div className="flex gap-1 p-2.5 max-md:overflow-x-auto md:flex-col">
          {caseload.map((c, i) => (
            <button
              key={c.name}
              type="button"
              aria-pressed={i === chosen}
              onClick={() => setChosen(i)}
              className="flex min-h-12 shrink-0 items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/70 aria-pressed:bg-white aria-pressed:shadow-[0_1px_4px_rgba(14,42,36,0.1)]"
            >
              <span className={cn('flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors', i === chosen ? 'bg-sparrow-pine text-white' : 'bg-sparrow-mist text-sparrow-ink')}>
                {c.initials}
              </span>
              <span className="pr-1">
                <span className="block text-sm font-medium text-sparrow-ink">{c.name}</span>
                <span className="block text-xs text-sparrow-slate max-md:hidden">{c.plan}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="min-w-0 p-5 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-xl font-semibold tracking-[-0.02em] text-sparrow-ink sm:text-2xl">{p.name}</p>
          <p className="text-sm text-sparrow-slate">
            {p.plan}, week {p.weekNo} of 12
          </p>
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-4 border-y border-sparrow-ink/[0.07] py-4">
          {[
            ['Adherence', `${Math.round(adherence)}%`],
            ['Form score', Math.round(form)],
            ['Flagged reps', Math.round(flagged)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-sparrow-slate sm:text-[13px]">{k}</dt>
              <dd className="tnum mt-0.5 text-2xl font-semibold tracking-[-0.03em] text-sparrow-ink sm:text-[2rem]">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
          <div className="min-w-0">
            <p className="mb-7 text-sm font-medium text-sparrow-ink">Form score by week</p>
            <LineChart name="Form score" values={p.form} labels={WEEKS} min={40} className="h-40" />
          </div>
          <div>
            <p className="text-sm font-medium text-sparrow-ink">Sessions this week</p>
            <div aria-hidden="true" className="mt-4 flex h-40 items-end gap-2">
              {DAYS.map((d, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center gap-2">
                  <div className="flex w-full flex-1 items-end overflow-hidden rounded-lg bg-sparrow-paper">
                    <div className="w-full rounded-lg bg-sparrow-seafoam" style={{ height: `${days[i]}%` }} />
                  </div>
                  <span className="text-xs text-sparrow-slate">{d}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
