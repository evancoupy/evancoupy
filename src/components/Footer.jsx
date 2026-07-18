// ============================================================
//  FOOTER — coordonnées complètes du cabinet (fidèle au site) :
//  Adresse · Téléphone · E-mail · Heures d'ouverture + liens légaux.
// ============================================================

import { useTranslation } from '../i18n/LanguageContext'
import { company } from '../i18n/translations'
import Logo from './ui/Logo'

export default function Footer() {
  const t = useTranslation()
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-stone/60 bg-ivory pt-16">
      <div className="container-luxe">
        {/* Logo */}
        <Logo size="lg" />

        {/* Colonnes de coordonnées */}
        <div className="mt-12 grid gap-10 border-t border-stone/50 pt-12 sm:grid-cols-2 lg:grid-cols-4">
          {/* Adresse */}
          <div>
            <p className="text-[11px] uppercase tracking-luxe text-bronze">{t.footer.address}</p>
            <p className="mt-3 text-ink">{company.name}</p>
            {company.addressLines.map((l) => (
              <p key={l} className="text-graphite/75">{l}</p>
            ))}
          </div>

          {/* Téléphone */}
          <div>
            <p className="text-[11px] uppercase tracking-luxe text-bronze">{t.footer.phone}</p>
            {company.phones.map((p) => (
              <a
                key={p}
                href={`tel:${p.replace(/[^+\d]/g, '')}`}
                className="mt-3 block text-graphite/80 transition-colors hover:text-ink first:mt-3"
              >
                {p}
              </a>
            ))}
            <p className="mt-4 text-[11px] uppercase tracking-luxe text-bronze">{t.footer.email}</p>
            <a
              href={`mailto:${company.email}`}
              className="mt-1 block text-graphite/80 transition-colors hover:text-ink"
            >
              {company.email}
            </a>
          </div>

          {/* Heures d'ouverture */}
          <div>
            <p className="text-[11px] uppercase tracking-luxe text-bronze">{t.footer.hours}</p>
            <div className="mt-3 space-y-1 text-graphite/80">
              <p className="flex justify-between gap-4">
                <span>{t.footer.weekdays}</span>
                <span>{t.footer.weekdaysValue}</span>
              </p>
              <p className="flex justify-between gap-4">
                <span>{t.footer.weekend}</span>
                <span className="text-right">{t.footer.weekendValue}</span>
              </p>
            </div>
          </div>

          {/* Liens légaux */}
          <div>
            <p className="text-[11px] uppercase tracking-luxe text-bronze">Informations</p>
            <div className="mt-3 space-y-2">
              <a href="#" className="block text-graphite/80 transition-colors hover:text-ink">{t.footer.legal}</a>
              <a href="#" className="block text-graphite/80 transition-colors hover:text-ink">{t.footer.privacy}</a>
            </div>
          </div>
        </div>

        {/* Bas de page */}
        <div className="mt-12 border-t border-stone/50 py-6 text-center text-xs text-graphite/50">
          © {year} {company.name}. {t.footer.rights}
        </div>
      </div>
    </footer>
  )
}
