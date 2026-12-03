# IQRAA — Bibliothèque numérique

**Signature :** La connaissance à portée de page.

IQRAA est une bibliothèque numérique islamique trilingue. Chaque ouvrage est vendu individuellement, le paiement Wave ou Orange Money est vérifié manuellement, puis le livre rejoint la bibliothèque privée du client pour une lecture en ligne au format Flipbook.

## Identité

- Marque : **IQRAA — اقرأ**
- Langues : français, arabe (RTL) et anglais.
- Palette : olive `#6B7043`, vert `#176B50`, or `#C8A45D`, ivoire `#FFFDF7`.
- Signature : « La connaissance à portée de page. »

## Fonctionnalités présentes dans cette branche

- Inscription, connexion, confirmation e-mail, récupération du mot de passe et profil client via Supabase Auth.
- Catalogue public avec recherche, catégories, filtres et fiches trilingues.
- Commande individuelle calculée côté serveur en XOF.
- Déclaration d'une référence Wave ou Orange Money ; aucune capture ne valide un paiement automatiquement.
- Espace client : profil, bibliothèque, historique des commandes, notifications de paiement, assistance et reprise de lecture.
- Administration protégée : statistiques, catalogue, import PDF, contrôle des paiements et instructions marchandes.
- Conversion du PDF source en pages WebP, stockées dans un bucket privé.
- Lecteur Flipbook adaptatif : double page sur grand écran, page simple sur mobile, navigation clavier/tactile, zoom, plein écran et progression.
- Accès contrôlé par session et droit de bibliothèque ; liens des pages signés pour une durée limitée.

## Architecture

- Next.js App Router, React, TypeScript.
- Supabase Auth + PostgreSQL + Storage privé.
- PDF source dans le bucket privé `book-sources`.
- Images des pages dans le bucket privé `book-pages`.
- Vercel pour le frontend, avec variables Supabase configurées dans chaque environnement.

Le lecteur ne reçoit jamais le PDF maître. Les pages converties sont néanmoins visibles par le navigateur d'un lecteur autorisé : aucune application web ne peut empêcher totalement les captures d'écran ou les photographies.

## Configuration Supabase

1. Créer un projet Supabase.
2. Exécuter dans l'ordre les migrations `database/migrations/0001` à `0017` dans l'éditeur SQL.
3. Configurer `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` dans l'environnement local et sur l'hébergeur.
4. Activer la confirmation d'adresse e-mail et configurer les URL de redirection de l'application.
5. Créer un premier compte via `/fr/register`.
6. Promouvoir explicitement ce compte administrateur depuis l'éditeur SQL Supabase, après avoir vérifié son adresse :

```sql
UPDATE public.users
SET role = 'ADMIN'
WHERE lower(email) = lower('adresse-admin@exemple.com');
```

Remplacer l'adresse d'exemple par l'adresse exacte du compte administrateur. Ne jamais donner le rôle ADMIN à un compte non vérifié.

7. Renseigner les instructions marchandes dans `/fr/admin/settings`.
8. Créer un ouvrage dans `/fr/admin/catalogue`, importer son PDF original, attendre la conversion, contrôler les pages, puis publier.

## Démarrage local

Prérequis : Node.js 20.9+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Contrôles CI : `npm run check:i18n`, `npm run typecheck`, `npm run lint`, `npm run build` et audit des dépendances de production.

## Sécurité des PDF historiques

Le dépôt a déjà contenu des PDF dans des commits antérieurs. Les règles `.gitignore` ne purgent pas l'historique Git. Avant de remettre le dépôt en public, il faut le passer en privé et réécrire l'historique avec un clone miroir contrôlé. Voir [docs/security-history-remediation.md](docs/security-history-remediation.md).

## Documentation

- [Spécifications fonctionnelles](docs/product-specification.md)
- [Architecture backend](docs/backend-architecture.md)
- [Opérations Flipbook](docs/flipbook-operations.md)
- [Sécurité et exploitation](docs/security-and-operations.md)
- [Remédiation historique Git](docs/security-history-remediation.md)
- [Checklist de lancement](docs/launch-checklist.md)
