// ============================================================
//  FOOTER — pied de page élégant et minimaliste.
//  Logo, signature, navigation secondaire et liens légaux.
// ============================================================

import { useTranslation } from '../i18n/LanguageContext'

export default function Footer() {
  const t = useTranslation()
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-stone/60 bg-ivory py-14">
      <div className="container-luxe">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row md:items-end">
          {/* Logo + signature */}
          <div className="text-center md:text-left">
            <span className="font-serif text-3xl tracking-wide text-ink">ALPINA</span>
            <p className="mt-2 text-sm text-graphite/60">{t.footer.tagline}</p>
          </div>

          {/* Navigation secondaire */}
          <nav className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-graphite/70">
            <a href="#philosophy" className="transition-colors hover:text-ink">
              {t.nav.philosophy}
            </a>
            <a href="#projects" className="transition-colors hover:text-ink">
              {t.nav.projects}
            </a>
            <a href="#experience" className="transition-colors hover:text-ink">
              {t.nav.experience}
            </a>
            <a href="#contact" className="transition-colors hover:text-ink">
              {t.nav.contact}
            </a>
          </nav>
        </div>

        {/* Trait + bas de page */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-stone/50 pt-6 text-xs text-graphite/50 md:flex-row">
          <p>
            © {year} ALPINA Architectes. {t.footer.rights}
          </p>
          <div className="flex items-center gap-6">
            <a href="#" className="transition-colors hover:text-ink">
              {t.footer.legal}
            </a>
            <a href="#" className="transition-colors hover:text-ink">
              {t.footer.privacy}
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
