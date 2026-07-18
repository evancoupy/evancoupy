// ============================================================
//  ABOUT — "Qui sommes-nous ?" + "Que faisons-nous ?".
//  Deux blocs : présentation du cabinet (texte + image) et liste des
//  services (Architecture / Architecture d'intérieur).
// ============================================================

import { useTranslation } from '../i18n/LanguageContext'
import { images } from '../data/images'
import Reveal from './ui/Reveal'
import Button from './ui/Button'
import Photo from './ui/Photo'

export default function About() {
  const t = useTranslation()

  return (
    <section id="about" className="py-24 lg:py-32">
      <div className="container-luxe">
        {/* ---------- Qui sommes-nous ---------- */}
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <Photo
              src={images.aboutMain}
              alt="Réalisation P. Coupy SA Architecture"
              fallback={0}
              className="aspect-[4/3] w-full rounded-2xl"
              imgClassName="transition-transform duration-[1.6s] hover:scale-105"
            />
          </Reveal>

          <div>
            <Reveal>
              <p className="eyebrow mb-4">{t.about.eyebrow}</p>
              <h2 className="font-serif text-4xl text-ink sm:text-5xl">{t.about.title}</h2>
            </Reveal>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-graphite/85">
              <Reveal delay={0.05}><p>{t.about.p1}</p></Reveal>
              <Reveal delay={0.1}><p>{t.about.p2}</p></Reveal>
              <Reveal delay={0.15}><p>{t.about.p3}</p></Reveal>
            </div>
            <Reveal delay={0.2}>
              <div className="mt-9">
                <Button href="#contact" variant="ghost">
                  {t.about.cta}
                </Button>
              </div>
            </Reveal>
          </div>
        </div>

        {/* ---------- Que faisons-nous ---------- */}
        <div className="mt-24 grid gap-12 lg:mt-32 lg:grid-cols-2 lg:gap-20">
          <div>
            <Reveal>
              <h3 className="font-serif text-3xl text-ink sm:text-4xl">
                {t.about.servicesTitle}
              </h3>
              <p className="mt-5 max-w-md leading-relaxed text-graphite/80">
                {t.about.servicesIntro}
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="mt-8">
                <Button href="#projects" variant="solid">
                  {t.about.servicesCta}
                  <span aria-hidden>→</span>
                </Button>
              </div>
            </Reveal>
          </div>

          {/* Listes de services */}
          <div className="space-y-10">
            {t.about.groups.map((group, gi) => (
              <Reveal key={group.title} delay={gi * 0.1}>
                <div>
                  <h4 className="mb-4 font-serif text-xl text-ink">{group.title}</h4>
                  <ul className="space-y-2.5">
                    {group.items.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-graphite/80">
                        <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-bronze" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
