// ============================================================
//  HERO — section d'ouverture immersive.
//  Grand titre serif éditorial, slogan de luxe, double CTA et scène 3D
//  du chalet en arrière-plan/à droite. Apparitions en cascade (Framer Motion).
// ============================================================

import { motion } from 'framer-motion'
import { useTranslation } from '../i18n/LanguageContext'
import Button from './ui/Button'
import Scene from './three/Scene'

// Variantes d'animation en cascade pour le bloc de texte
const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
}
const item = {
  hidden: { opacity: 0, y: 28 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
  },
}

export default function Hero() {
  const t = useTranslation()

  return (
    <section
      id="home"
      className="relative flex min-h-screen items-center overflow-hidden bg-warm-glow pt-28"
    >
      {/* Halo décoratif beige en arrière-plan */}
      <div className="pointer-events-none absolute -right-20 top-1/4 h-[28rem] w-[28rem] rounded-full bg-timber/10 blur-3xl" />

      <div className="container-luxe grid w-full items-center gap-10 lg:grid-cols-2">
        {/* ---------- Colonne texte ---------- */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="relative z-10 max-w-xl"
        >
          <motion.p variants={item} className="eyebrow mb-6">
            {t.hero.eyebrow}
          </motion.p>

          <motion.h1
            variants={item}
            className="font-serif text-5xl leading-[1.05] text-ink sm:text-6xl lg:text-7xl"
          >
            {t.hero.titleLine1}
            <span className="block italic text-bronze">{t.hero.titleLine2}</span>
          </motion.h1>

          <motion.p
            variants={item}
            className="mt-7 max-w-md text-lg leading-relaxed text-graphite/80"
          >
            {t.hero.subtitle}
          </motion.p>

          <motion.div variants={item} className="mt-10 flex flex-wrap items-center gap-4">
            <Button href="#projects" variant="solid">
              {t.hero.cta}
              <span aria-hidden>→</span>
            </Button>
            <Button href="#philosophy" variant="ghost">
              {t.hero.ctaSecondary}
            </Button>
          </motion.div>
        </motion.div>

        {/* ---------- Colonne scène 3D ---------- */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
          className="relative h-[60vh] w-full lg:h-[78vh]"
        >
          {/* La scène hero tourne automatiquement, contrôles désactivés
              pour ne pas capturer le scroll dans le haut de page. */}
          <Scene autoRotate enableControls={false} className="h-full w-full" />
        </motion.div>
      </div>

      {/* ---------- Indicateur de défilement ---------- */}
      <motion.a
        href="#philosophy"
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-graphite/60 md:flex"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4 }}
      >
        <span className="text-[10px] uppercase tracking-luxe">{t.hero.scroll}</span>
        <motion.span
          className="h-10 w-px bg-gradient-to-b from-bronze to-transparent"
          animate={{ scaleY: [0.4, 1, 0.4], originY: 0 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.a>
    </section>
  )
}
