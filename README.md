# P. COUPY SA ARCHITECTURE — Site vitrine

Site vitrine **moderne et orienté photo** pour le cabinet d'architecture
**P. COUPY SA Architecture** (Verbier, depuis 1999). Structure et contenu
fidèles à l'activité du cabinet : chalets, bâtiments publics, appartements.

---

## ✨ Caractéristiques

- 🖼️ **Design moderne orienté photo** — grands visuels, mises en page en
  split-screen, animations d'apparition fluides (Framer Motion).
- 🌐 **Multilingue FR / EN** — sélecteur de langue élégant, persistance du choix.
- 🧭 **Structure fidèle** — Accueil · Qui sommes-nous ? · Projets (Chalets /
  Bâtiments publics / Appartements) · Contact.
- 🪟 **Navbar glassmorphism** claire, fixe, avec menu déroulant Projets.
- 🛡️ **Images robustes** — chaque photo a un **repli automatique** (dégradé
  chaleureux) si elle ne charge pas → jamais d'image cassée.
- 📱 **Responsive** et léger (~90 Ko gzip).

## 🛠️ Stack technique

| Domaine    | Outil                          |
| ---------- | ------------------------------ |
| Build      | Vite 5                         |
| UI         | React 18 + Tailwind CSS 3      |
| Animations | Framer Motion                  |
| i18n       | Contexte React + dictionnaire  |

## 🚀 Démarrage

```bash
npm install       # 1re fois seulement
npm run dev        # http://localhost:5173  (mode développement)
npm run build      # génère le dossier dist/ à mettre en ligne
npm run preview    # prévisualise le build de production
```

## 📁 Structure

```
src/
├── App.jsx                 # Composition des sections
├── index.css               # Styles globaux + thème
├── data/images.js          # 🖼️ URL des photos (à remplacer par les vôtres)
├── i18n/
│   ├── translations.js     # Tout le texte FR/EN + coordonnées du cabinet
│   └── LanguageContext.jsx
└── components/
    ├── Navbar.jsx          # Navigation + menu Projets
    ├── Hero.jsx            # Accueil (split + bandeau "Depuis 1999")
    ├── About.jsx           # Qui sommes-nous ? + Que faisons-nous ?
    ├── Projects.jsx        # Catégories + galerie
    ├── Contact.jsx         # Formulaire + coordonnées
    ├── Footer.jsx          # Adresse, téléphone, horaires, liens légaux
    └── ui/
        ├── Logo.jsx        # Logo P. COUPY SA ARCHITECTURE
        ├── Photo.jsx       # Image avec repli automatique
        ├── Button.jsx      # Bouton premium
        ├── Reveal.jsx      # Apparition au défilement
        └── LanguageSelector.jsx
```

## 🎨 Personnalisation

- **Vos photos** : déposez vos images dans `public/images/`, puis renseignez
  leurs chemins dans `src/data/images.js` (ex. `'/images/chalet.jpg'`).
  Les URL Unsplash actuelles sont des placeholders libres de droits.
- **Textes & coordonnées** : `src/i18n/translations.js` (un seul fichier,
  FR + EN, ainsi que l'adresse/téléphone/e-mail).
- **Couleurs & polices** : `tailwind.config.js`.
- **Formulaire de contact** : branchez `handleSubmit` dans `Contact.jsx` sur
  votre service (EmailJS, Formspree, backend…).

## 🌍 Mise en ligne (OuiHeberg / hébergement mutualisé)

1. `npm run build` → un dossier `dist/` est créé.
2. Envoyez **le contenu** de `dist/` dans le dossier `public_html` de votre
   hébergeur (via le gestionnaire de fichiers ou en FTP).
3. Le fichier `.htaccess` (compression + cache) est inclus automatiquement.

---

© P. Coupy SA Architecture.
