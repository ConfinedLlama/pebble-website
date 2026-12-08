import { IrisScroll } from '@/components/ui/iris-scroll'
import PhoneMock from '@/components/mocks/PhoneMock.jsx'
import Icon from '@/components/ui/Icon.jsx'

/* Small notes that float around the phone, like the feedback a patient sees mid-set. */
const notes = [
  { text: 'Knee at 92°', className: 'left-[6%] top-[22%] sm:left-[14%] lg:left-auto lg:right-[34%]', delay: '0s' },
  { text: 'Rep 8 of 12', className: 'right-[5%] top-[34%] sm:right-[14%] lg:right-[8%]', delay: '0.6s' },
  { text: 'Nice depth!', className: 'left-[6%] top-[47%] sm:left-[18%] sm:top-[58%] lg:left-auto lg:right-[36%] lg:top-[64%]', delay: '1.2s', good: true },
]

function Scene() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      {/* Mint glows on Pine */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_72%_30%,rgb(158_211_193/0.32),transparent_70%),radial-gradient(ellipse_55%_60%_at_15%_85%,rgb(182_214_224/0.22),transparent_70%)]" />

      <div className="absolute inset-x-0 top-[calc(4rem+2vh)] flex justify-center lg:top-1/2 lg:left-auto lg:right-[14%] lg:-translate-y-1/2 lg:justify-end">
        <div className="reveal-bob origin-top scale-[0.82] sm:scale-95 lg:scale-110">
          <PhoneMock />
        </div>
      </div>

      {notes.map((n) => (
        <span
          key={n.text}
          className={`reveal-float absolute inline-flex items-center gap-1.5 rounded-full bg-sparrow-paper px-3.5 py-2 text-sm font-semibold text-sparrow-ink shadow-[0_12px_30px_-12px_rgba(0,0,0,0.45)] ${n.className}`}
          style={{ animationDelay: n.delay }}
        >
          {n.good ? (
            <Icon name="check" className="h-4 w-4 text-brand-700" />
          ) : (
            <span className="h-2 w-2 rounded-full bg-sparrow-seafoam" />
          )}
          {n.text}
        </span>
      ))}

      <style>{`
        .reveal-float { animation: reveal-float 4.2s ease-in-out infinite; }
        .reveal-bob { animation: reveal-bob 5.5s ease-in-out infinite; }
        @keyframes reveal-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes reveal-bob { 0%, 100% { translate: 0 0; } 50% { translate: 0 -6px; } }
        @media (prefers-reduced-motion: reduce) { .reveal-float, .reveal-bob { animation: none; } }
      `}</style>
    </div>
  )
}

/**
 * The pebble in the line opens onto the patient's living room: a phone propped up, counting reps.
 * Sits between the hero and the problem section.
 */
export default function PebbleReveal() {
  return (
    <IrisScroll
      text="Recovery happens between appointments."
      at={3}
      scene={<Scene />}
      sceneClassName="bg-brand-800"
      length={1.6}
    >
      <div className="flex h-full flex-col justify-end bg-[linear-gradient(0deg,rgb(8_61_50/0.92),rgb(8_61_50/0.55)_35%,transparent_60%)] px-[6vw] pb-[8vh] text-white lg:bg-[linear-gradient(90deg,rgb(8_61_50/0.85),transparent_55%)] lg:justify-center lg:pb-0">
        <div className="max-w-xl">
          <h2 className="text-[clamp(2.2rem,5vw,4rem)] font-bold leading-[1.02] tracking-[-0.035em] text-white">
            Every rep at home, seen.
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-brand-100">
            Pebble follows each rep through the phone camera and sends the results to the physiotherapist
            before the next session.
          </p>
          <a
            href="#how-it-works"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-sparrow-paper px-6 py-3 text-base font-semibold text-sparrow-ink transition-colors duration-200 hover:bg-sparrow-mint"
          >
            See how it works
            <Icon name="arrowRight" className="h-4 w-4" />
          </a>
        </div>
      </div>
    </IrisScroll>
  )
}
