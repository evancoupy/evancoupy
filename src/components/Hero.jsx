// ============================================================
//  HERO — ouverture moderne, orientée photo.
//  Split : grande photo à gauche, panneau texte à droite
//  ("Combiner tradition et modernité"). Puis un bandeau plein écran
//  "Depuis 1999" en surimpression sur une seconde image.
// ============================================================

import { motion } from 'framer-motion'
import { useTranslation } from '../i18n/LanguageContext'
import { images } from '../data/images'
import Button from './ui/Button'
import Photo from './ui/Photo'

export default function Hero() {
  const t = useTranslation()

  return (
    <section id="home" className="pt-[76px]">
      {/* ---------- Split principal ---------- */}
      <div className="grid lg:grid-cols-2">
        {/* Image */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
          className="h-[42vh] lg:h-[78vh]"
        >
          <Photo
            src={images.heroMain}
            alt="Intérieur de chalet contemporain à Verbier"
            fallback={0}
            loading="eager"
            className="h-full w-full"
            imgClassName="transition-transform duration-[1.6s] ease-out hover:scale-105"
          />
        </motion.div>

        {/* Texte */}
        <div className="flex items-center bg-ivory px-8 py-14 sm:px-14 lg:px-20">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
            className="max-w-md"
          >
            <p className="eyebrow mb-5">{t.hero.eyebrow}</p>
            <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">
              {t.hero.title}
            </h1>
            <p className="mt-7 leading-relaxed text-graphite/80">{t.hero.p1}</p>
            <p className="mt-4 leading-relaxed text-graphite/80">{t.hero.p2}</p>
            <div className="mt-9">
              <Button href="#about" variant="solid">
                {t.hero.cta}
                <span aria-hidden>→</span>
              </Button>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ---------- Bandeau "Depuis 1999" ---------- */}
      <div className="relative flex min-h-[52vh] items-center justify-center overflow-hidden">
        <Photo
          src={images.heroBand}
          alt="Villa de montagne contemporaine"
          fallback={2}
          className="absolute inset-0 h-full w-full"
        />
        {/* Voile pour lisibilité */}
        <div className="absolute inset-0 bg-ink/30" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative z-10 px-6 text-center"
        >
          <p className="mb-8 text-lg font-light text-ivory sm:text-xl">{t.hero.band}</p>
          <span className="inline-block rounded-full bg-ivory/95 px-10 py-4 font-serif text-2xl tracking-wide text-ink sm:text-3xl">
            {t.hero.since}
          </span>
        </motion.div>
      </div>
    </section>
  )
}
