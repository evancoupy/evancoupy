# Devis & QR-factures suisses

Générateur de devis et de QR-factures suisses en CHF (arrondi à 0.05 CHF).
Tout fonctionne en local : SQLite + authentification email / mot de passe.

## Démarrage

```bash
npm install
npm run setup
npm run dev
```

Ouvrir http://localhost:3000, puis créer un compte sur `/register`.

Voir `CLAUDE.md` pour l'architecture et la migration future vers PostgreSQL/Supabase.
