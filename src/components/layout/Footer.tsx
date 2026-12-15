import { PebbleMark } from '@/components/brand/PebbleMark'
import { Container } from '@/components/ui/Container'
import { contact, links, nav } from '@/config/site.js'

export function Footer() {
  return (
    <footer className="bg-sparrow-paper text-sm text-sparrow-slate">
      <Container className="py-10">
        <div className="flex flex-col gap-6 border-b border-sparrow-line pb-8 md:flex-row md:items-center md:justify-between">
          <p className="flex items-center gap-3">
            <PebbleMark className="h-5 w-auto shrink-0 text-sparrow-mark" />
            Software for private physiotherapy clinics.
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
            {nav.map((n: { label: string; href: string }) => (
              <a key={n.href} href={n.href} className="py-2.5 transition-colors hover:text-sparrow-ink">
                {n.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-1 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Pebble. Interfaces shown are previews with sample data.</p>
          <a href={links.contact} className="py-2 transition-colors hover:text-sparrow-ink">
            {contact.email}
          </a>
        </div>
        <p className="mt-4 max-w-[80ch] text-xs leading-relaxed">
          Anatomy model adapted from{' '}
          <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html" className="underline underline-offset-2 hover:text-sparrow-ink">BodyParts3D</a>, &copy; The Database Center for Life Science,{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" className="underline underline-offset-2 hover:text-sparrow-ink">CC BY 4.0</a>, by way of{' '}
          <a href="https://github.com/Nirmitee-tech/human-autonomy" className="underline underline-offset-2 hover:text-sparrow-ink">Human Autonomy</a>. Simplified and recoloured.
        </p>
      </Container>
    </footer>
  )
}
