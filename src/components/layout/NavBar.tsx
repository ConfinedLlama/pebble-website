import { useEffect, useState } from 'react'
import { PebbleMark } from '@/components/brand/PebbleMark'
import { links, nav } from '@/config/site.js'
import { cn } from '@/lib/utils'

/** A slim bar that stays out of the way. On phones it opens into a full-screen list. */
export function NavBar() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const wide = matchMedia('(min-width: 768px)')
    const onWide = () => setOpen(false)
    document.body.style.overflow = 'hidden'
    addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    return () => {
      document.body.style.overflow = ''
      removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onWide)
    }
  }, [open])

  return (
    <header className={cn('sticky top-0 z-50 h-13 transition-colors duration-300', open ? 'bg-white' : 'bg-white/88 backdrop-blur-xl backdrop-saturate-150')}>
      <div className="mx-auto flex h-full max-w-[1120px] items-center justify-between px-5 sm:px-8">
        <a href="/" aria-label="Pebble home" className="-ml-1 flex min-h-11 items-center gap-2 px-1 text-sparrow-mark">
          <PebbleMark className="h-5 w-auto" />
          <span className="text-[19px] font-semibold tracking-[-0.03em]">Pebble</span>
        </a>
        <nav aria-label="Main" className="flex items-center gap-7 max-md:hidden">
          {nav.map((n: { label: string; href: string }) => (
            <a key={n.href} href={n.href} className="py-3 text-[13px] text-sparrow-ink/75 transition-colors hover:text-sparrow-ink">
              {n.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <a href={links.demo} className="inline-flex min-h-8 items-center rounded-full bg-sparrow-pine px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-sparrow-pine-deep">
            Book a demo
          </a>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
            className="relative -mr-3 h-11 w-11 text-sparrow-ink md:hidden"
          >
            <span className={cn('absolute left-3 h-[1.5px] w-5 bg-current transition-transform duration-300', open ? 'top-[21px] rotate-45' : 'top-[17px]')} />
            <span className={cn('absolute left-3 h-[1.5px] w-5 bg-current transition-transform duration-300', open ? 'top-[21px] -rotate-45' : 'top-[25px]')} />
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu" aria-label="Main" className="fixed inset-x-0 top-13 h-[calc(100dvh-3.25rem)] overflow-y-auto bg-white px-5 pt-6 md:hidden">
          {nav.map((n: { label: string; href: string }, i: number) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="word block py-2.5 text-[2rem] font-semibold tracking-[-0.035em] text-sparrow-ink">
              <span style={{ animationDelay: `${i * 45}ms` }}>{n.label}</span>
            </a>
          ))}
        </nav>
      )}
    </header>
  )
}
