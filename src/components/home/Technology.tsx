import { useRef, useState, type CSSProperties } from 'react'
import { PoseFigure, type FigureHandle } from '@/components/product/PoseFigure'
import { Container } from '@/components/ui/Container'
import { clamp, range, smooth, useReducedMotion, useScrollProgress } from '@/lib/motion'
import { squatPose } from '@/lib/pose'
import { cn } from '@/lib/utils'

const stages = [
  { title: 'First, it finds the joints.', body: 'A pose model locates the body joints in every frame of the camera feed.' },
  { title: 'Then it measures the angles.', body: 'Those points become the joint angles that define a movement, such as the knee, hip and trunk.' },
  { title: 'Then it judges the rep.', body: 'The models learn from correct and incorrect versions of the same exercise, labelled the way a clinician would judge them.' },
]
const last = squatPose(0.84)

/** The product's three steps, driven by scroll: loose points lock on, limbs and angles appear, a verdict lands. */
export function Technology() {
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const figure = useRef<FigureHandle>(null)
  const knee = useRef<HTMLSpanElement>(null)
  const hip = useRef<HTMLSpanElement>(null)
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()

  useScrollProgress(section, 'pin', (raw) => {
    const p = reduced ? 1 : raw
    setActive(clamp(Math.floor(p * 3), 0, 2))
    const lock = smooth(range(p, 0.04, 0.26))
    const pose = squatPose(0.84 * smooth(range(p, 0.36, 0.62)))
    figure.current!.draw(pose, 1 - lock)
    const s = stage.current!.style
    s.setProperty('--bone', String(range(p, 0.2, 0.3)))
    s.setProperty('--arc', String(range(p, 0.34, 0.42)))
    s.setProperty('--body', String(range(p, 0.64, 0.76)))
    s.setProperty('--read', String(range(p, 0.34, 0.42)))
    s.setProperty('--verdict', String(smooth(range(p, 0.72, 0.82))))
    knee.current!.textContent = `${Math.round(pose.angles.knee)}°`
    hip.current!.textContent = `${Math.round(pose.angles.hip)}°`
  })

  return (
    <section ref={section} id="technology" className={cn('bg-sparrow-paper', reduced ? 'py-28' : 'h-[360svh]')}>
      <div className={cn(!reduced && 'sticky top-0 flex h-svh flex-col pt-13')}>
        <Container className="grid min-h-0 flex-1 items-center gap-x-12 gap-y-2 py-6 max-lg:grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-2">
          <div
            ref={stage}
            aria-hidden="true"
            className="relative mx-auto h-full max-h-[620px] w-full max-w-[520px] max-lg:min-h-[280px] lg:order-2"
            style={{ '--bone': 0, '--arc': 0, '--body': 0, '--read': 0, '--verdict': 0 } as CSSProperties}
          >
            <PoseFigure ref={figure} pose={last} className="absolute inset-0 h-full w-full p-[6%]" />
            <Reading label="Knee" value={knee} className="top-[58%] right-0" />
            <Reading label="Hip" value={hip} className="top-[50%] left-0" />
            <div className="absolute top-[8%] right-0 rounded-2xl bg-sparrow-pine px-5 py-3.5 text-white" style={{ opacity: 'var(--verdict)', transform: 'translateY(calc((1 - var(--verdict)) * 18px))' }}>
              <p className="text-lg font-semibold tracking-[-0.02em]">Good rep</p>
              <p className="text-sm text-white/80">Full depth, chest up</p>
            </div>
          </div>
          <div className="lg:order-1">
            <h2 className="text-[17px] font-medium text-sparrow-pine">How the form analysis works</h2>
            <div className={cn('grid', reduced ? 'gap-10 pt-4' : 'pt-3')}>
              {stages.map((s, i) => (
                <div
                  key={s.title}
                  className={cn(
                    'transition-[opacity,transform] duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    !reduced && 'col-start-1 row-start-1',
                    !reduced && i !== active && (i < active ? '-translate-y-8 opacity-0' : 'translate-y-8 opacity-0'),
                  )}
                >
                  <h3 className="t-title max-w-[12ch] text-sparrow-ink">{s.title}</h3>
                  <p className="t-lead mt-4 max-w-[36ch] text-sparrow-slate">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </div>
    </section>
  )
}

function Reading({ label, value, className }: { label: string; value: React.Ref<HTMLSpanElement>; className: string }) {
  return (
    <div className={cn('absolute', className)} style={{ opacity: 'var(--read)' }}>
      <p className="text-sm text-sparrow-slate">{label}</p>
      <p className="tnum text-3xl font-semibold tracking-[-0.04em] text-sparrow-ink sm:text-4xl">
        <span ref={value} />
      </p>
    </div>
  )
}
