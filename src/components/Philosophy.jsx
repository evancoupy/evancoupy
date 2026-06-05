// ============================================================
//  PHILOSOPHY — section "À propos / Vision".
//  Texte aéré sur deux colonnes + grille de 4 piliers (matériaux, site,
//  lumière, sur-mesure). Apparitions fluides au défilement via <Reveal>.
// ============================================================

import { useTranslation } from '../i18n/LanguageContext'
import Reveal from './ui/Reveal'

export default function Philosophy() {
  const t = useTranslation()

  return (
    <section id="philosophy" className="relative py-28 lg:py-40">
      <div className="container-luxe">
        {/* ---------- En-tête + paragraphes ---------- */}
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <Reveal>
              <p className="eyebrow mb-5">{t.philosophy.eyebrow}</p>
              <h2 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">
                {t.philosophy.title}
              </h2>
            </Reveal>

            {/* Trait décoratif bronze */}
            <Reveal delay={0.1}>
              <div className="mt-8 h-px w-24 bg-bronze/50" />
            </Reveal>
          </div>

          <div className="space-y-6 lg:col-span-7">
            <Reveal delay={0.1}>
              <p className="text-lg leading-relaxed text-graphite/85">
                {t.philosophy.paragraph1}
              </p>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="text-lg leading-relaxed text-graphite/85">
                {t.philosophy.paragraph2}
              </p>
            </Reveal>
          </div>
        </div>

        {/* ---------- Grille des piliers ---------- */}
        <div className="mt-20 grid gap-px overflow-hidden rounded-2xl border border-stone/60 bg-stone/40 sm:grid-cols-2 lg:grid-cols-4">
          {t.philosophy.pillars.map((pillar, i) => (
            <Reveal key={pillar.title} delay={i * 0.08}>
              <div className="group h-full bg-ivory p-8 transition-colors duration-500 hover:bg-sand">
                {/* Numéro éditorial */}
                <span className="font-serif text-3xl text-bronze/70">
                  0{i + 1}
                </span>
                <h3 className="mt-5 font-serif text-xl text-ink">{pillar.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-graphite/70">
                  {pillar.text}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
