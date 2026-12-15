import { links } from '@/config/site.js'
import { Roadmap } from '@/components/about/Roadmap'
import { Team } from '@/components/about/Team'
import { Closing } from '@/components/layout/Closing'
import { Page } from '@/components/layout/Page'
import { Container } from '@/components/ui/Container'
import { Headline } from '@/components/ui/Headline'
import { Reveal } from '@/components/ui/Reveal'
import { ScrollText } from '@/components/ui/ScrollText'

export default function AboutPage() {
  return (
    <Page>
      <section className="pt-10 sm:pt-[clamp(4rem,12vh,9rem)]">
        <Container>
          <Headline text="Closing the gap between the clinic and the living room." className="max-w-[15ch]" />
          <Reveal delay={120}>
            <p className="t-lead mt-5 max-w-[44ch] sm:mt-8 text-sparrow-slate">
              Pebble is an early-stage company building software for private physiotherapy clinics.
            </p>
          </Reveal>
        </Container>
      </section>
      <section className="py-16 sm:py-52">
        <Container>
          <ScrollText
            className="max-w-[24ch]"
            text="A physiotherapist sees a patient for an hour. The rest of the recovery happens alone, and nobody measures it until the next appointment."
          />
        </Container>
      </section>
      <section className="pb-14 sm:pb-36">
        <Container className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col justify-between gap-5 rounded-[2rem] bg-sparrow-ink p-6 text-white sm:gap-16 sm:p-11">
            <h2 className="text-[17px] font-medium text-sparrow-mint">Our vision</h2>
            <p className="t-tile text-white">Home rehab where every prescribed exercise leaves a record that a physiotherapist can act on.</p>
          </div>
          <div className="sparrow-mint-bg flex flex-col justify-between gap-5 overflow-hidden rounded-[2rem] p-6 sm:gap-16 sm:p-11">
            <h2 className="text-[17px] font-medium text-sparrow-pine-deep">Our mission</h2>
            <p className="t-tile text-sparrow-ink">
              Give patients objective feedback on their movement at home, and give clinicians the data it produces. Neither needs extra hardware.
            </p>
          </div>
        </Container>
      </section>
      <Roadmap />
      <Team />
      <Closing title="Help us shape it." body="If you run a practice and have views on what this should do, we want to hear them." action="Email us" href={links.feedback} />
    </Page>
  )
}
