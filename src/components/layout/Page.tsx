import type { ReactNode } from 'react'
import { Footer } from './Footer'
import { NavBar } from './NavBar'

export function Page({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#main" className="fixed top-2 left-2 z-[70] -translate-y-20 rounded-full bg-sparrow-ink px-5 py-3 text-white focus:translate-y-0">
        Skip to content
      </a>
      <NavBar />
      <main id="main">{children}</main>
      <Footer />
    </>
  )
}
