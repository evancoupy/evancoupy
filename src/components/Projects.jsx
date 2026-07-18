// ============================================================
//  PROJECTS — catégories de réalisations + galerie.
//  Reprend les 3 catégories du site (Chalets · Bâtiments publics ·
//  Appartements) sous forme de cartes modernes avec zoom au survol,
//  puis une galerie d'images en grille asymétrique.
// ============================================================

import { motion } from 'framer-motion'
import { useTranslation } from '../i18n/LanguageContext'
import { images } from '../data/images'
import Reveal from './ui/Reveal'
import Photo from './ui/Photo'

// Associe chaque catégorie à son image et son dégradé de secours
const CATEGORY_MEDIA = {
  chalets: { src: images.chalets, fallback: 0 },
  public: { src: images.publicBuildings, fallback: 1 },
  apartments: { src: images.apartments, fallback: 2 },
}

export default function Projects() {
  const t = useTranslation()

  return (
    <section id="projects" className="bg-sand/40 py-24 lg:py-32">
      <div className="container-luxe">
        {/* En-tête */}
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <Reveal>
            <p className="eyebrow mb-4">{t.projects.eyebrow}</p>
            <h2 className="font-serif text-4xl text-ink sm:text-5xl">{t.projects.title}</h2>
            <p className="mx-auto mt-5 max-w-xl text-graphite/75">{t.projects.subtitle}</p>
          </Reveal>
        </div>

        {/* Cartes catégories */}
        <div className="grid gap-6 md:grid-cols-3">
          {t.projects.categories.map((cat, i) => {
            const media = CATEGORY_MEDIA[cat.key] ?? { src: null, fallback: i }
            return (
              <Reveal key={cat.key} delay={i * 0.1}>
                <motion.a
                  href="#contact"
                  whileHover={{ y: -6 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                  className="group block overflow-hidden rounded-2xl bg-ivory shadow-sm"
                >
                  <Photo
                    src={media.src}
                    alt={cat.title}
                    fallback={media.fallback}
                    className="aspect-[4/3] w-full"
                    imgClassName="transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="p-7">
                    <h3 className="font-serif text-2xl text-ink">{cat.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-graphite/70">{cat.text}</p>
                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-bronze transition-all group-hover:gap-3">
                      {t.projects.discover}
                      <span aria-hidden>→</span>
                    </span>
                  </div>
                </motion.a>
              </Reveal>
            )
          })}
        </div>

        {/* Galerie asymétrique */}
        <div className="mt-8 grid auto-rows-[200px] grid-cols-2 gap-6 md:grid-cols-4">
          {images.gallery.map((src, i) => (
            <Reveal
              key={i}
              delay={(i % 4) * 0.06}
              // Met en avant certaines images (plus grandes)
              className={i === 0 || i === 3 ? 'row-span-2' : ''}
            >
              <Photo
                src={src}
                alt={`Réalisation ${i + 1}`}
                fallback={i}
                className="h-full w-full rounded-xl"
                imgClassName="transition-transform duration-700 hover:scale-110"
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
