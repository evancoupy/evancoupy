// ============================================================
//  REVEAL — composant d'apparition fluide au défilement.
//  Inspiré des micro-animations 21st.dev / Uipro Max.
//  Enrobe n'importe quel contenu d'une transition douce (fade + slide)
//  déclenchée lorsqu'il entre dans le viewport.
// ============================================================

import { motion } from 'framer-motion'

export default function Reveal({
  children,
  delay = 0,
  y = 28,
  className = '',
  once = true,
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: '-80px' }}
      transition={{
        duration: 0.8,
        delay,
        ease: [0.22, 1, 0.36, 1], // courbe "easeOutExpo" douce et premium
      }}
    >
      {children}
    </motion.div>
  )
}
