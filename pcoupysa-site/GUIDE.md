# Site P. COUPY SA Architecture — Guide simple

Ce dossier contient un site **prêt à mettre en ligne**, en **un seul fichier**
(`index.html`). Pas de logiciel à installer, pas de « compilation ».

```
pcoupysa-site/
├── index.html      ← LE site (tout est dedans : design + animations)
├── images/         ← tes photos vont ici
└── GUIDE.md        ← ce fichier
```

---

## 1. Mettre le site en ligne (Ouiheberg, OVH, o2switch…)

### Méthode simple — cPanel
1. Connecte-toi à ton hébergeur → **cPanel** → **Gestionnaire de fichiers**.
2. Entre dans le dossier **`public_html`**.
3. **Téléverse** le fichier `index.html` (et le dossier `images/`) dedans.
4. C'est en ligne ! Va sur ton nom de domaine pour voir le résultat.

> ⚠️ Le fichier doit s'appeler **`index.html`** et être **à la racine** de
> `public_html` : c'est lui qui s'affiche en premier.

### Méthode FTP (FileZilla)
1. Récupère tes identifiants FTP dans ton espace hébergeur.
2. Connecte-toi avec FileZilla, ouvre `public_html`.
3. Glisse-dépose `index.html` et le dossier `images/`.

> 📧 **Ça ne touche pas à tes e-mails.** Mettre le site en ligne ne modifie
> que l'affichage du site. La boîte `info@pcoupysa.com` continue de
> fonctionner (voir la note « enregistrements MX » dont on a parlé).

---

## 2. Mettre TES vraies photos

1. Dépose tes photos dans le dossier **`images/`**
   (ex. `images/chalet-verbier.jpg`). Formats conseillés : `.jpg` ou `.webp`,
   largeur ~1600 px, poids < 400 Ko chacune.
2. Dans `index.html`, cherche les blocs marqués
   **`REMPLACER PAR UNE PHOTO`** (il y en a pour le studio, les catégories et
   la galerie).

**Exemple — visuel du studio.** Remplace :
```html
<div class="plaque" data-mountain="1">
  <span class="tag">Chalet · Verbier</span>
</div>
```
par :
```html
<div class="plaque has-photo" style="background-image:url('images/chalet-verbier.jpg')">
  <span class="tag">Chalet · Verbier</span>
</div>
```
(La classe **`has-photo`** cache le dessin de montagne et affiche ta photo.)

Pour les cartes de projets, ajoute `has-photo` et le `style` de la même façon
sur la ligne `<div class="plaque-bg plaque" ...>`.

---

## 3. Modifier un texte, un numéro, une adresse

Ouvre `index.html` avec un éditeur gratuit (**VS Code**, ou le Bloc-notes),
cherche le texte à changer et remplace-le. Exemples déjà en place :
- Téléphone : `+41 (0)27 771 61 71`
- E-mail : `info@pcoupysa.com`
- Adresse : `Route de Verbier Station 17 — 1936 Verbier`

Enregistre, puis re-téléverse le fichier sur l'hébergeur.

---

## 4. Le formulaire de contact

Par défaut, le bouton **Envoyer** ouvre le logiciel de messagerie du visiteur
(aucun réglage nécessaire).

Pour recevoir les messages **directement par e-mail** sans que le visiteur ait
un logiciel de messagerie :
1. Crée un compte gratuit sur **https://formspree.io**.
2. Il te donne une adresse du type `https://formspree.io/f/xxxxxx`.
3. Dans `index.html`, cherche `<form id="contactForm"` et remplace
   `action="mailto:info@pcoupysa.com"` par `action="https://formspree.io/f/xxxxxx"`.

---

## 5. Bon à savoir

- **Thème clair / sombre** : le petit bouton ☀ en haut à droite bascule
  entre les deux. Le site s'adapte aussi automatiquement au réglage du
  visiteur.
- **Polices** : le site charge les polices *Cormorant Garamond* + *Inter*
  depuis Internet. Si elles ne se chargent pas, il utilise automatiquement une
  belle police de secours (Georgia). Rien à faire.
- **Ce que tu peux me redemander plus tard** : ajouter une page dédiée par
  projet, une version anglaise, un vrai plan (carte Google Maps), un blog, etc.
