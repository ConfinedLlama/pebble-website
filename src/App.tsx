import { useEffect } from 'react'
import { warmUp } from '@/components/anatomy/body-file'
import { ForClinics } from '@/components/home/ForClinics'
import { Hero } from '@/components/home/Hero'
import { HowItWorks } from '@/components/home/HowItWorks'
import { MovementLab } from '@/components/home/MovementLab'
import { Muscles } from '@/components/home/Muscles'
import { PebbleReveal } from '@/components/home/PebbleReveal'
import { Technology } from '@/components/home/Technology'
import { WeekGap } from '@/components/home/WeekGap'
import { Closing } from '@/components/layout/Closing'
import { Page } from '@/components/layout/Page'

export default function App() {
  useEffect(() => {
    const t = setTimeout(warmUp, 1200)
    return () => clearTimeout(t)
  }, [])

  return (
    <Page>
      <Hero />
      <PebbleReveal />
      <WeekGap />
      <Muscles />
      <HowItWorks />
      <MovementLab />
      <ForClinics />
      <Technology />
      <Closing title="Close the gap between appointments." body="Tell us about your clinic and we will show you around." action="Book a demo" />
    </Page>
  )
}
