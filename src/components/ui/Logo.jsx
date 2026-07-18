// ============================================================
//  LOGO — marque "P. COUPY SA / ARCHITECTURE".
//  Recréation typographique fidèle du logo : ligne supérieure en gras
//  serré (P. COUPY SA) et ligne inférieure fine très espacée (ARCHITECTURE).
//  Vectoriel (texte) → parfaitement net à toutes les tailles.
//
//  Prop `size` : 'sm' (navbar) | 'lg' (footer / grandes zones).
// ============================================================

const SIZES = {
  sm: {
    top: 'text-lg sm:text-xl',
    bottom: 'text-[9px] sm:text-[10px] tracking-[0.34em]',
  },
  lg: {
    top: 'text-3xl',
    bottom: 'text-xs tracking-[0.42em]',
  },
}

export default function Logo({ size = 'sm', className = '' }) {
  const s = SIZES[size] ?? SIZES.sm
  return (
    <span className={`inline-flex flex-col leading-none text-ink ${className}`}>
      {/* Ligne 1 — nom en gras, lettres serrées */}
      <span className={`font-sans font-bold tracking-tight ${s.top}`}>
        P.&nbsp;COUPY&nbsp;SA
      </span>
      {/* Ligne 2 — "architecture" fin et largement espacé */}
      <span className={`mt-1 font-sans font-light uppercase ${s.bottom}`}>
        Architecture
      </span>
    </span>
  )
}
