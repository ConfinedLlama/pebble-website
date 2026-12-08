import PebbleHelper from './components/helper/PebbleHelper'
import NavBar from './components/sections/NavBar.jsx'
import Hero from './components/sections/Hero.jsx'
import PebbleReveal from './components/sections/PebbleReveal'
import Gap from './components/sections/Gap.jsx'
import HowItWorks from './components/sections/HowItWorks.jsx'
import ForPatients from './components/sections/ForPatients.jsx'
import ForClinics from './components/sections/ForClinics.jsx'
import Technology from './components/sections/Technology.jsx'
import CTASection from './components/sections/CTASection.jsx'
import Footer from './components/sections/Footer.jsx'

export default function App() {
  return (
    <div className="min-h-screen bg-sparrow-paper">
      <NavBar />
      <main>
        <Hero />
        <PebbleReveal />
        <Gap />
        <HowItWorks />
        <ForPatients />
        <ForClinics />
        <Technology />
        <CTASection />
      </main>
      <Footer />
      <PebbleHelper />
    </div>
  )
}
