@AGENTS.md

# Devis & QR-factures suisses

## Objectif
Application web pour créer des **devis** et des **QR-factures suisses** (norme SIX Swiss Payment Standards) en **CHF**.
- Un devis accepté peut être converti en facture.
- La facture est exportée en PDF avec la section de paiement QR (`swissqrbill` + `pdfkit`).
- **Règle d'arrondi** : le total à payer est arrondi au **0.05 CHF** le plus proche (`roundTo5Rappen` dans `src/lib/money.ts`). La TVA est calculée par ligne, l'arrondi ne s'applique qu'au total final.
- TVA suisse par défaut : 8.1 % (taux normal), configurable par ligne.

## Stack
- Next.js 16 (App Router, TypeScript, `src/`, Cache Components activés), Tailwind CSS v4, ESLint
- shadcn/ui (style `base-nova`, Base UI) — composants dans `src/components/ui` : button, input, label, card, table, dialog, select, badge
- `lucide-react` (icônes), `swissqrbill` + `pdfkit` (PDF), `zod` (validation)
- Prisma 7 + SQLite (`@prisma/adapter-better-sqlite3`), `bcryptjs`

## Architecture locale (aucun service externe)
- **Base de données** : SQLite, fichier `prisma/dev.db` (ignoré par git). Schéma : `prisma/schema.prisma`, config : `prisma.config.ts`. Client généré dans `src/generated/prisma` (ignoré par git, regénéré par `postinstall`).
- **Accès DB** : uniquement via `db` exporté par `src/lib/db.ts` (singleton, `server-only`).
- **Authentification** maison (email + mot de passe) :
  - mots de passe hachés avec bcrypt (`src/lib/auth/password.ts`) ;
  - sessions en base (table `Session`, l'id = SHA-256 du jeton) + cookie `session` httpOnly, 30 jours (`src/lib/auth/session.ts`) ;
  - server actions `login` / `register` / `logout` dans `src/app/actions/auth.ts` ;
  - `src/proxy.ts` (ex-middleware) : redirection optimiste vers `/login` si pas de cookie ; la vraie vérification se fait avec `requireUser()` dans chaque page/action protégée.
- **Routes** :
  - `(auth)/login`, `(auth)/register` — publiques (un utilisateur connecté est renvoyé vers `/dashboard`) ;
  - `(app)/dashboard` — montants à encaisser / encaissés ;
  - `(app)/profil` — profil entreprise = créancier (IBAN/QR-IBAN CH ou LI validé) ;
  - `(app)/clients` — CRUD clients (débiteurs) dans un dialog ;
  - `(app)/devis/…` et `(app)/factures/…` — même structure : liste, `nouvelle` (lignes dynamiques, totaux en direct), `[id]` (détail + statut), `[id]/modifier` (même formulaire pré-rempli), `[id]/pdf` (route handler PDF, `?inline=1` pour l'aperçu). Les pages sont de simples coquilles autour des composants partagés de `src/components/documents/` paramétrés par `type` (`QUOTE` | `INVOICE`) ; libellés, chemins et statuts par type dans `src/lib/labels.ts` (`DOC`, `STATUSES`).
- **Devis → facture** : `convertQuoteToInvoice` copie client, objet, lignes et remarques dans une nouvelle facture (numéro F-…, référence de paiement, échéance 30 jours), relie les deux (`Document.sourceQuoteId`, relation `QuoteToInvoice`) et passe le devis à « Accepté ». Une seule facture par devis ; supprimer le devis conserve la facture (lien mis à null).
- **Modification** (`updateDocument`) : en-tête + lignes remplacées, totaux recalculés, numéro inchangé, référence de paiement recalculée depuis le numéro et l'IBAN actuel. Règle `isEditable` (`src/lib/labels.ts`) : devis modifiable tant qu'il n'est pas converti ; facture modifiable en brouillon ou envoyée (avertissement), figée une fois payée ou annulée.
- **Server actions** : `src/app/actions/{auth,company,clients,documents}.ts` (validation zod, toujours filtrées par `userId`).
- **QR-facture** :
  - `src/lib/swiss.ts` : validation IBAN, détection QR-IBAN, génération de la référence (QR-IBAN → QRR 27 chiffres ; IBAN classique → SCOR `RF…`), pays, taux TVA ;
  - `src/lib/pdf/document-pdf.ts` : PDF A4 (pdfkit + `Table` de swissqrbill) ; facture → section de paiement QR en bas (`SwissQRBill`, langue FR) ; devis → validité + bloc « Bon pour accord » ;
  - numérotation annuelle par type (`D-AAAA-NNN`, `F-AAAA-NNN`, `src/lib/documents.ts`) ; référence de paiement stockée dans `Document.reference` (factures uniquement).

## Conventions
- **Montants toujours en centimes entiers** (`Int`, champs `…Cents`) — jamais de `Float` pour l'argent. Conversion/formatage via `src/lib/money.ts`.
- Toute donnée est filtrée par `userId` de l'utilisateur connecté (multi-utilisateur dès le départ).
- Cache Components : lire la session/DB dans un composant sous `<Suspense>` ; appeler `await io()` (de `next/cache`) avant `new Date()` ou un accès DB synchrone dans un rendu.
- Interface et messages en français.

## Commandes
- `npm install` puis `npm run setup` (génère le client + applique les migrations)
- `npm run dev` — serveur de dev (http://localhost:3000)
- `npm run db:migrate` — créer/appliquer une migration après modification du schéma
- `npm run db:studio` — explorer la base
- `npm run lint`, `npm run build`

## Migration future vers PostgreSQL / Supabase
Le schéma n'utilise que des types portables (String, Int, Float, DateTime, enums).
1. `prisma/schema.prisma` : `provider = "postgresql"`.
2. `DATABASE_URL` = URL Postgres/Supabase (dans `.env`).
3. `src/lib/db.ts` : remplacer `PrismaBetterSqlite3` par `PrismaPg` (`@prisma/adapter-pg`).
4. Supprimer `prisma/migrations` (spécifiques à SQLite) et regénérer : `npx prisma migrate dev --name init`.
5. L'auth maison reste fonctionnelle ; elle peut ensuite être remplacée par Supabase Auth en ne modifiant que `src/lib/auth/*` et `src/app/actions/auth.ts`.
