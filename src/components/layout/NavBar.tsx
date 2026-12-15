import { useEffect, useState } from 'react'
import { PebbleMark } from '@/components/brand/PebbleMark'
import { links, nav } from '@/config/site.js'
import { cn } from '@/lib/utils'

type Item = { label: string; href: string }

/** Just under the bar, so a section that has landed there sets its tone. */
const EDGE = 54

/** Follows the page: is the bar over a dark scene, and has the first screen's own button scrolled away? */
function useBackdrop() {
  const [state, setState] = useState({ dark: false, past: false })
  useEffect(() => {
    let frame = 0
    const look = () => {
      frame = 0
      const dark = [...document.querySelectorAll('[data-nav="dark"]')].some((el) => {
        const r = el.getBoundingClientRect()
        return r.top <= EDGE && r.bottom > EDGE
      })
      const past = scrollY > 320
      setState((s) => (s.dark === dark && s.past === past ? s : { dark, past }))
    }
    const wake = () => (frame ||= requestAnimationFrame(look))
    look()
    addEventListener('scroll', wake, { passive: true })
    addEventListener('resize', wake)
    addEventListener('backdrop', wake) // sent by a scene that turns dark without scrolling further
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', wake)
      removeEventListener('resize', wake)
      removeEventListener('backdrop', wake)
    }
  }, [])
  return state
}

/** A slim bar that takes on the tone of whatever is behind it. On phones it opens into a full-screen list. */
export function NavBar() {
  const [open, setOpen] = useState(false)
  const { dark: over, past } = useBackdrop()
  const dark = over && !open

  // Safari fills the strips around the page, behind the clock and the address bar, with the page's own colour.
  useEffect(() => {
    const colour = dark ? '#0e2a24' : '#ffffff'
    document.documentElement.style.backgroundColor = document.body.style.backgroundColor = colour
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour)
  }, [dark])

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
    <header
      className={cn(
        'sticky top-0 z-50 h-13 transition-colors duration-300',
        open ? 'bg-white' : dark ? 'bg-sparrow-ink text-white' : 'bg-white md:bg-white/90 md:backdrop-blur-xl md:backdrop-saturate-150',
      )}
    >
      <div className="mx-auto flex h-full max-w-[1120px] items-center justify-between px-5 sm:px-8 short:pr-[max(2rem,env(safe-area-inset-right))] short:pl-[max(2rem,env(safe-area-inset-left))]">
        <a href="/" aria-label="Pebble home" className={cn('-ml-1 flex min-h-11 items-center gap-2 px-1 transition-colors duration-300', dark ? 'text-white' : 'text-sparrow-mark')}>
          <PebbleMark className="h-5 w-auto" />
          <span className="text-[19px] font-semibold tracking-[-0.03em]">Pebble</span>
        </a>
        <nav aria-label="Main" className="flex items-center gap-7 max-md:hidden">
          {(nav as Item[]).map((n) => (
            <a key={n.href} href={n.href} className={cn('py-3 text-[13px] transition-colors', dark ? 'text-white/75 hover:text-white' : 'text-sparrow-ink/75 hover:text-sparrow-ink')}>
              {n.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a
            href={links.demo}
            className={cn(
              'relative inline-flex min-h-8 items-center rounded-full px-3.5 text-[13px] font-medium transition-[color,background-color,opacity,visibility] duration-300 after:absolute after:inset-x-0 after:-inset-y-1.5',
              dark ? 'bg-white text-sparrow-ink hover:bg-sparrow-mint' : 'bg-sparrow-pine text-white hover:bg-sparrow-pine-deep',
              !past && !open && 'max-md:invisible max-md:opacity-0',
            )}
          >
            Book a demo
          </a>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
            className={cn('relative -mr-3 h-11 w-11 transition-colors duration-300 md:hidden', dark ? 'text-white' : 'text-sparrow-ink')}
          >
            <span className={cn('absolute left-3 h-[1.5px] w-5 bg-current transition-transform duration-300', open ? 'top-[21px] rotate-45' : 'top-[17px]')} />
            <span className={cn('absolute left-3 h-[1.5px] w-5 bg-current transition-transform duration-300', open ? 'top-[21px] -rotate-45' : 'top-[25px]')} />
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu" aria-label="Main" className="fixed inset-x-0 top-13 h-[calc(100dvh-3.25rem)] overflow-y-auto bg-white px-5 pt-3 pb-8 md:hidden short:grid short:grid-cols-2 short:content-start short:gap-x-8">
          {(nav as Item[]).map((n, i) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="flex min-h-16 items-center border-b border-sparrow-ink/[0.08] text-[1.75rem] leading-tight font-semibold tracking-[-0.03em] text-sparrow-ink short:min-h-12 short:text-2xl">
              <span className="word">
                <span style={{ animationDelay: `${i * 40}ms`, animationDuration: '0.7s' }}>{n.label}</span>
              </span>
            </a>
          ))}
        </nav>
      )}
    </header>
  )
}
