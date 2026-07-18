// ============================================================
//  APP — composition de la page.
//  Structure fidèle au cabinet P. COUPY SA Architecture :
//  Accueil · Qui sommes-nous ? · Projets · Contact.
// ============================================================

import { LanguageProvider } from './i18n/LanguageContext'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import About from './components/About'
import Projects from './components/Projects'
import Contact from './components/Contact'
import Footer from './components/Footer'

export default function App() {
  return (
    <LanguageProvider>
      <Navbar />
      <main>
        <Hero />
        <About />
        <Projects />
        <Contact />
      </main>
      <Footer />
    </LanguageProvider>
  )
}
