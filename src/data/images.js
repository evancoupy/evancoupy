// ============================================================
//  CATALOGUE D'IMAGES
//  Photos libres de droits (Unsplash) évoquant l'univers du chalet alpin
//  de luxe. Elles se chargent dans le navigateur du visiteur ; en cas
//  d'échec, le composant <Photo> affiche un dégradé de secours.
//
//  👉 REMPLACE ces URL par TES propres photos :
//     1. Dépose tes images dans le dossier  public/images/
//     2. Mets ici le chemin, ex.  '/images/chalet-belvedere.jpg'
// ============================================================

// Petit utilitaire : URL Unsplash avec paramètres d'optimisation
const u = (id, w = 1600) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`

export const images = {
  // Hero
  heroMain: u('1600585154340-be6161a56a0c'), // séjour contemporain lumineux
  heroBand: u('1512917774080-9991f1c4c750'), // villa moderne

  // Qui sommes-nous
  aboutMain: u('1600607687939-ce8a6c25118c'), // intérieur chaleureux
  aboutSecondary: u('1618221195710-dd6b41faaea6'), // salon design

  // Catégories de projets
  chalets: u('1551632811-561732d1e306'), // montagne / chalet
  publicBuildings: u('1600566753086-00f18fb6b3ea'), // volume architectural
  apartments: u('1600210492486-724fe5c67fb0'), // chambre / appartement

  // Galerie
  gallery: [
    u('1502005229762-cf1b2da7c5d6'), // villa nuit
    u('1449844908441-8829872d2607'), // maison paysage
    u('1613490493576-7fde63acd811'), // intérieur bois
    u('1600047509807-ba8f99d2cdde'), // salle à manger
    u('1454496522488-7a8e488e8606'), // sommets alpins
    u('1580587771525-78b9dba3b914'), // villa design
  ],
}
