import Container from '../ui/Container.jsx'
import Reveal from '../ui/Reveal.jsx'

export default function AboutHero() {
  return (
    <section className="sparrow-mint-bg overflow-hidden pt-16 pb-20 sm:pt-20 sm:pb-24">
      <Container>
        <Reveal className="max-w-3xl">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
            About
          </span>

          <h1 className="mt-5 text-4xl font-bold leading-[1.1] text-ink-900 sm:text-5xl">
            Closing the gap between the clinic and the living room
          </h1>

          <p className="mt-6 text-lg leading-relaxed text-ink-600">
            Pebble is an early-stage company building software for private
            physiotherapy clinics. We focus on one problem: the days between
            appointments. That is where recovery happens, and nobody is
            watching.
          </p>
        </Reveal>
      </Container>
    </section>
  )
}
