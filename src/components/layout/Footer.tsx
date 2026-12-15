import { PebbleMark } from '@/components/brand/PebbleMark'
import { Container } from '@/components/ui/Container'
import { contact, links, nav } from '@/config/site.js'

const credit = 'underline underline-offset-2 hover:text-sparrow-ink'

export function Footer() {
  return (
    <footer className="border-t border-sparrow-line bg-sparrow-paper text-sm text-sparrow-slate">
      <Container className="py-8 md:py-10">
        <div className="flex flex-col gap-4 border-sparrow-line md:flex-row md:items-center md:justify-between md:border-b md:pb-8">
          <p className="flex items-center gap-3">
            <PebbleMark className="h-5 w-auto shrink-0 text-sparrow-mark" />
            Software for private physiotherapy clinics.
          </p>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 md:flex">
            {(nav as { label: string; href: string }[]).map((n) => (
              <a key={n.href} href={n.href} className="flex min-h-11 items-center transition-colors hover:text-sparrow-ink">
                {n.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="flex flex-col sm:flex-row-reverse sm:items-center sm:justify-between md:pt-4">
          <a href={links.contact} className="flex min-h-11 items-center transition-colors hover:text-sparrow-ink">
            {contact.email}
          </a>
          <p className="max-sm:mt-2">&copy; {new Date().getFullYear()} Pebble. Interfaces shown are previews with sample data.</p>
        </div>
        <p className="mt-3 max-w-[80ch] text-xs leading-relaxed">
          Anatomy model adapted from{' '}
          <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html" className={credit}>BodyParts3D</a>, &copy; The Database Center for Life Science,{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" className={credit}>CC BY 4.0</a>, by way of{' '}
          <a href="https://github.com/Nirmitee-tech/human-autonomy" className={credit}>Human Autonomy</a>. Simplified and recoloured.
        </p>
      </Container>
    </footer>
  )
}
