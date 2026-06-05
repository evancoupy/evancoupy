/** @type {import('tailwindcss').Config} */

// Tailwind CSS — Palette "Alpin Luxe" : tons clairs, chaleureux et épurés.
// Aucune couleur sombre/cyberpunk : on reste sur des blancs cassés, beiges
// texturés, gris pierre et accents bronze/or brossé.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Fonds clairs et chaleureux
        ivory: '#F7F4EF', // blanc cassé principal
        sand: '#EDE7DD', // beige texturé
        stone: '#D8D2C7', // gris pierre très clair
        // Bois naturel chaleureux
        timber: '#B89B7A',
        // Accents premium
        bronze: '#9A7B4C', // bronze/or brossé
        ink: '#1C1A17', // noir élégant pour le texte
        graphite: '#3E3A34', // gris foncé doux
      },
      fontFamily: {
        // Serif éditorial pour les grands titres
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        // Sans-serif minimaliste pour le corps de texte
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        luxe: '0.18em',
      },
      keyframes: {
        // Apparition douce du contenu (fallback CSS si JS désactivé)
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // Léger flottement pour les éléments décoratifs
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.9s ease-out forwards',
        float: 'float 6s ease-in-out infinite',
      },
      backgroundImage: {
        // Dégradé chaleureux subtil pour les sections
        'warm-glow':
          'radial-gradient(1200px 600px at 50% -10%, rgba(184,155,122,0.18), transparent 60%)',
      },
    },
  },
  plugins: [],
}
