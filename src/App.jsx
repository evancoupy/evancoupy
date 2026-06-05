// ============================================================
//  APP — composition de la page vitrine.
//  Assemble toutes les sections dans l'ordre éditorial, enveloppées par
//  le fournisseur de langue (i18n FR/EN).
// ============================================================

import { LanguageProvider } from './i18n/LanguageContext'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Philosophy from './components/Philosophy'
import Portfolio from './components/Portfolio'
import Interactive3D from './components/Interactive3D'
import Contact from './components/Contact'
import Footer from './components/Footer'

export default function App() {
  return (
    <LanguageProvider>
      <Navbar />
      <main>
        <Hero />
        <Philosophy />
        <Portfolio />
        <Interactive3D />
        <Contact />
      </main>
      <Footer />
    </LanguageProvider>
  )
}
