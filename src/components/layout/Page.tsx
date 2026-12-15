import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Footer } from './Footer'
import { NavBar } from './NavBar'

/* The chat helper carries the AI SDK, so it loads after the page is ready rather than with it. */
const PebbleHelper = lazy(() => import('@/components/helper/PebbleHelper'))

export function Page({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 1800)
    return () => clearTimeout(t)
  }, [])
  return (
    <>
      <a href="#main" className="fixed top-2 left-2 z-[70] -translate-y-20 rounded-full bg-sparrow-ink px-5 py-3 text-white focus:translate-y-0">
        Skip to content
      </a>
      <NavBar />
      <main id="main">{children}</main>
      <Footer />
      {ready && (
        <Suspense>
          <PebbleHelper />
        </Suspense>
      )}
    </>
  )
}
