# P. COUPY SA ARCHITECTURE — Cabinet d'Architecture Alpine de Luxe

Site vitrine ultra-luxueux et moderne pour un cabinet d'architecture haut de
gamme, dans une esthétique **« Alpin Luxe »** : tons clairs, chaleureux et
épurés, typographie éditoriale, et une scène **3D interactive** d'un chalet
contemporain.

> Inspiré de la structure et de l'élégance de sites d'architectes haut de gamme.

---

## ✨ Caractéristiques

- 🎨 **Thème Alpin Luxe** — blancs cassés, beige texturé, gris pierre, bois
  chaleureux et accents bronze/or brossé. Aucun style sombre/cyberpunk.
- 🔤 **Typographie de luxe** — Cormorant Garamond (serif éditorial) + Inter
  (sans-serif minimaliste).
- 🧊 **3D interactive** — chalet alpin contemporain en **React Three Fiber**,
  avec parallax à la souris, rotation automatique et contrôles orbitaux
  (clic-glisser / molette).
- 🌐 **Multilingue FR / EN** — système i18n complet avec sélecteur de langue
  élégant et persistance du choix (localStorage).
- 💎 **Composants premium** — animations d'apparition fluides (Framer Motion),
  boutons à micro-interactions, galerie de projets en **grille asymétrique**
  avec modal animé (shared layout).
- 🪟 **Navbar glassmorphism** clair, fixe et translucide au défilement.
- 📱 **Responsive** et respectueux de `prefers-reduced-motion`.

## 🛠️ Stack technique

| Domaine        | Outil                                    |
| -------------- | ---------------------------------------- |
| Build          | Vite 5                                   |
| UI             | React 18 + Tailwind CSS 3                |
| 3D             | Three.js · @react-three/fiber · drei     |
| Animations     | Framer Motion                            |
| i18n           | Contexte React + dictionnaire local      |

## 🚀 Démarrage

```bash
# 1. Installer les dépendances
npm install

# 2. Lancer le serveur de développement (http://localhost:5173)
npm run dev

# 3. Construire pour la production
npm run build

# 4. Prévisualiser le build de production
npm run preview
```

## 📁 Structure du projet

```
src/
├── main.jsx                  # Point d'entrée React
├── App.jsx                   # Composition des sections
├── index.css                 # Styles globaux + thème Tailwind
├── i18n/
│   ├── translations.js       # Dictionnaire FR / EN (tout le texte)
│   └── LanguageContext.jsx   # Contexte de langue + hooks
└── components/
    ├── Navbar.jsx            # Navigation fixe (glassmorphism clair)
    ├── Hero.jsx              # Section d'ouverture + scène 3D
    ├── Philosophy.jsx        # Vision & piliers
    ├── Portfolio.jsx         # Grille de projets asymétrique + modal
    ├── Interactive3D.jsx     # Zone 3D manipulable
    ├── Contact.jsx           # Formulaire épuré + coordonnées
    ├── Footer.jsx            # Pied de page
    ├── three/
    │   ├── Scene.jsx         # Canvas R3F + éclairage + contrôles
    │   └── ChaletModel.jsx   # Modèle procédural du chalet
    └── ui/
        ├── Button.jsx        # Bouton premium (micro-interactions)
        ├── Reveal.jsx        # Apparition au défilement
        └── LanguageSelector.jsx  # Bascule FR / EN
```

## 🎨 Personnalisation

- **Couleurs & polices** : `tailwind.config.js` (palette `ivory`, `sand`,
  `stone`, `timber`, `bronze`, `ink`…).
- **Contenu & traductions** : `src/i18n/translations.js` — un seul fichier pour
  tout le texte des deux langues.
- **Projets du portfolio** : modifiez le tableau `items` dans
  `translations.js`. Pour des photos réelles, remplacez les dégradés CSS de
  `Portfolio.jsx` par des balises `<img>`.
- **Modèle 3D** : `ChaletModel.jsx`. Vous pouvez aussi charger un fichier
  `.glb` avec `useGLTF` de drei à la place du modèle procédural.
- **Formulaire de contact** : branchez `handleSubmit` dans `Contact.jsx` sur
  votre service (EmailJS, Formspree, backend…).

---

© P. Coupy SA Architecture — Modèle de démonstration.
