// ============================================================
//  PHOTO — image robuste avec repli automatique.
//  Si l'image (distante ou locale) ne se charge pas, on affiche un
//  dégradé chaleureux "alpin" à la place → jamais d'image cassée.
//
//  Usage : <Photo src="/images/chalet.jpg" alt="…" fallback={2} />
//  Le prop `fallback` (0-3) choisit la teinte du dégradé de secours.
//
//  👉 Pour utiliser TES propres photos : dépose-les dans public/images/
//     et remplace les `src` dans src/data/images.js.
// ============================================================

import { useState } from 'react'

// Dégradés de secours (bois, pierre, alpin, sépia)
const FALLBACKS = [
  'linear-gradient(135deg, #e9e1d4 0%, #c9b79a 55%, #8a6a45 100%)',
  'linear-gradient(135deg, #eef2f3 0%, #cdd6d8 50%, #9aa7ab 100%)',
  'linear-gradient(135deg, #efe7d8 0%, #b89b7a 60%, #6f573c 100%)',
  'linear-gradient(135deg, #e7ece9 0%, #b9c4bb 50%, #7e8c80 100%)',
]

export default function Photo({
  src,
  alt = '',
  fallback = 0,
  className = '',
  imgClassName = '',
  loading = 'lazy',
}) {
  const [failed, setFailed] = useState(false)

  return (
    <div className={`relative overflow-hidden bg-sand ${className}`}>
      {failed || !src ? (
        // Repli : dégradé plein écran
        <div
          className="absolute inset-0 h-full w-full"
          style={{ background: FALLBACKS[fallback % FALLBACKS.length] }}
          aria-hidden
        />
      ) : (
        <img
          src={src}
          alt={alt}
          loading={loading}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      )}
    </div>
  )
}
