import { useLayoutEffect, type ReactNode } from 'react'
import { Footer } from './Footer'
import { NavBar } from './NavBar'

/**
 * The page is drawn in the browser, so a link such as /#technology arrives before its section exists.
 * Go there once it does, and again after the font has settled the layout. Back and reload keep their place.
 */
function useArrival() {
  useLayoutEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1))
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const target = id && entry?.type !== 'back_forward' && entry?.type !== 'reload' ? document.getElementById(id) : null
    if (!target) return
    const go = () => target.scrollIntoView({ behavior: 'instant', block: 'start' })
    go()
    const at = scrollY
    void document.fonts?.ready.then(() => Math.abs(scrollY - at) < 2 && go())
  }, [])
}

export function Page({ children }: { children: ReactNode }) {
  useArrival()
  return (
    <>
      <a href="#main" className="fixed top-2 left-2 z-[70] -translate-y-20 rounded-full bg-sparrow-ink px-5 py-3 text-white focus:translate-y-0">
        Skip to content
      </a>
      <NavBar />
      <main id="main" className="bg-white">{children}</main>
      <Footer />
    </>
  )
}
