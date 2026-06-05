// ============================================================
//  NAVBAR — barre de navigation fixe, glassmorphism léger (thème clair).
//  Devient translucide/floutée au défilement. Inclut le logo, les ancres
//  de navigation, le sélecteur de langue et un menu mobile animé.
// ============================================================

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from '../i18n/LanguageContext'
import LanguageSelector from './ui/LanguageSelector'

export default function Navbar() {
  const t = useTranslation()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Active le fond glass dès que l'on quitte le haut de page
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Liens de navigation (ancres vers les sections)
  const links = [
    { href: '#philosophy', label: t.nav.philosophy },
    { href: '#projects', label: t.nav.projects },
    { href: '#experience', label: t.nav.experience },
    { href: '#contact', label: t.nav.contact },
  ]

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled ? 'glass-light py-3 shadow-[0_8px_30px_rgba(28,26,23,0.06)]' : 'py-5'
      }`}
    >
      <nav className="container-luxe flex items-center justify-between">
        {/* ---- Logo ---- */}
        <a href="#home" className="flex items-center gap-2 group">
          <span className="font-serif text-2xl tracking-wide text-ink">ALPINA</span>
          <span className="hidden h-4 w-px bg-bronze/40 sm:block" />
          <span className="hidden text-[10px] uppercase tracking-luxe text-bronze sm:block">
            Architectes
          </span>
        </a>

        {/* ---- Liens desktop ---- */}
        <ul className="hidden items-center gap-9 md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="group relative text-sm font-medium text-graphite/80 transition-colors hover:text-ink"
              >
                {link.label}
                {/* Soulignement animé au survol */}
                <span className="absolute -bottom-1 left-0 h-px w-0 bg-bronze transition-all duration-300 group-hover:w-full" />
              </a>
            </li>
          ))}
        </ul>

        {/* ---- Actions à droite ---- */}
        <div className="flex items-center gap-4">
          <LanguageSelector />

          {/* Bouton menu mobile (hamburger) */}
          <button
            className="flex h-9 w-9 items-center justify-center md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={mobileOpen}
          >
            <div className="space-y-1.5">
              <span
                className={`block h-px w-6 bg-ink transition-transform duration-300 ${
                  mobileOpen ? 'translate-y-[7px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-px w-6 bg-ink transition-opacity duration-300 ${
                  mobileOpen ? 'opacity-0' : ''
                }`}
              />
              <span
                className={`block h-px w-6 bg-ink transition-transform duration-300 ${
                  mobileOpen ? '-translate-y-[7px] -rotate-45' : ''
                }`}
              />
            </div>
          </button>
        </div>
      </nav>

      {/* ---- Menu mobile déroulant ---- */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="glass-light overflow-hidden md:hidden"
          >
            <ul className="container-luxe flex flex-col gap-5 py-6">
              {links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="font-serif text-xl text-ink"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
