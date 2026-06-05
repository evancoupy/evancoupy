// ============================================================
//  PORTFOLIO — grille de projets asymétrique (style bento / 21st.dev).
//  Survol : zoom doux + révélation des détails. Clic : ouverture d'un
//  panneau détaillé animé (shared layout Framer Motion).
//
//  Les visuels sont des dégradés "alpins" générés en CSS → 100% autonome,
//  aucun asset externe requis. Remplacez `gradient` par une <img> réelle
//  pour brancher vos photographies de projets.
// ============================================================

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from '../i18n/LanguageContext'
import Reveal from './ui/Reveal'

// Dégradés évoquant des ambiances alpines (aube, brume, pierre, forêt)
const GRADIENTS = [
  'linear-gradient(135deg, #e9e1d4 0%, #c9b79a 55%, #8a6a45 100%)',
  'linear-gradient(135deg, #eef2f3 0%, #cdd6d8 50%, #9aa7ab 100%)',
  'linear-gradient(135deg, #efe7d8 0%, #b89b7a 60%, #6f573c 100%)',
  'linear-gradient(135deg, #e7ece9 0%, #b9c4bb 50%, #7e8c80 100%)',
]

// Disposition asymétrique : on met en avant le 1er et le 4e projet.
const SPANS = [
  'lg:col-span-7 lg:row-span-2',
  'lg:col-span-5',
  'lg:col-span-5',
  'lg:col-span-7',
]

export default function Portfolio() {
  const t = useTranslation()
  const [active, setActive] = useState(null) // index du projet ouvert

  return (
    <section id="projects" className="relative bg-sand/40 py-28 lg:py-40">
      <div className="container-luxe">
        {/* ---------- En-tête ---------- */}
        <div className="mb-16 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <Reveal>
              <p className="eyebrow mb-4">{t.portfolio.eyebrow}</p>
              <h2 className="font-serif text-4xl text-ink sm:text-5xl">
                {t.portfolio.title}
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <p className="max-w-sm text-graphite/70">{t.portfolio.subtitle}</p>
          </Reveal>
        </div>

        {/* ---------- Grille asymétrique ---------- */}
        <div className="grid auto-rows-[minmax(220px,auto)] grid-cols-1 gap-5 lg:grid-cols-12">
          {t.portfolio.items.map((project, i) => (
            <Reveal key={project.title} delay={i * 0.08} className={SPANS[i]}>
              <motion.button
                layoutId={`card-${i}`}
                onClick={() => setActive(i)}
                className="group relative h-full w-full overflow-hidden rounded-2xl text-left"
                whileHover={{ y: -4 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              >
                {/* Visuel (dégradé alpin) */}
                <motion.div
                  layoutId={`media-${i}`}
                  className="absolute inset-0 transition-transform duration-700 group-hover:scale-105"
                  style={{ background: GRADIENTS[i] }}
                />
                {/* Voile sombre en bas pour la lisibilité du texte */}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/45 via-ink/5 to-transparent" />

                {/* Infos projet */}
                <div className="absolute inset-x-0 bottom-0 p-7">
                  <span className="text-[11px] uppercase tracking-luxe text-ivory/80">
                    {project.category} · {project.year}
                  </span>
                  <h3 className="mt-2 font-serif text-2xl text-ivory">
                    {project.title}
                  </h3>
                  <p className="mt-1 text-sm text-ivory/75">{project.location}</p>

                  {/* CTA révélé au survol */}
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-ivory opacity-0 transition-all duration-500 group-hover:opacity-100">
                    {t.portfolio.viewProject}
                    <span aria-hidden>→</span>
                  </span>
                </div>
              </motion.button>
            </Reveal>
          ))}
        </div>
      </div>

      {/* ---------- Panneau détaillé (modal) ---------- */}
      <AnimatePresence>
        {active !== null && (
          <ProjectModal
            project={t.portfolio.items[active]}
            index={active}
            onClose={() => setActive(null)}
          />
        )}
      </AnimatePresence>
    </section>
  )
}

// Modal animé partageant le layout de la carte cliquée (transition fluide)
function ProjectModal({ project, index, onClose }) {
  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Fond cliquable pour fermer */}
      <div
        className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <motion.div
        layoutId={`card-${index}`}
        className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl bg-ivory shadow-2xl md:grid-cols-2"
      >
        {/* Visuel */}
        <motion.div
          layoutId={`media-${index}`}
          className="h-56 w-full md:h-full"
          style={{ background: GRADIENTS[index] }}
        />

        {/* Contenu */}
        <div className="relative p-8 sm:p-10">
          <button
            onClick={onClose}
            className="absolute right-6 top-6 text-graphite/60 transition-colors hover:text-ink"
            aria-label="Fermer"
          >
            ✕
          </button>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <span className="eyebrow">{project.category}</span>
            <h3 className="mt-3 font-serif text-3xl text-ink">{project.title}</h3>
            <p className="mt-1 text-sm text-bronze">
              {project.location} · {project.year}
            </p>
            <div className="my-6 h-px w-16 bg-bronze/40" />
            <p className="leading-relaxed text-graphite/80">{project.description}</p>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  )
}
