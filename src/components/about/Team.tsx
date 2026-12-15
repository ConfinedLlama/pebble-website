import { PEBBLE_SILHOUETTE, PEBBLE_VIEWBOX } from '@/components/brand/pebble-paths'
import { Container } from '@/components/ui/Container'
import { Reveal } from '@/components/ui/Reveal'
import { founders } from '@/config/site.js'
import { cn } from '@/lib/utils'

/** Without photos, large empty portraits only look unfinished on a phone, so people become a simple list there. */
const tones = ['var(--sparrow-mint)', 'var(--sparrow-sky)', 'var(--sparrow-seafoam)', 'var(--sparrow-tide)']
type Person = { name: string; role: string; bio: string; photo: string | null; linkedin: string }

/** Portraits cut to the pebble's outline. Until there is a photo, a person shows as their initials. */
export function Team() {
  return (
    <section className="bg-white py-14 sm:py-36">
      <Container>
        <Reveal>
          <h2 className="t-title text-sparrow-ink">Who is building it.</h2>
        </Reveal>
        {!(founders as Person[]).some((p) => p.photo) && (
          <ul className="mt-5 divide-y divide-sparrow-line sm:hidden">
            {(founders as Person[]).map((p) => (
              <li key={p.name} className="flex min-h-15 items-center justify-between">
                <span className="text-lg font-semibold tracking-[-0.02em] text-sparrow-ink">{p.name}</span>
                <span className="text-[15px] text-sparrow-slate">{p.role}</span>
              </li>
            ))}
          </ul>
        )}
        <ul className={cn('mt-12 grid grid-cols-2 gap-x-4 gap-y-12 sm:mt-16 lg:grid-cols-4', !(founders as Person[]).some((p) => p.photo) && 'max-sm:hidden')}>
          {(founders as Person[]).map((p, i) => (
            <li key={p.name}>
              <Reveal delay={i * 80}>
                <svg
                  viewBox={`0 0 ${PEBBLE_VIEWBOX.width} ${PEBBLE_VIEWBOX.height}`}
                  role={p.photo ? 'img' : undefined}
                  aria-label={p.photo ? p.name : undefined}
                  aria-hidden={p.photo ? undefined : true}
                  className="h-auto w-full max-w-[220px] overflow-visible transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-[-5deg] hover:scale-[1.04]"
                >
                  <clipPath id={`person-${i}`}>
                    <path d={PEBBLE_SILHOUETTE} />
                  </clipPath>
                  <path d={PEBBLE_SILHOUETTE} fill={tones[i % tones.length]} />
                  {p.photo ? (
                    <image href={p.photo} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" clipPath={`url(#person-${i})`} />
                  ) : (
                    <text x="52%" y="53%" textAnchor="middle" dominantBaseline="middle" fontSize="190" fontWeight="600" letterSpacing="-8" fill="var(--sparrow-ink)">
                      {p.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                    </text>
                  )}
                </svg>
                <h3 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-sparrow-ink">
                  {p.linkedin ? (
                    <a href={p.linkedin} target="_blank" rel="noreferrer" className="hover:text-sparrow-pine">
                      {p.name}
                    </a>
                  ) : (
                    p.name
                  )}
                </h3>
                <p className="mt-0.5 text-[15px] text-sparrow-slate">{p.role}</p>
                {p.bio && <p className="mt-3 text-[15px] leading-relaxed text-sparrow-slate">{p.bio}</p>}
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
