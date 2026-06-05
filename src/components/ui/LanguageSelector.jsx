// ============================================================
//  LANGUAGE SELECTOR — sélecteur de langue discret et élégant.
//  Bascule FR / EN avec un curseur animé (pill) façon segmented control.
// ============================================================

import { motion } from 'framer-motion'
import { useLanguage } from '../../i18n/LanguageContext'

const LANGS = ['fr', 'en']

export default function LanguageSelector() {
  const { language, setLanguage } = useLanguage()

  return (
    <div
      className="relative flex items-center rounded-full border border-bronze/30 bg-ivory/40 p-1 text-xs font-medium uppercase tracking-luxe"
      role="group"
      aria-label="Sélecteur de langue / Language selector"
    >
      {LANGS.map((lang) => {
        const active = language === lang
        return (
          <button
            key={lang}
            onClick={() => setLanguage(lang)}
            className={`relative z-10 rounded-full px-3 py-1 transition-colors duration-300 ${
              active ? 'text-ivory' : 'text-graphite/70 hover:text-ink'
            }`}
            aria-pressed={active}
          >
            {/* Curseur animé partagé entre les deux boutons */}
            {active && (
              <motion.span
                layoutId="lang-pill"
                className="absolute inset-0 -z-10 rounded-full bg-ink"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            {lang}
          </button>
        )
      })}
    </div>
  )
}
