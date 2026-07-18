// ============================================================
//  NAVBAR — navigation fixe, épurée et moderne (glassmorphism léger).
//  Reprend la structure du site : Accueil · Qui sommes-nous ? ·
//  Projets (menu déroulant) · Contact, + sélecteur de langue.
// ============================================================

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from '../i18n/LanguageContext'
import LanguageSelector from './ui/LanguageSelector'
import Logo from './ui/Logo'

export default function Navbar() {
  const t = useTranslation()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [projectsOpen, setProjectsOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'glass-light py-3 shadow-[0_8px_30px_rgba(28,26,23,0.06)]'
          : 'bg-ivory/80 py-5 backdrop-blur-sm'
      }`}
    >
      <nav className="container-luxe flex items-center justify-between">
        {/* Logo */}
        <a href="#home" aria-label="P. Coupy SA Architecture">
          <Logo size="sm" />
        </a>

        {/* Liens desktop */}
        <ul className="hidden items-center gap-9 md:flex">
          <NavLink href="#home">{t.nav.home}</NavLink>
          <NavLink href="#about">{t.nav.about}</NavLink>

          {/* Projets — menu déroulant */}
          <li
            className="relative"
            onMouseEnter={() => setProjectsOpen(true)}
            onMouseLeave={() => setProjectsOpen(false)}
          >
            <a
              href="#projects"
              className="group flex items-center gap-1 text-sm font-medium text-graphite/80 transition-colors hover:text-ink"
            >
              {t.nav.projects}
              <span className={`text-xs transition-transform ${projectsOpen ? 'rotate-180' : ''}`}>
                ▾
              </span>
            </a>
            <AnimatePresence>
              {projectsOpen && (
                <motion.ul
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.2 }}
                  className="absolute left-1/2 top-full w-56 -translate-x-1/2 pt-4"
                >
                  <div className="overflow-hidden rounded-xl border border-stone/60 bg-ivory p-2 shadow-xl">
                    {t.projects.categories.map((c) => (
                      <li key={c.key}>
                        <a
                          href="#projects"
                          className="block rounded-lg px-4 py-2.5 text-sm text-graphite/80 transition-colors hover:bg-sand hover:text-ink"
                        >
                          {c.title}
                        </a>
                      </li>
                    ))}
                  </div>
                </motion.ul>
              )}
            </AnimatePresence>
          </li>

          <NavLink href="#contact">{t.nav.contact}</NavLink>
        </ul>

        {/* Actions */}
        <div className="flex items-center gap-4">
          <LanguageSelector />
          <button
            className="flex h-9 w-9 items-center justify-center md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={mobileOpen}
          >
            <div className="space-y-1.5">
              <span className={`block h-px w-6 bg-ink transition-transform duration-300 ${mobileOpen ? 'translate-y-[7px] rotate-45' : ''}`} />
              <span className={`block h-px w-6 bg-ink transition-opacity duration-300 ${mobileOpen ? 'opacity-0' : ''}`} />
              <span className={`block h-px w-6 bg-ink transition-transform duration-300 ${mobileOpen ? '-translate-y-[7px] -rotate-45' : ''}`} />
            </div>
          </button>
        </div>
      </nav>

      {/* Menu mobile */}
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
              {[
                { href: '#home', label: t.nav.home },
                { href: '#about', label: t.nav.about },
                { href: '#projects', label: t.nav.projects },
                { href: '#contact', label: t.nav.contact },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="text-lg font-medium text-ink"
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

// Lien de navigation avec soulignement animé
function NavLink({ href, children }) {
  return (
    <li>
      <a
        href={href}
        className="group relative text-sm font-medium text-graphite/80 transition-colors hover:text-ink"
      >
        {children}
        <span className="absolute -bottom-1 left-0 h-px w-0 bg-bronze transition-all duration-300 group-hover:w-full" />
      </a>
    </li>
  )
}
