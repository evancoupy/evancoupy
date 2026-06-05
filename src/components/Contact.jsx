// ============================================================
//  CONTACT — formulaire ultra-épuré + coordonnées élégantes.
//  Champs à soulignement minimaliste (style éditorial). La soumission est
//  gérée localement (démo) : à brancher sur votre service d'envoi d'e-mails.
// ============================================================

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from '../i18n/LanguageContext'
import Reveal from './ui/Reveal'
import Button from './ui/Button'

export default function Contact() {
  const t = useTranslation()
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', message: '' })

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    // 👉 Branchez ici votre API (EmailJS, Formspree, backend...).
    // Pour la démo, on affiche simplement le message de confirmation.
    setSent(true)
    setForm({ name: '', email: '', message: '' })
    setTimeout(() => setSent(false), 5000)
  }

  // Coordonnées de l'atelier (à personnaliser)
  const details = [
    { label: t.contact.studio, value: '12 Route des Cimes, Megève' },
    { label: t.contact.phone, value: '+33 (0)4 50 00 00 00' },
    { label: t.contact.emailLabel, value: 'contact@alpina-architectes.com' },
  ]

  return (
    <section id="contact" className="relative bg-sand/40 py-28 lg:py-40">
      <div className="container-luxe grid gap-16 lg:grid-cols-2">
        {/* ---------- Colonne gauche : intro + coordonnées ---------- */}
        <div>
          <Reveal>
            <p className="eyebrow mb-4">{t.contact.eyebrow}</p>
            <h2 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">
              {t.contact.title}
            </h2>
            <p className="mt-6 max-w-md text-lg text-graphite/80">
              {t.contact.subtitle}
            </p>
          </Reveal>

          <div className="mt-12 space-y-7">
            {details.map((d, i) => (
              <Reveal key={d.label} delay={i * 0.08}>
                <div>
                  <p className="text-[11px] uppercase tracking-luxe text-bronze">
                    {d.label}
                  </p>
                  <p className="mt-1 font-serif text-xl text-ink">{d.value}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        {/* ---------- Colonne droite : formulaire ---------- */}
        <Reveal delay={0.15}>
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-stone/60 bg-ivory/70 p-8 backdrop-blur-sm sm:p-10"
          >
            <div className="space-y-8">
              <Field
                label={t.contact.name}
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />
              <Field
                label={t.contact.email}
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                required
              />
              <Field
                label={t.contact.message}
                name="message"
                value={form.message}
                onChange={handleChange}
                textarea
                required
              />
            </div>

            <div className="mt-10 flex items-center gap-5">
              <Button as="button" type="submit" variant="solid">
                {t.contact.send}
                <span aria-hidden>→</span>
              </Button>

              {/* Confirmation d'envoi */}
              <AnimatePresence>
                {sent && (
                  <motion.span
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-sm text-bronze"
                  >
                    {t.contact.sent}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </form>
        </Reveal>
      </div>
    </section>
  )
}

// Champ de formulaire minimaliste à soulignement animé
function Field({ label, name, type = 'text', value, onChange, textarea, required }) {
  const common =
    'peer w-full border-0 border-b border-stone bg-transparent pb-2 pt-1 text-ink ' +
    'placeholder-transparent outline-none transition-colors focus:border-bronze'

  return (
    <div className="relative">
      {textarea ? (
        <textarea
          id={name}
          name={name}
          rows={3}
          value={value}
          onChange={onChange}
          required={required}
          placeholder={label}
          className={common + ' resize-none'}
        />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          required={required}
          placeholder={label}
          className={common}
        />
      )}
      {/* Label flottant */}
      <label
        htmlFor={name}
        className="pointer-events-none absolute left-0 -top-3.5 text-xs uppercase tracking-luxe text-graphite/60 transition-all
                   peer-placeholder-shown:top-1 peer-placeholder-shown:text-sm peer-placeholder-shown:tracking-normal peer-placeholder-shown:normal-case peer-placeholder-shown:text-graphite/40
                   peer-focus:-top-3.5 peer-focus:text-xs peer-focus:uppercase peer-focus:tracking-luxe peer-focus:text-bronze"
      >
        {label}
      </label>
    </div>
  )
}
