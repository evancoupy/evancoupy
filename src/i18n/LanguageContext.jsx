// ============================================================
//  CONTEXTE DE LANGUE — gestion globale du multilingue (FR / EN)
//  Fournit la langue active, la fonction de bascule et un helper `t`
//  pour accéder aux traductions depuis n'importe quel composant.
// ============================================================

import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react'
import { translations } from './translations'

const LanguageContext = createContext(null)

// Détecte la langue préférée : localStorage > langue du navigateur > 'fr'
function getInitialLanguage() {
  if (typeof window === 'undefined') return 'fr'
  const saved = window.localStorage.getItem('alpina-lang')
  if (saved && translations[saved]) return saved
  const browser = window.navigator.language?.slice(0, 2)
  return translations[browser] ? browser : 'fr'
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage)

  // Persiste le choix et met à jour l'attribut lang du document
  useEffect(() => {
    window.localStorage.setItem('alpina-lang', language)
    document.documentElement.lang = language
  }, [language])

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'fr' ? 'en' : 'fr'))
  }, [])

  // `t` renvoie directement l'objet de traduction de la langue active.
  // Usage : const t = useTranslation(); t.hero.title ...
  const value = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t: translations[language],
    }),
    [language]
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

// Hook principal d'accès aux traductions et à la langue
export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage doit être utilisé dans <LanguageProvider>')
  return ctx
}

// Raccourci pratique : ne renvoie que l'objet de traductions
export function useTranslation() {
  return useLanguage().t
}
