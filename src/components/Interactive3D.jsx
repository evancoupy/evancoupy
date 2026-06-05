// ============================================================
//  INTERACTIVE 3D — zone dédiée à la manipulation du modèle.
//  Contrôles orbitaux activés (clic-glisser / molette) + bascule de la
//  rotation automatique. Le visiteur explore librement les volumes.
// ============================================================

import { useState } from 'react'
import { useTranslation } from '../i18n/LanguageContext'
import Reveal from './ui/Reveal'
import Scene from './three/Scene'

export default function Interactive3D() {
  const t = useTranslation()
  const [autoRotate, setAutoRotate] = useState(true)

  return (
    <section id="experience" className="relative overflow-hidden py-28 lg:py-40">
      {/* Halo chaleureux */}
      <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-timber/10 blur-3xl" />

      <div className="container-luxe">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <Reveal>
            <p className="eyebrow mb-4">{t.experience.eyebrow}</p>
            <h2 className="font-serif text-4xl text-ink sm:text-5xl">
              {t.experience.title}
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-graphite/75">
              {t.experience.subtitle}
            </p>
          </Reveal>
        </div>

        {/* ---------- Cadre de la scène interactive ---------- */}
        <Reveal delay={0.1}>
          <div className="relative overflow-hidden rounded-3xl border border-stone/60 bg-gradient-to-b from-ivory to-sand/60 shadow-[0_30px_80px_-30px_rgba(28,26,23,0.25)]">
            {/* Scène manipulable */}
            <Scene
              autoRotate={autoRotate}
              enableControls
              className="h-[55vh] w-full cursor-grab active:cursor-grabbing lg:h-[68vh]"
            />

            {/* Indice d'interaction */}
            <span className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 text-[11px] uppercase tracking-luxe text-graphite/50">
              {t.experience.hint}
            </span>

            {/* Bascule rotation auto */}
            <button
              onClick={() => setAutoRotate((v) => !v)}
              className="absolute right-5 top-5 flex items-center gap-2 rounded-full border border-bronze/30 bg-ivory/70 px-4 py-2 text-xs font-medium text-graphite backdrop-blur-md transition-colors hover:text-ink"
              aria-pressed={autoRotate}
            >
              <span
                className={`h-2 w-2 rounded-full transition-colors ${
                  autoRotate ? 'bg-bronze' : 'bg-stone'
                }`}
              />
              {t.experience.toggleAuto}
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
