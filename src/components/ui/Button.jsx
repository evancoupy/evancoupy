// ============================================================
//  BUTTON — bouton premium avec micro-interactions (style Uipro Max).
//  Deux variantes : "solid" (bronze/encre) et "ghost" (contour discret).
//  Effet de remplissage au survol + léger soulèvement.
// ============================================================

import { motion } from 'framer-motion'

export default function Button({
  children,
  variant = 'solid',
  as = 'a',
  className = '',
  ...props
}) {
  const Component = motion[as] ?? motion.a

  // Styles de base communs
  const base =
    'group relative inline-flex items-center justify-center gap-2 overflow-hidden ' +
    'rounded-full px-7 py-3 text-sm font-medium tracking-wide transition-colors ' +
    'duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-bronze/50'

  // Variantes visuelles
  const variants = {
    solid: 'bg-ink text-ivory hover:text-ivory',
    ghost: 'border border-bronze/40 text-graphite hover:text-ink',
  }

  return (
    <Component
      className={`${base} ${variants[variant]} ${className}`}
      whileHover={{ y: -2 }}
      whileTap={{ y: 0, scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      {...props}
    >
      {/* Couche de remplissage animée au survol (bronze brossé) */}
      <span
        aria-hidden
        className={
          variant === 'solid'
            ? 'absolute inset-0 -z-0 translate-y-full bg-bronze transition-transform duration-500 ease-out group-hover:translate-y-0'
            : 'absolute inset-0 -z-0 translate-y-full bg-sand transition-transform duration-500 ease-out group-hover:translate-y-0'
        }
      />
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </Component>
  )
}
